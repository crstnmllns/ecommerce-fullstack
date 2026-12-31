import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  refundOrderPayment,
  resolveInventoryConflict
} from '../src/services/paymentReconciliationService.js';
import { refundOrderSchema } from '../src/validators/requestSchemas.js';

const createEventModel = () => {
  const events = new Map();
  return {
    events,
    async findOne(filter) {
      return events.get(filter.eventId) || null;
    },
    async updateOne(filter, update, options = {}) {
      const id = filter.eventId;
      const current = events.get(id);
      if (!current && !options.upsert) return null;
      const next = {
        ...(current || {}),
        ...(update.$setOnInsert || {}),
        ...(update.$set || {})
      };
      if (update.$inc) {
        for (const [key, value] of Object.entries(update.$inc)) {
          next[key] = (next[key] || 0) + value;
        }
      }
      events.set(id, next);
      return next;
    },
    async create(docs) {
      for (const doc of docs) events.set(doc.eventId, { ...doc });
      return docs;
    }
  };
};

const createOrderModel = (initialOrder) => {
  let order = { ...initialOrder };
  return {
    get order() {
      return order;
    },
    async findById() {
      return { ...order };
    },
    async findOne() {
      return { ...order };
    },
    async updateOne(_filter, update) {
      order = { ...order, ...(update.$set || {}) };
      return { acknowledged: true, matchedCount: 1 };
    }
  };
};

const createProductModel = ({ available = true } = {}) => ({
  stock: 3,
  async findOneAndUpdate(_filter, update) {
    if (!available) return null;
    this.stock += update.$inc.stock;
    return { _id: '507f1f77bcf86cd799439013', stock: this.stock };
  }
});

const conflictOrder = {
  _id: '507f1f77bcf86cd799439021',
  items: [{ productId: '507f1f77bcf86cd799439013', quantity: 2 }],
  totalAmount: 1000,
  currency: 'CLP',
  status: 'paid',
  inventoryStatus: 'conflict',
  paymentStatus: 'succeeded'
};

const paidOrder = {
  _id: '507f1f77bcf86cd799439022',
  stripeSessionId: 'cs_test_refund',
  stripePaymentIntentId: 'pi_test_refund',
  items: [{ productId: '507f1f77bcf86cd799439013', quantity: 1 }],
  totalAmount: 1000,
  refundedAmount: 0,
  netAmount: 1000,
  currency: 'CLP',
  status: 'paid',
  inventoryStatus: 'committed',
  paymentStatus: 'succeeded',
  refundStatus: 'none',
  stripeRefundId: null
};

const createStripeRefundClient = () => {
  const calls = [];
  return {
    calls,
    refunds: {
      async create(params, options) {
        calls.push({ params, options });
        return { id: `re_test_${calls.length}`, amount: params.amount };
      }
    }
  };
};

test('resolveInventoryConflict commits stock once and records a processed event', async () => {
  const orderModel = createOrderModel(conflictOrder);
  const productModel = createProductModel();
  const eventModel = createEventModel();
  const options = {
    orderModel,
    productModel,
    eventModel,
    runInTransaction: (operation) => operation(null)
  };

  const result = await resolveInventoryConflict(conflictOrder._id, options);
  assert.equal(result.resolved, true);
  assert.equal(result.inventoryStatus, 'committed');
  assert.equal(orderModel.order.inventoryStatus, 'committed');
  assert.equal(productModel.stock, 1);
  assert.equal(eventModel.events.get(`admin_inventory_${conflictOrder._id}`).status, 'processed');

  const replay = await resolveInventoryConflict(conflictOrder._id, options);
  assert.equal(replay.duplicate, true);
  assert.equal(productModel.stock, 1);
});

test('resolveInventoryConflict keeps the conflict and reports 409 when stock is insufficient', async () => {
  const orderModel = createOrderModel(conflictOrder);
  const eventModel = createEventModel();
  const options = {
    orderModel,
    productModel: createProductModel({ available: false }),
    eventModel,
    runInTransaction: (operation) => operation(null)
  };

  await assert.rejects(
    () => resolveInventoryConflict(conflictOrder._id, options),
    (error) => error.status === 409
  );
  assert.equal(orderModel.order.inventoryStatus, 'conflict');
  const event = eventModel.events.get(`admin_inventory_${conflictOrder._id}`);
  assert.equal(event.status, 'ignored');
  assert.equal(event.reason, 'inventory_unavailable');
});

test('refundOrderPayment refunds the full remaining amount and blocks a second refund', async () => {
  const orderModel = createOrderModel(paidOrder);
  const eventModel = createEventModel();
  const stripeClient = createStripeRefundClient();
  const options = {
    stripeClient,
    orderModel,
    eventModel,
    runInTransaction: (operation) => operation(null)
  };

  const result = await refundOrderPayment(paidOrder._id, {}, options);
  assert.equal(result.refundStatus, 'refunded');
  assert.equal(result.paymentStatus, 'refunded');
  assert.equal(result.refundedAmount, 1000);
  assert.equal(result.amount, 1000);
  assert.equal(stripeClient.calls.length, 1);
  assert.equal(stripeClient.calls[0].params.amount, 1000);
  assert.equal(orderModel.order.refundedAmount, 1000);
  assert.equal(orderModel.order.netAmount, 0);
  assert.equal(orderModel.order.refundStatus, 'refunded');
  assert.equal(orderModel.order.stripeRefundId, 're_test_1');
  assert.equal(eventModel.events.values().next().value.status, 'processed');

  await assert.rejects(
    () => refundOrderPayment(paidOrder._id, {}, options),
    (error) => error.status === 409
  );
  assert.equal(stripeClient.calls.length, 1);
});

test('refundOrderPayment supports partial refunds, idempotent replays, and validates the remaining balance', async () => {
  const orderModel = createOrderModel(paidOrder);
  const eventModel = createEventModel();
  const stripeClient = createStripeRefundClient();
  const options = {
    stripeClient,
    orderModel,
    eventModel,
    runInTransaction: (operation) => operation(null)
  };

  const first = await refundOrderPayment(paidOrder._id, {
    amount: 300,
    reason: 'requested_by_customer',
    idempotencyKey: 'refund-key-0001'
  }, options);
  assert.equal(first.refundStatus, 'partial');
  assert.equal(first.refundedAmount, 300);
  assert.equal(orderModel.order.netAmount, 700);
  assert.equal(stripeClient.calls[0].params.reason, 'requested_by_customer');

  const replay = await refundOrderPayment(paidOrder._id, {
    amount: 300,
    reason: 'requested_by_customer',
    idempotencyKey: 'refund-key-0001'
  }, options);
  assert.equal(replay.duplicate, true);
  assert.equal(replay.refundId, 're_test_1');
  assert.equal(stripeClient.calls.length, 1);

  const second = await refundOrderPayment(paidOrder._id, {
    amount: 200,
    idempotencyKey: 'refund-key-0002'
  }, options);
  assert.equal(second.refundedAmount, 500);
  assert.equal(second.refundStatus, 'partial');

  await assert.rejects(
    () => refundOrderPayment(paidOrder._id, { amount: 501 }, options),
    (error) => error.status === 400
  );
  assert.equal(stripeClient.calls.length, 2);
});

test('refundOrderPayment records a failed Stripe attempt without changing the order', async () => {
  const orderModel = createOrderModel(paidOrder);
  const eventModel = createEventModel();
  const stripeClient = {
    refunds: {
      async create() {
        const error = new Error('Stripe no disponible');
        error.type = 'StripeAPIError';
        throw error;
      }
    }
  };

  await assert.rejects(
    () => refundOrderPayment(paidOrder._id, { idempotencyKey: 'refund-key-fail' }, {
      stripeClient,
      orderModel,
      eventModel,
      runInTransaction: (operation) => operation(null)
    }),
    (error) => error.status === 502
  );
  assert.equal(orderModel.order.refundedAmount, 0);
  const event = eventModel.events.get(`admin_refund_${paidOrder._id}_refund-key-fail`);
  assert.equal(event.status, 'ignored');
  assert.equal(event.reason, 'refund_failed');
});

test('refundOrderSchema validates amount, reason, and idempotency key', () => {
  assert.equal(refundOrderSchema.safeParse({}).success, true);
  assert.equal(refundOrderSchema.safeParse({ amount: 1, reason: 'duplicate', idempotencyKey: 'abc12345' }).success, true);
  assert.equal(refundOrderSchema.safeParse({ amount: 0 }).success, false);
  assert.equal(refundOrderSchema.safeParse({ amount: 10.5 }).success, false);
  assert.equal(refundOrderSchema.safeParse({ reason: 'other' }).success, false);
  assert.equal(refundOrderSchema.safeParse({ idempotencyKey: 'short' }).success, false);
  assert.equal(refundOrderSchema.safeParse({ unknown: true }).success, false);
});
