import Order from '../models/Order.js';
import { HttpError } from '../errors/HttpError.js';

export const getStatus = async (orderId, userId) => {
  const order = await Order.findById(orderId);
  if (!order) throw new HttpError(404, 'Pedido no encontrado.');
  if (order.userId && String(order.userId) !== String(userId ?? '')) {
    throw new HttpError(404, 'Pedido no encontrado.');
  }

  return {
    status: order.status,
    inventoryStatus: order.inventoryStatus
  };
};

export const getUserOrders = async (userId, { page = 1, limit = 10 } = {}, { orderModel = Order } = {}) => {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
  const match = { userId };

  const [orders, total] = await Promise.all([
    orderModel.find(match)
      .select({
        items: 1,
        totalAmount: 1,
        refundedAmount: 1,
        netAmount: 1,
        currency: 1,
        status: 1,
        paymentStatus: 1,
        refundStatus: 1,
        inventoryStatus: 1,
        createdAt: 1,
        updatedAt: 1
      })
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    orderModel.countDocuments(match)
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
