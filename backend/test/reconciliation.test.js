import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reconcileOrderPayment } from '../src/services/paymentReconciliationService.js';

const createEventModel = () => {
  const events = new Map();
  return {
    events,
    async findOne(filter) {
      return events.get(filter.eventId) || null;
    },
    async updateOne(filter, update, options = {}) {
      const current = events.get(filter.eventId) || { eventId: filter.eventId };
      const next = { ...current, ...(update.$set || {}) };
      if (!current.eventId && !options.upsert) return null;
      events.set(filter.eventId, next);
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
      return { acknowledged: true };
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

const baseOrder = {
  _id: '507f1f77bcf86cd799439011',
  stripeSessionId: 'cs_test_reconcile',
  items: [{ productId: '507f1f77bcf86cd799439013', quantity: 1 }],
  totalAmount: 1000,
  currency: 'CLP',
  status: 'pending',
  inventoryStatus: 'not_applied',
  paymentStatus: 'not_started'
};

const paidSession = {
  id: 'cs_test_reconcile',
  status: 'complete',
  payment_status: 'paid',
  amount_total: 1000,
  currency: 'clp',
  payment_intent: 'pi_reconcile'
};

test('reconcileOrderPayment marks a paid Stripe session and commits inventory once', async () => {
  const orderModel = createOrderModel(baseOrder);
  const eventModel = createEventModel();
  const productModel = createProductModel();
  const options = {
    stripeClient: { checkout: { sessions: { retrieve: async () => paidSession } } },
    orderModel,
    productModel,
    eventModel,
    runInTransaction: (operation) => operation(null)
  };

  const result = await reconcileOrderPayment(baseOrder._id, options);

  assert.equal(result.status, 'paid');
  assert.equal(result.inventoryStatus, 'committed');
  assert.equal(result.reconciled, true);
  assert.equal(orderModel.order.status, 'paid');
  assert.equal(orderModel.order.inventoryStatus, 'committed');
  assert.equal(productModel.stock, 2);
  assert.equal(eventModel.events.get('reconcile_session_cs_test_reconcile').status, 'processed');

  const duplicate = await reconcileOrderPayment(baseOrder._id, options);
  assert.equal(duplicate.duplicate, true);
  assert.equal(productModel.stock, 2);
});

test('reconcileOrderPayment flags inventory conflicts without decrementing other items', async () => {
  const orderModel = createOrderModel(baseOrder);
  const eventModel = createEventModel();
  const productModel = createProductModel({ available: false });

  const result = await reconcileOrderPayment(baseOrder._id, {
    stripeClient: { checkout: { sessions: { retrieve: async () => paidSession } } },
    orderModel,
    productModel,
    eventModel,
    runInTransaction: (operation) => operation(null)
  });

  assert.equal(result.inventoryStatus, 'conflict');
  assert.equal(orderModel.order.status, 'paid');
  assert.equal(orderModel.order.inventoryStatus, 'conflict');
});

test('reconcileOrderPayment rejects paid sessions with mismatched amounts', async () => {
  const orderModel = createOrderModel(baseOrder);
  const eventModel = createEventModel();

  await assert.rejects(
    () => reconcileOrderPayment(baseOrder._id, {
      stripeClient: {
        checkout: {
          sessions: {
            retrieve: async () => ({ ...paidSession, amount_total: 999 })
          }
        }
      },
      orderModel,
      eventModel,
      runInTransaction: (operation) => operation(null)
    }),
    (error) => error.status === 409
  );

  assert.equal(orderModel.order.status, 'pending');
  assert.equal(
    eventModel.events.get('reconcile_session_cs_test_reconcile').reason,
    'amount_or_currency_mismatch'
  );
});

test('reconcileOrderPayment expires pending orders when Stripe session expired', async () => {
  const orderModel = createOrderModel(baseOrder);
  const eventModel = createEventModel();

  const result = await reconcileOrderPayment(baseOrder._id, {
    stripeClient: {
      checkout: {
        sessions: {
          retrieve: async () => ({
            ...paidSession,
            status: 'expired',
            payment_status: 'unpaid'
          })
        }
      }
    },
    orderModel,
    eventModel,
    runInTransaction: (operation) => operation(null)
  });

  assert.equal(result.status, 'expired');
  assert.equal(orderModel.order.status, 'expired');
});
