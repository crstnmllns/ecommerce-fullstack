import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';

const parseDateRange = ({ from, to }) => {
  const range = {};
  if (from) range.$gte = new Date(`${from}T00:00:00.000Z`);
  if (to) range.$lte = new Date(`${to}T23:59:59.999Z`);
  return Object.keys(range).length ? { createdAt: range } : {};
};

const getPeriodFormat = (period) => {
  if (period === 'week') return '%Y-W%V';
  if (period === 'month') return '%Y-%m';
  if (period === 'year') return '%Y';
  return '%Y-%m-%d';
};

export const resolveAdminDateRange = ({ from, to, period, now = new Date() } = {}) => {
  if (from || to || !period) return { from, to };

  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  if (period === 'week') {
    const day = start.getUTCDay();
    start.setUTCDate(start.getUTCDate() - (day === 0 ? 6 : day - 1));
  } else if (period === 'month') {
    start.setUTCDate(1);
  } else if (period === 'year') {
    start.setUTCMonth(0, 1);
  }

  const end = new Date(now);
  end.setUTCHours(23, 59, 59, 999);

  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10)
  };
};

export const getAdminSummary = async ({ from, to, period = 'day' } = {}) => {
  const range = resolveAdminDateRange({ from, to, period });
  const effectiveFrom = range.from;
  const effectiveTo = range.to;
  const dateMatch = parseDateRange({ from: effectiveFrom, to: effectiveTo });
  const paidMatch = { ...dateMatch, status: 'paid' };
  const allMatch = { ...dateMatch };

  const [revenue] = await Order.aggregate([
    { $match: paidMatch },
    {
      $group: {
        _id: null,
        grossRevenue: { $sum: '$totalAmount' },
        refundedAmount: { $sum: '$refundedAmount' },
        netRevenue: { $sum: { $ifNull: ['$netAmount', { $subtract: ['$totalAmount', '$refundedAmount'] }] } },
        orders: { $sum: 1 },
        averageTicket: { $avg: '$totalAmount' }
      }
    }
  ]);

  const [statusCounts] = await Order.aggregate([
    { $match: allMatch },
    {
      $group: {
        _id: null,
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
        expired: { $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] } },
        refunded: {
          $sum: {
            $cond: [
              { $in: ['$refundStatus', ['partial', 'refunded']] },
              1,
              0
            ]
          }
        }
      }
    }
  ]);

  const customerRows = await Order.aggregate([
    { $match: { ...paidMatch, userId: { $ne: null } } },
    { $group: { _id: '$userId', orders: { $sum: 1 } } }
  ]);
  const customerIds = customerRows.map((row) => row._id);
  const newCustomerIds = await User.find(
    { _id: { $in: customerIds } },
    { _id: 1, createdAt: 1 }
  ).lean();
  const fromDate = effectiveFrom ? new Date(`${effectiveFrom}T00:00:00.000Z`) : null;
  const toDate = effectiveTo ? new Date(`${effectiveTo}T23:59:59.999Z`) : null;
  const newCustomers = newCustomerIds.filter((customer) =>
    (!fromDate || customer.createdAt >= fromDate)
    && (!toDate || customer.createdAt <= toDate)
  ).length;

  const trend = await Order.aggregate([
    { $match: paidMatch },
    {
      $group: {
        _id: {
          $dateToString: {
            format: getPeriodFormat(period),
            date: '$createdAt',
            timezone: 'UTC'
          }
        },
        revenue: { $sum: { $ifNull: ['$netAmount', { $subtract: ['$totalAmount', '$refundedAmount'] }] } },
        orders: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  const topProducts = await Order.aggregate([
    { $match: paidMatch },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.productId',
        name: { $first: '$items.name' },
        category: { $first: '$items.category' },
        quantity: { $sum: '$items.quantity' },
        revenue: { $sum: '$items.subtotal' }
      }
    },
    { $sort: { quantity: -1 } },
    { $limit: 10 }
  ]);

  const categoryPerformance = await Order.aggregate([
    { $match: paidMatch },
    { $unwind: '$items' },
    {
      $group: {
        _id: { $ifNull: ['$items.category', 'Sin categoría'] },
        quantity: { $sum: '$items.quantity' },
        revenue: { $sum: '$items.subtotal' }
      }
    },
    { $sort: { revenue: -1 } }
  ]);

  const grossRevenue = revenue?.grossRevenue || 0;
  const refundedAmount = revenue?.refundedAmount || 0;

  return {
    from: effectiveFrom || null,
    to: effectiveTo || null,
    period,
    kpis: {
      grossRevenue,
      netRevenue: revenue?.netRevenue ?? (grossRevenue - refundedAmount),
      refundedAmount,
      totalOrders: revenue?.orders || 0,
      averageTicket: revenue?.averageTicket || 0,
      totalCustomers: customerIds.length,
      newCustomers,
      recurringCustomers: customerRows.filter((row) => row.orders > 1).length
    },
    statuses: statusCounts || { pending: 0, failed: 0, expired: 0, refunded: 0 },
    trend,
    topProducts,
    categoryPerformance
  };
};

export const getAdminOrders = async ({
  from,
  to,
  period,
  status,
  paymentStatus,
  refundStatus,
  page = 1,
  limit = 20
} = {}) => {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const match = { ...parseDateRange(resolveAdminDateRange({ from, to, period })) };
  if (status) match.status = status;
  if (paymentStatus) match.paymentStatus = paymentStatus;
  if (refundStatus) match.refundStatus = refundStatus;

  const [orders, total] = await Promise.all([
    Order.find(match)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Order.countDocuments(match)
  ]);

  return {
    orders,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit)
    }
  };
};

export const getAdminCustomerStats = async ({ from, to, period } = {}) => {
  const range = resolveAdminDateRange({ from, to, period });
  const paidMatch = { ...parseDateRange(range), status: 'paid' };
  const customers = await Order.aggregate([
    { $match: { ...paidMatch, userId: { $ne: null } } },
    {
      $group: {
        _id: '$userId',
        orders: { $sum: 1 },
        revenue: { $sum: { $ifNull: ['$netAmount', { $subtract: ['$totalAmount', '$refundedAmount'] }] } }
      }
    },
    { $sort: { revenue: -1 } }
  ]);

  const users = await User.find(
    { _id: { $in: customers.map((customer) => customer._id) } },
    { name: 1, email: 1, createdAt: 1 }
  ).lean();
  const usersById = new Map(users.map((user) => [user._id.toString(), user]));

  return {
    totalCustomers: customers.length,
    newCustomers: users.filter((user) => {
      const toDate = range.to ? new Date(`${range.to}T23:59:59.999Z`) : null;
      const fromDate = range.from ? new Date(`${range.from}T00:00:00.000Z`) : null;
      return (!fromDate || user.createdAt >= fromDate)
        && (!toDate || user.createdAt <= toDate);
    }).length,
    recurringCustomers: customers.filter((customer) => customer.orders > 1).length,
    customers: customers.map((customer) => ({
      ...usersById.get(customer._id.toString()),
      orders: customer.orders,
      revenue: customer.revenue
    }))
  };
};

export const getAdminProductPerformance = async ({ from, to, period } = {}) => {
  const paidMatch = {
    ...parseDateRange(resolveAdminDateRange({ from, to, period })),
    status: 'paid'
  };
  return Product.aggregate([
    {
      $lookup: {
        from: 'orders',
        let: { productId: '$_id' },
        pipeline: [
          { $match: paidMatch },
          { $unwind: '$items' },
          { $match: { $expr: { $eq: ['$items.productId', '$$productId'] } } },
          {
            $group: {
              _id: null,
              quantity: { $sum: '$items.quantity' },
              revenue: { $sum: '$items.subtotal' }
            }
          }
        ],
        as: 'performance'
      }
    },
    {
      $project: {
        name: 1,
        category: 1,
        stock: 1,
        quantity: { $ifNull: [{ $arrayElemAt: ['$performance.quantity', 0] }, 0] },
        revenue: { $ifNull: [{ $arrayElemAt: ['$performance.revenue', 0] }, 0] }
      }
    },
    { $sort: { revenue: -1, quantity: -1 } }
  ]);
};

export const getAdminPayments = async ({ from, to, period, refundStatus, page = 1, limit = 20 } = {}) => {
  const match = {
    ...parseDateRange(resolveAdminDateRange({ from, to, period })),
    stripeSessionId: { $ne: null }
  };
  if (refundStatus) match.refundStatus = refundStatus;
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const [payments, total] = await Promise.all([
    Order.find(match)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .select({
        stripeSessionId: 1,
        stripePaymentIntentId: 1,
        stripeRefundId: 1,
        totalAmount: 1,
        refundedAmount: 1,
        netAmount: 1,
        currency: 1,
        status: 1,
        paymentStatus: 1,
        refundStatus: 1,
        inventoryStatus: 1,
        createdAt: 1
      })
      .lean(),
    Order.countDocuments(match)
  ]);
  return {
    payments,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit)
    }
  };
};

export const exportAdminOrdersCsv = async (filters = {}) => {
  const escape = (value) => {
    const text = value == null ? '' : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Order ID', 'Date', 'Customer ID', 'Status', 'Payment Status', 'Refund Status', 'Total', 'Currency', 'Refunded', 'Net']
  ];
  const pageLimit = 100;
  const maxRows = 10000;
  let page = 1;
  let total;
  let truncated = false;

  do {
    const result = await getAdminOrders({ ...filters, page, limit: pageLimit });
    total = result.pagination.total;
    for (const order of result.orders) {
      if (rows.length - 1 >= maxRows) {
        truncated = true;
        break;
      }
      rows.push([
        order._id,
        order.createdAt?.toISOString(),
        order.userId?._id || order.userId || '',
        order.status,
        order.paymentStatus,
        order.refundStatus,
        order.totalAmount,
        order.currency,
        order.refundedAmount,
        order.netAmount ?? Number(order.totalAmount) - Number(order.refundedAmount || 0)
      ]);
    }
    page += 1;
  } while (!truncated && rows.length - 1 < total && page <= Math.ceil(total / pageLimit));

  return {
    csv: rows.map((row) => row.map(escape).join(',')).join('\n'),
    exported: rows.length - 1,
    total,
    truncated
  };
};
