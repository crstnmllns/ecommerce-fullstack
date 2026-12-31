import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'orders-tests-secret';

const [
  { getUserOrders },
  { app },
  { default: User },
  { default: Order }
] = await Promise.all([
  import('../src/services/orderService.js'),
  import('../src/server.js'),
  import('../src/models/User.js'),
  import('../src/models/Order.js')
]);

const USER_A = '507f1f77bcf86cd799439041';
const USER_B = '507f1f77bcf86cd799439042';
const ORDER_ID = '507f1f77bcf86cd799439051';

const makeOrder = (overrides = {}) => ({
  _id: ORDER_ID,
  userId: USER_A,
  items: [{ productId: '507f1f77bcf86cd799439061', name: 'Producto', quantity: 2, unitPrice: 1000, subtotal: 2000 }],
  totalAmount: 2000,
  refundedAmount: 0,
  netAmount: 2000,
  currency: 'CLP',
  status: 'paid',
  paymentStatus: 'succeeded',
  refundStatus: 'none',
  inventoryStatus: 'committed',
  createdAt: new Date('2026-01-02T03:04:05.000Z'),
  updatedAt: new Date('2026-01-02T03:04:05.000Z'),
  ...overrides
});

const queryChain = (result) => {
  const chain = {
    select() { return chain; },
    sort() { return chain; },
    skip() { return chain; },
    limit() { return chain; },
    lean: async () => result
  };
  return chain;
};

test('getUserOrders filters by user, paginates, and omits Stripe secrets', async () => {
  let capturedFilter;
  const orderModel = {
    find: (filter) => {
      capturedFilter = filter;
      return queryChain([makeOrder()]);
    },
    countDocuments: async () => 12
  };

  const result = await getUserOrders(USER_A, { page: 2, limit: 5 }, { orderModel });

  assert.deepEqual(capturedFilter, { userId: USER_A });
  assert.equal(result.orders.length, 1);
  assert.equal(result.orders[0].stripeSessionId, undefined);
  assert.deepEqual(result.pagination, { page: 2, limit: 5, total: 12, pages: 3 });
});

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

const tokenFor = (userId) => jwt.sign({ id: userId, role: 'user', tv: 0 }, process.env.JWT_SECRET);

test('GET /api/orders requires auth, scopes to the current user, and validates pagination', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'user', tokenVersion: 0 }));
  let capturedFilter;
  context.mock.method(Order, 'find', (filter) => {
    capturedFilter = filter;
    return queryChain([makeOrder()]);
  });
  context.mock.method(Order, 'countDocuments', async () => 1);

  const unauthenticated = await fetch(`${baseUrl}/api/orders`);
  assert.equal(unauthenticated.status, 401);

  const response = await fetch(`${baseUrl}/api/orders?page=1&limit=5`, {
    headers: { Authorization: `Bearer ${tokenFor(USER_B)}` }
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(capturedFilter, { userId: USER_B });
  assert.equal(body.orders[0]._id, ORDER_ID);
  assert.deepEqual(body.pagination, { page: 1, limit: 5, total: 1, pages: 1 });

  const invalid = await fetch(`${baseUrl}/api/orders?page=0&limit=500`, {
    headers: { Authorization: `Bearer ${tokenFor(USER_B)}` }
  });
  assert.equal(invalid.status, 400);
});
