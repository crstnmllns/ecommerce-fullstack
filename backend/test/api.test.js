import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import Stripe from 'stripe';
import mongoose from 'mongoose';

process.env.JWT_SECRET = 'api-tests-only-secret';
process.env.STRIPE_SECRET_KEY = 'sk_test_api_tests_key';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_api_tests_secret';
process.env.CORS_ALLOWED_ORIGINS = 'https://staging.e-full-stack.example';
process.env.CORS_ALLOW_NETLIFY_PREVIEWS = 'true';
process.env.AUTH_RATE_LIMIT_MAX = '1000';
process.env.CHECKOUT_RATE_LIMIT_MAX = '1000';

const [
  { app, createReadinessHandler }, { default: User }, { default: Product }, { default: Order },
  { default: StripeEvent }, { createCheckoutSession }, { processStripeWebhook },
  { syncHistoricalStripeData }, { resolveAdminDateRange, getAdminSummary, getAdminOrders },
  { createRateLimiter }, { config }
] = await Promise.all([
  import('../src/server.js'),
  import('../src/models/User.js'),
  import('../src/models/Product.js'),
  import('../src/models/Order.js'),
  import('../src/models/StripeEvent.js'),
  import('../src/services/checkoutService.js'),
  import('../src/services/stripeWebhookService.js'),
  import('../src/services/stripeSyncService.js'),
  import('../src/services/adminService.js'),
  import('../src/middleware/rateLimit.js'),
  import('../src/config/config.ts')
]);

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

const send = (path, options = {}) => fetch(`${baseUrl}${path}`, options);

const sendJson = (path, body, options = {}) => send(path, {
  ...options,
  method: options.method || 'POST',
  headers: { 'Content-Type': 'application/json', ...options.headers },
  body: JSON.stringify(body)
});

test('CORS accepts configured origins and Netlify deploy previews', async () => {
  const preflightHeaders = {
    Origin: 'https://staging.e-full-stack.example',
    'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'content-type'
  };
  const configured = await send('/api/auth/signup', {
    method: 'OPTIONS',
    headers: preflightHeaders
  });
  assert.equal(configured.status, 204);
  assert.equal(
    configured.headers.get('access-control-allow-origin'),
    'https://staging.e-full-stack.example'
  );

  const preview = await send('/api/auth/signup', {
    method: 'OPTIONS',
    headers: {
      ...preflightHeaders,
      Origin: 'https://deploy-preview-42--e-full-stack.netlify.app'
    }
  });
  assert.equal(preview.status, 204);
  assert.equal(
    preview.headers.get('access-control-allow-origin'),
    'https://deploy-preview-42--e-full-stack.netlify.app'
  );
});

const userToken = () => jwt.sign(
  { id: '507f1f77bcf86cd799439011', role: 'user' },
  process.env.JWT_SECRET
);

const adminToken = () => jwt.sign(
  { id: '507f1f77bcf86cd799439012', role: 'admin' },
  process.env.JWT_SECRET
);

test('/health/ready reports database readiness', async () => {
  const disconnected = await send('/health/ready');
  assert.equal(disconnected.status, 503);
  assert.deepEqual(await disconnected.json(), { status: 'not_ready', database: 'disconnected' });

  const makeResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  });
  const ready = makeResponse();
  createReadinessHandler(() => true)({}, ready);
  assert.equal(ready.statusCode, 200);
  assert.deepEqual(ready.body, { status: 'ready', database: 'connected' });

  const notReady = makeResponse();
  createReadinessHandler(() => false)({}, notReady);
  assert.equal(notReady.statusCode, 503);
  assert.deepEqual(notReady.body, { status: 'not_ready', database: 'disconnected' });
});

test('rate limiter blocks requests above max and resets after the window', () => {
  let clock = 1000;
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, now: () => clock });
  const makeResponse = () => ({
    headers: {},
    statusCode: 200,
    body: null,
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  });
  const call = (ip) => {
    let nextCalled = false;
    const res = makeResponse();
    limiter({ ip }, res, () => { nextCalled = true; });
    return { res, nextCalled };
  };

  assert.equal(call('1.1.1.1').nextCalled, true);
  assert.equal(call('1.1.1.1').nextCalled, true);

  const blocked = call('1.1.1.1');
  assert.equal(blocked.nextCalled, false);
  assert.equal(blocked.res.statusCode, 429);
  assert.equal(blocked.res.headers['Retry-After'], '60');
  assert.equal(blocked.res.body.message, 'Demasiadas solicitudes. Intenta nuevamente más tarde.');
  assert.equal(call('2.2.2.2').nextCalled, true);

  clock += 60001;
  assert.equal(call('1.1.1.1').nextCalled, true);
});

test('signup creates a user and returns 201', async (context) => {
  context.mock.method(User.prototype, 'save', async function saveUser() {
    assert.equal(this.role, 'user');
    assert.equal(this.email, 'test@example.com');
    this._id = '507f1f77bcf86cd799439011';
    return this;
  });

  const response = await sendJson('/api/auth/signup', {
    name: 'Test User',
    email: ' TEST@EXAMPLE.COM ',
    password: 'test-password',
    role: 'admin'
  });

  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { msg: 'Usuario creado' });
});

test('login returns a signed token and public user data', async (context) => {
  const user = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Test User',
    email: 'test@example.com',
    role: 'user',
    comparePwd: async (candidate) => candidate === 'test-password'
  };
  context.mock.method(User, 'findOne', async ({ email }) => {
    assert.equal(email, user.email);
    return user;
  });

  const response = await sendJson('/api/auth/login', {
    email: ' TEST@EXAMPLE.COM ',
    password: 'test-password'
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).id, user._id);
  assert.deepEqual(body.user, {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role
  });
});

test('current-user endpoint requires a valid token and returns public user data', async (context) => {
  const user = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Test User',
    email: 'test@example.com',
    role: 'user',
    password: 'must-not-be-returned'
  };
  context.mock.method(User, 'findById', async () => user);

  const unauthorized = await send('/api/auth/me');
  assert.equal(unauthorized.status, 401);

  const invalidToken = await send('/api/auth/me', {
    headers: { Authorization: 'Bearer invalid-token' }
  });
  assert.equal(invalidToken.status, 401);

  const response = await send('/api/auth/me', {
    headers: { Authorization: `Bearer ${userToken()}` }
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

test('current-user endpoint rejects a valid token for a deleted account', async (context) => {
  context.mock.method(User, 'findById', async () => null);

  const response = await send('/api/auth/me', {
    headers: { Authorization: `Bearer ${userToken()}` }
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { message: 'La sesión ya no es válida.' });
});

test('admin dashboard routes require authentication and the admin role', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'user' }));

  const unauthorized = await send('/api/admin/dashboard/summary');
  assert.equal(unauthorized.status, 401);

  const forbidden = await send('/api/admin/dashboard/summary', {
    headers: { Authorization: `Bearer ${userToken()}` }
  });
  assert.equal(forbidden.status, 403);
});

test('admin routes use the current database role instead of the JWT claim', async (context) => {
  let currentRole = 'user';
  context.mock.method(User, 'findById', async () => ({ role: currentRole }));

  const revokedAdmin = await send('/api/admin/dashboard/summary', {
    headers: { Authorization: `Bearer ${adminToken()}` }
  });
  assert.equal(revokedAdmin.status, 403);
  assert.deepEqual(await revokedAdmin.json(), { message: 'Acceso denegado.' });

  currentRole = 'admin';
  const promotedUser = await send('/api/admin/dashboard/summary?page=0', {
    headers: { Authorization: `Bearer ${userToken()}` }
  });
  assert.equal(promotedUser.status, 400);
  assert.equal((await promotedUser.json()).message, 'La solicitud contiene datos inválidos.');
});

test('auth rejects invalid signup and login data with 400', async () => {
  const invalidSignup = await sendJson('/api/auth/signup', {
    name: '   ',
    email: 'not-an-email',
    password: ''
  });
  const invalidLogin = await sendJson('/api/auth/login', {
    email: 'not-an-email',
    password: '   '
  });

  assert.equal(invalidSignup.status, 400);
  assert.equal(invalidLogin.status, 400);
});

test('protected product writes return 401 without a token', async () => {
  const responses = await Promise.all([
    sendJson('/api/products', { name: 'Test product', price: 100 }),
    send('/api/products/507f1f77bcf86cd799439011', { method: 'PUT' }),
    send('/api/products/507f1f77bcf86cd799439011', { method: 'DELETE' })
  ]);

  assert.deepEqual(responses.map(({ status }) => status), [401, 401, 401]);
  for (const response of responses) {
    assert.deepEqual(await response.json(), { message: 'Sin token.' });
  }
});

test('authenticated non-admin users receive 403 for product writes', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'user' }));
  const headers = { Authorization: `Bearer ${userToken()}` };
  const responses = await Promise.all([
    sendJson('/api/products', { name: 'Test product', price: 100 }, { headers }),
    sendJson('/api/products/507f1f77bcf86cd799439011', { name: 'Changed' }, {
      method: 'PUT',
      headers
    }),
    send('/api/products/507f1f77bcf86cd799439011', {
      method: 'DELETE',
      headers
    })
  ]);

  assert.deepEqual(responses.map(({ status }) => status), [403, 403, 403]);
  for (const response of responses) {
    assert.deepEqual(await response.json(), { message: 'Acceso denegado.' });
  }
});

test('authenticated requests can exercise product CRUD without a database', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'admin' }));
  const productId = '507f1f77bcf86cd799439011';
  const product = { _id: productId, name: 'Test product', price: 100, stock: 3 };
  let updateOptions;

  context.mock.method(Product.prototype, 'save', async function saveProduct() {
    this._id = productId;
    return this;
  });
  const productQuery = {
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    lean: async () => [product]
  };
  context.mock.method(Product, 'find', () => productQuery);
  context.mock.method(Product, 'countDocuments', async () => 1);
  context.mock.method(Product, 'findById', async () => product);
  context.mock.method(Product, 'findByIdAndUpdate', async (_id, _payload, options) => {
    updateOptions = options;
    return { ...product, price: 120 };
  });
  context.mock.method(Product, 'findByIdAndDelete', async () => product);

  const headers = { Authorization: `Bearer ${adminToken()}` };
  const created = await sendJson('/api/products', {
    name: product.name,
    price: product.price,
    stock: product.stock
  }, { headers });
  assert.equal(created.status, 201);
  assert.equal((await created.json()).name, product.name);

  const list = await send('/api/products');
  assert.equal(list.status, 200);
  assert.equal((await list.json()).products.length, 1);
  assert.deepEqual((await (await send('/api/products?q=test&category=Zapatillas&page=2&limit=5')).json()).pagination, {
    page: 2,
    limit: 5,
    total: 1,
    pages: 1
  });

  const detail = await send(`/api/products/${productId}`);
  assert.equal(detail.status, 200);
  assert.equal((await detail.json())._id, productId);

  const updated = await sendJson(`/api/products/${productId}`, { price: 120 }, {
    method: 'PUT',
    headers
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).price, 120);
  assert.deepEqual(updateOptions, { new: true, runValidators: true });

  const deleted = await send(`/api/products/${productId}`, {
    method: 'DELETE',
    headers
  });
  assert.equal(deleted.status, 200);
  assert.deepEqual(await deleted.json(), { message: 'Producto eliminado' });
});

test('product catalog supports text search, category filtering, and pagination', async (context) => {
  let receivedFilter;
  let skipValue;
  let limitValue;
  const query = {
    sort() { return this; },
    skip(value) { skipValue = value; return this; },
    limit(value) { limitValue = value; return this; },
    lean: async () => [{ _id: 'p1', name: 'Zapatilla urbana', category: 'Zapatillas' }]
  };
  context.mock.method(Product, 'find', (filter) => {
    receivedFilter = filter;
    return query;
  });
  context.mock.method(Product, 'countDocuments', async () => 21);

  const response = await send('/api/products?q=zapa&category=Zapatillas&page=2&limit=10');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.products.length, 1);
  assert.equal(body.products[0]._id, 'p1');
  assert.deepEqual(body.pagination, { page: 2, limit: 10, total: 21, pages: 3 });
  assert.equal(skipValue, 10);
  assert.equal(limitValue, 10);
  assert.ok(Array.isArray(receivedFilter.$and));
  assert.ok(receivedFilter.$and[0].$or[0].name.test('ZAPATILLA'));
  assert.ok(receivedFilter.$and[1].category.test('zapatillas'));

  const invalidPage = await send('/api/products?page=0');
  assert.equal(invalidPage.status, 400);
  const invalidLimit = await send('/api/products?limit=51');
  assert.equal(invalidLimit.status, 400);
});

test('product validation rejects invalid values and fields outside the allowlist', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'admin' }));
  const headers = { Authorization: `Bearer ${adminToken()}` };
  const invalidCreate = await sendJson('/api/products', {
    name: ' ',
    price: -10,
    stock: -1,
    role: 'admin'
  }, { headers });
  const invalidUpdate = await sendJson('/api/products/507f1f77bcf86cd799439011', {
    price: 120,
    unexpected: true
  }, { method: 'PUT', headers });
  const emptyUpdate = await sendJson('/api/products/507f1f77bcf86cd799439011', {}, {
    method: 'PUT',
    headers
  });

  assert.equal(invalidCreate.status, 400);
  assert.equal(invalidUpdate.status, 400);
  assert.equal(emptyUpdate.status, 400);
});

test('malformed product IDs return 400 instead of reaching Mongoose', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'admin' }));
  const headers = { Authorization: `Bearer ${adminToken()}` };
  const responses = await Promise.all([
    send('/api/products/not-an-object-id'),
    sendJson('/api/products/not-an-object-id', { price: 100 }, { method: 'PUT', headers }),
    send('/api/products/not-an-object-id', { method: 'DELETE', headers })
  ]);

  assert.deepEqual(responses.map(({ status }) => status), [400, 400, 400]);
});

test('missing products return a standard 404 for read, update, and delete', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'admin' }));
  context.mock.method(Product, 'findById', async () => null);
  context.mock.method(Product, 'findByIdAndUpdate', async () => null);
  context.mock.method(Product, 'findByIdAndDelete', async () => null);

  const productId = '507f1f77bcf86cd799439011';
  const headers = { Authorization: `Bearer ${adminToken()}` };
  const responses = await Promise.all([
    send(`/api/products/${productId}`),
    sendJson(`/api/products/${productId}`, { price: 120 }, { method: 'PUT', headers }),
    send(`/api/products/${productId}`, { method: 'DELETE', headers })
  ]);

  assert.deepEqual(responses.map(({ status }) => status), [404, 404, 404]);
  for (const response of responses) {
    assert.deepEqual(await response.json(), { message: 'Producto no encontrado.' });
  }
});

test('duplicate database values return 409 without exposing database details', async (context) => {
  context.mock.method(User.prototype, 'save', async () => {
    throw Object.assign(new Error('E11000 duplicate key secret-index-value'), { code: 11000 });
  });

  const response = await sendJson('/api/auth/signup', {
    name: 'Test User',
    email: 'test@example.com',
    password: 'test-password'
  });

  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { message: 'Ya existe un registro con esos datos.' });
});

test('unknown routes return 404 and untrusted CORS origins receive 403', async () => {
  const notFound = await send('/api/unknown');
  assert.equal(notFound.status, 404);
  assert.deepEqual(await notFound.json(), { message: 'Ruta no encontrada.' });

  const previousEnvironment = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const blockedOrigin = await send('/api/products', {
      headers: { Origin: 'https://untrusted.example' }
    });
    assert.equal(blockedOrigin.status, 403);
    assert.deepEqual(await blockedOrigin.json(), { message: 'Origen no permitido.' });
  } finally {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});

test('checkout accepts only product IDs and valid quantities', async () => {
  const productId = '507f1f77bcf86cd799439011';
  const responses = await Promise.all([
    sendJson('/api/payments/create-checkout-session', { items: [] }),
    sendJson('/api/payments/create-checkout-session', {
      items: [{ productId: 'not-an-object-id', quantity: 1 }]
    }),
    sendJson('/api/payments/create-checkout-session', {
      items: [{ productId, quantity: 0 }]
    }),
    sendJson('/api/payments/create-checkout-session', {
      items: [{ productId, quantity: 101 }]
    }),
    sendJson('/api/payments/create-checkout-session', {
      items: [{ productId, name: 'Tampered name', price: 1, quantity: 1 }]
    })
  ]);

  assert.deepEqual(responses.map(({ status }) => status), [400, 400, 400, 400, 400]);
});

test('order status endpoint validates IDs and returns persisted status', async (context) => {
  const orderId = '507f1f77bcf86cd799439011';
  let order = { status: 'pending', inventoryStatus: 'not_applied' };
  context.mock.method(Order, 'findById', async () => order);

  const invalid = await send(`/api/payments/orders/not-an-object-id/status`);
  assert.equal(invalid.status, 400);

  const pending = await send(`/api/payments/orders/${orderId}/status`);
  assert.equal(pending.status, 200);
  assert.deepEqual(await pending.json(), {
    status: 'pending',
    inventoryStatus: 'not_applied'
  });

  order = null;
  const missing = await send(`/api/payments/orders/${orderId}/status`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { message: 'Pedido no encontrado.' });
});

test('order status for authenticated orders is restricted to their owner', async (context) => {
  const orderId = '507f1f77bcf86cd799439011';
  const ownerId = '507f1f77bcf86cd799439012';
  context.mock.method(Order, 'findById', async () => ({
    status: 'paid',
    inventoryStatus: 'applied',
    userId: ownerId
  }));

  const unauthenticated = await send(`/api/payments/orders/${orderId}/status`);
  assert.equal(unauthenticated.status, 404);

  const otherUser = await send(`/api/payments/orders/${orderId}/status`, {
    headers: { Authorization: `Bearer ${userToken()}` }
  });
  assert.equal(otherUser.status, 404);

  const ownerToken = jwt.sign({ id: ownerId, role: 'user' }, process.env.JWT_SECRET);
  const owner = await send(`/api/payments/orders/${orderId}/status`, {
    headers: { Authorization: `Bearer ${ownerToken}` }
  });
  assert.equal(owner.status, 200);
  assert.deepEqual(await owner.json(), { status: 'paid', inventoryStatus: 'applied' });
});

test('checkout builds Stripe line items from current MongoDB product data', async (context) => {
  const productId = '507f1f77bcf86cd799439011';
  const product = {
    _id: productId,
    name: 'Nombre oficial',
    price: 12990,
    stock: 4
  };
  context.mock.method(Product, 'find', async (filter) => {
    assert.deepEqual(filter, { _id: { $in: [productId] } });
    return [product];
  });
  const savedOrders = [];
  context.mock.method(Order.prototype, 'save', async function saveOrder() {
    savedOrders.push(this.toObject());
    return this;
  });

  let stripeRequest;
  const stripeClient = {
    checkout: {
      sessions: {
        create: async (request) => {
          stripeRequest = request;
          return { id: 'cs_test_catalog_price' };
        }
      }
    }
  };

  const result = await createCheckoutSession([
    { productId, name: 'Nombre alterado', price: 1, quantity: 2 }
  ], {
    successUrl: 'http://localhost:5173/success',
    cancelUrl: 'http://localhost:5173/cancel',
    stripeClient
  });

  assert.equal(result.session.id, 'cs_test_catalog_price');
  assert.ok(result.orderId);
  assert.deepEqual(stripeRequest.line_items, [{
    price_data: {
      currency: 'CLP',
      product_data: { name: 'Nombre oficial' },
      unit_amount: 12990
    },
    quantity: 2
  }]);
  assert.equal(
    stripeRequest.success_url,
    `http://localhost:5173/success?orderId=${result.orderId}`
  );
  assert.equal(stripeRequest.cancel_url, 'http://localhost:5173/cancel');
  assert.equal(stripeRequest.client_reference_id, result.orderId);
  assert.deepEqual(stripeRequest.metadata, { orderId: result.orderId });
  assert.equal(savedOrders.length, 2);
  assert.deepEqual(savedOrders[0].items.map(({ name, unitPrice, quantity, subtotal }) => ({
    name, unitPrice, quantity, subtotal
  })), [{ name: 'Nombre oficial', unitPrice: 12990, quantity: 2, subtotal: 25980 }]);
  assert.equal(savedOrders[0].totalAmount, 25980);
  assert.equal(savedOrders[0].status, 'pending');
  assert.equal(savedOrders[1].stripeSessionId, 'cs_test_catalog_price');
});

test('checkout associates authenticated users and keeps guest orders unassigned', async (context) => {
  const productId = '507f1f77bcf86cd799439011';
  const userId = '507f1f77bcf86cd799439099';
  context.mock.method(Product, 'find', async () => [{
    _id: productId, name: 'Producto', price: 1000, stock: 5
  }]);
  const savedUserIds = [];
  context.mock.method(Order.prototype, 'save', async function saveOrder() {
    if (!this.stripeSessionId) savedUserIds.push(this.userId ? this.userId.toString() : null);
    return this;
  });
  const stripeClient = {
    checkout: { sessions: { create: async () => ({ id: 'cs_test_optional_auth' }) } }
  };

  await createCheckoutSession([{ productId, quantity: 1 }], { stripeClient, userId });
  await createCheckoutSession([{ productId, quantity: 1 }], { stripeClient });
  await createCheckoutSession([{ productId, quantity: 1 }], { stripeClient, userId: 'not-an-id' });

  assert.deepEqual(savedUserIds, [userId, null, null]);
});

test('checkout saves a failed order when Stripe session creation fails', async (context) => {
  const productId = '507f1f77bcf86cd799439011';
  context.mock.method(Product, 'find', async () => [{
    _id: productId, name: 'Producto', price: 1200, stock: 2
  }]);
  const savedStatuses = [];
  context.mock.method(Order.prototype, 'save', async function saveOrder() {
    savedStatuses.push(this.status);
    return this;
  });

  await assert.rejects(createCheckoutSession([{ productId, quantity: 1 }], {
    stripeClient: { checkout: { sessions: { create: async () => { throw new Error('Stripe unavailable'); } } } }
  }), /Stripe unavailable/);
  assert.deepEqual(savedStatuses, ['pending', 'failed']);
});

test('missing products and insufficient stock never create a Stripe session', async (context) => {
  const productId = '507f1f77bcf86cd799439011';
  let stripeCalls = 0;
  const stripeClient = {
    checkout: {
      sessions: {
        create: async () => {
          stripeCalls += 1;
          return { id: 'unexpected-session' };
        }
      }
    }
  };

  let products = [];
  context.mock.method(Product, 'find', async () => products);
  await assert.rejects(
    createCheckoutSession([{ productId, quantity: 1 }], { stripeClient }),
    { status: 404 }
  );

  products = [{
    _id: productId,
    name: 'Producto con poco stock',
    price: 1000,
    stock: 1
  }];
  await assert.rejects(
    createCheckoutSession([{ productId, quantity: 2 }], { stripeClient }),
    { status: 409 }
  );

  assert.equal(stripeCalls, 0);
});

test('duplicate checkout lines are combined before checking stock', async (context) => {
  const productId = '507f1f77bcf86cd799439011';
  let stripeCalls = 0;
  context.mock.method(Product, 'find', async () => [{
    _id: productId,
    name: 'Producto',
    price: 1000,
    stock: 3
  }]);

  await assert.rejects(createCheckoutSession([
    { productId, quantity: 2 },
    { productId, quantity: 2 }
  ], {
    stripeClient: {
      checkout: {
        sessions: {
          create: async () => {
            stripeCalls += 1;
            return { id: 'unexpected-session' };
          }
        }
      }
    }
  }), { status: 409 });

  assert.equal(stripeCalls, 0);
});

const webhookEvent = (overrides = {}) => ({
  id: 'evt_payment_completed_1',
  type: 'checkout.session.completed',
  data: { object: {
    id: 'cs_test_webhook_1',
    metadata: { orderId: '507f1f77bcf86cd799439011' },
    client_reference_id: '507f1f77bcf86cd799439011',
    payment_status: 'paid',
    amount_total: 25980,
    currency: 'clp'
  } },
  ...overrides
});

const fakeStripeClient = (event, { invalidSignature = false } = {}) => ({
  webhooks: {
    constructEvent: (payload, signature, secret) => {
      assert.ok(Buffer.isBuffer(payload));
      assert.equal(signature, 'test-signature');
      assert.equal(secret, 'whsec_api_tests_secret');
      if (invalidSignature) throw new Error('invalid signature');
      return event;
    }
  }
});

const runInTestTransaction = (operation) => operation({ testSession: true });

test('Stripe webhook verifies the signature and changes a matching pending order to paid once', async (context) => {
  const orderId = '507f1f77bcf86cd799439011';
  const order = {
    _id: orderId,
    stripeSessionId: 'cs_test_webhook_1',
    status: 'pending',
    currency: 'CLP',
    totalAmount: 25980,
    items: [{ productId: '507f1f77bcf86cd799439012', quantity: 2 }]
  };
  const records = new Map();
  let orderUpdates = 0;
  context.mock.method(StripeEvent, 'findOne', async ({ eventId }) => records.get(eventId) || null);
  context.mock.method(StripeEvent, 'create', async ([record]) => {
    const stored = { ...record };
    records.set(record.eventId, stored);
    return stored;
  });
  context.mock.method(StripeEvent, 'updateOne', async ({ eventId }, update) => {
    Object.assign(records.get(eventId), update.$set);
    return { modifiedCount: 1 };
  });
  context.mock.method(Order, 'findOne', async (query) => {
    assert.equal(query._id.toString(), orderId);
    assert.equal(query.stripeSessionId, order.stripeSessionId);
    return order;
  });
  context.mock.method(Order, 'updateOne', async (query, update) => {
    assert.equal(query.status, 'pending');
    order.status = update.$set.status;
    order.inventoryStatus = update.$set.inventoryStatus || order.inventoryStatus;
    orderUpdates += 1;
    return { modifiedCount: 1 };
  });
  context.mock.method(Product, 'findOneAndUpdate', async (filter, update) => {
    assert.equal(filter.stock.$gte, 2);
    return { stock: 1 + update.$inc.stock };
  });

  const options = {
    stripeClient: fakeStripeClient(webhookEvent()),
    webhookSecret: 'whsec_api_tests_secret',
    runInTransaction: runInTestTransaction
  };
  const first = await processStripeWebhook(Buffer.from('{}'), 'test-signature', options);
  const duplicate = await processStripeWebhook(Buffer.from('{}'), 'test-signature', options);

  assert.deepEqual(first, { received: true, status: 'paid' });
  assert.deepEqual(duplicate, { received: true, duplicate: true });
  assert.equal(order.status, 'paid');
  assert.equal(order.inventoryStatus, 'committed');
  assert.equal(orderUpdates, 1);
  assert.equal(records.get('evt_payment_completed_1').status, 'processed');
});

test('refund webhook updates a real order once and keeps refund state consistent', async (context) => {
  const order = {
    _id: '507f1f77bcf86cd799439011',
    totalAmount: 10000,
    stripePaymentIntentId: 'pi_refund_1',
    status: 'paid',
    paymentStatus: 'succeeded',
    refundStatus: 'none',
    refundedAmount: 0
  };
  const eventRecords = new Map();

  context.mock.method(Order, 'findOne', async () => order);
  context.mock.method(Order, 'updateOne', async (_query, update) => {
    Object.assign(order, update.$set);
  });
  context.mock.method(StripeEvent, 'findOne', async ({ eventId }) => eventRecords.get(eventId) || null);
  context.mock.method(StripeEvent, 'create', async ([record]) => {
    eventRecords.set(record.eventId, { ...record });
  });
  context.mock.method(StripeEvent, 'updateOne', async ({ eventId }, update) => {
    Object.assign(eventRecords.get(eventId), update.$set);
  });

  const event = webhookEvent({
    id: 'evt_charge_refunded_1',
    type: 'charge.refunded',
    data: { object: {
      id: 'ch_refunded_1',
      payment_intent: 'pi_refund_1',
      amount_refunded: 2500
    } }
  });
  const result = await processStripeWebhook(Buffer.from('{}'), 'test-signature', {
    stripeClient: fakeStripeClient(event),
    webhookSecret: 'whsec_api_tests_secret',
    runInTransaction: runInTestTransaction
  });

  assert.deepEqual(result, { received: true, processed: true });
  assert.equal(order.refundedAmount, 2500);
  assert.equal(order.refundStatus, 'partial');
  assert.equal(order.paymentStatus, 'partially_refunded');
  assert.equal(eventRecords.get('evt_charge_refunded_1').status, 'processed');
});

test('Stripe webhook rejects an invalid signature and does not change an order', async () => {
  await assert.rejects(processStripeWebhook(Buffer.from('{}'), 'test-signature', {
    stripeClient: fakeStripeClient(webhookEvent(), { invalidSignature: true }),
    webhookSecret: 'whsec_api_tests_secret'
  }), { status: 400, message: 'La firma del webhook de Stripe no es válida.' });
});

test('Stripe webhook rejects payment amounts that do not match the order', async (context) => {
  const records = new Map();
  const orderId = '507f1f77bcf86cd799439011';
  const order = { _id: orderId, stripeSessionId: 'cs_test_webhook_1', status: 'pending', currency: 'CLP', totalAmount: 25980 };
  context.mock.method(StripeEvent, 'findOne', async () => null);
  context.mock.method(StripeEvent, 'create', async ([record]) => {
    records.set(record.eventId, { ...record });
    return records.get(record.eventId);
  });
  context.mock.method(Order, 'findOne', async () => order);
  let updateCalls = 0;
  context.mock.method(Order, 'updateOne', async () => { updateCalls += 1; });

  await assert.rejects(processStripeWebhook(Buffer.from('{}'), 'test-signature', {
    stripeClient: fakeStripeClient(webhookEvent({ data: { object: {
      ...webhookEvent().data.object,
      amount_total: 1
    } } })),
    webhookSecret: 'whsec_api_tests_secret',
    runInTransaction: runInTestTransaction
  }), { status: 400 });
  assert.equal(updateCalls, 0);
});

test('Stripe webhook records failed and expired checkout states', async () => {
  for (const [type, expectedStatus] of [
    ['checkout.session.async_payment_failed', 'failed'],
    ['checkout.session.expired', 'expired']
  ]) {
    const order = { _id: '507f1f77bcf86cd799439011', stripeSessionId: 'cs_test_webhook_1', status: 'pending' };
    const storedEvents = new Map();
    const orderModel = {
      findOne: async () => order,
      updateOne: async (_query, update) => { order.status = update.$set.status; }
    };
    const eventModel = {
      findOne: async ({ eventId }) => storedEvents.get(eventId) || null,
      create: async ([record]) => {
        const stored = { ...record };
        storedEvents.set(record.eventId, stored);
        return stored;
      },
      updateOne: async ({ eventId }, update) => Object.assign(storedEvents.get(eventId), update.$set)
    };
    const event = webhookEvent({ id: `evt_${type}`, type });
    const result = await processStripeWebhook(Buffer.from('{}'), 'test-signature', {
      stripeClient: fakeStripeClient(event),
      webhookSecret: 'whsec_api_tests_secret',
      orderModel,
      eventModel,
      runInTransaction: runInTestTransaction
    });
    assert.deepEqual(result, { received: true, status: expectedStatus });
    assert.equal(order.status, expectedStatus);
  }
});

test('webhook endpoint keeps the raw body for Stripe signature verification', async () => {
  const response = await sendJson('/api/payments/webhook', { test: true }, {
    headers: { 'stripe-signature': 'invalid-signature' }
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { message: 'La firma del webhook de Stripe no es válida.' });
});

test('webhook endpoint accepts a real Stripe test signature and updates the order', async (context) => {
  const orderId = '507f1f77bcf86cd799439011';
  const order = { _id: orderId, stripeSessionId: 'cs_test_http_webhook', status: 'pending', currency: 'CLP', totalAmount: 5000 };
  const eventRecords = new Map();
  context.mock.method(StripeEvent, 'findOne', async ({ eventId }) => eventRecords.get(eventId) || null);
  context.mock.method(StripeEvent, 'create', async ([record]) => {
    const stored = { ...record };
    eventRecords.set(record.eventId, stored);
    return stored;
  });
  context.mock.method(StripeEvent, 'updateOne', async ({ eventId }, update) => {
    Object.assign(eventRecords.get(eventId), update.$set);
  });
  context.mock.method(Order, 'findOne', async () => order);
  context.mock.method(Order, 'updateOne', async (_query, update) => {
    Object.assign(order, update.$set);
  });
  context.mock.method(Product, 'findOneAndUpdate', async () => ({ stock: 1 }));
  context.mock.method(mongoose, 'startSession', async () => ({
    withTransaction: (operation) => operation({}),
    endSession: async () => {}
  }));

  order.items = [{ productId: '507f1f77bcf86cd799439012', quantity: 1 }];
  const payload = JSON.stringify(webhookEvent({
    id: 'evt_real_signature',
    data: { object: {
      ...webhookEvent().data.object,
      id: 'cs_test_http_webhook',
      amount_total: 5000
    } }
  }));
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: process.env.STRIPE_WEBHOOK_SECRET
  });
  const response = await send('/api/payments/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'stripe-signature': signature },
    body: payload
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { received: true, status: 'paid' });
  assert.equal(order.status, 'paid');
  assert.equal(order.inventoryStatus, 'committed');
});

test('concurrent paid webhooks never decrement stock below zero', async () => {
  const product = { _id: '507f1f77bcf86cd799439013', stock: 1 };
  const orders = new Map();
  const events = new Map();
  for (const [index, id] of ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'].entries()) {
    orders.set(id, {
      _id: id,
      stripeSessionId: `cs_test_concurrent_${index}`,
      status: 'pending',
      inventoryStatus: 'not_applied',
      currency: 'CLP',
      totalAmount: 100,
      items: [{ productId: product._id, quantity: 1 }]
    });
  }

  const orderModel = {
    findOne: async ({ _id, stripeSessionId }) => {
      const order = orders.get(_id.toString());
      return order?.stripeSessionId === stripeSessionId ? order : null;
    },
    updateOne: async ({ _id, status }, update) => {
      const order = orders.get(_id.toString());
      if (order?.status === status) Object.assign(order, update.$set);
      return { modifiedCount: order?.status === update.$set.status ? 1 : 0 };
    }
  };
  const productModel = {
    findOneAndUpdate: async (filter, update) => {
      if (product.stock < filter.stock.$gte) return null;
      product.stock += update.$inc.stock;
      return product;
    }
  };
  const eventModel = {
    findOne: async ({ eventId }) => events.get(eventId) || null,
    create: async ([record]) => {
      const stored = { ...record };
      events.set(record.eventId, stored);
      return [stored];
    },
    updateOne: async ({ eventId }, update) => Object.assign(events.get(eventId), update.$set)
  };

  const attempts = [...orders.values()].map((order, index) => {
    const event = webhookEvent({
      id: `evt_concurrent_${index}`,
      data: { object: {
        ...webhookEvent().data.object,
        id: order.stripeSessionId,
        metadata: { orderId: order._id },
        client_reference_id: order._id,
        amount_total: 100
      } }
    });
    return processStripeWebhook(Buffer.from('{}'), 'test-signature', {
      stripeClient: fakeStripeClient(event),
      webhookSecret: 'whsec_api_tests_secret',
      orderModel,
      productModel,
      eventModel,
      runInTransaction: runInTestTransaction
    });
  });

  await Promise.all(attempts);
  assert.equal(product.stock, 0);
  assert.deepEqual([...orders.values()].map(({ inventoryStatus }) => inventoryStatus).sort(), ['committed', 'conflict']);
});

test('insufficient stock in one line rolls back all other decrements and flags the paid order', async () => {
  const order = {
    _id: '507f1f77bcf86cd799439011',
    stripeSessionId: 'cs_test_multiline',
    status: 'pending',
    inventoryStatus: 'not_applied',
    currency: 'CLP',
    totalAmount: 300,
    items: [
      { productId: '507f1f77bcf86cd799439012', quantity: 1 },
      { productId: '507f1f77bcf86cd799439013', quantity: 1 }
    ]
  };
  const products = new Map([
    ['507f1f77bcf86cd799439012', { _id: '507f1f77bcf86cd799439012', stock: 5 }],
    ['507f1f77bcf86cd799439013', { _id: '507f1f77bcf86cd799439013', stock: 0 }]
  ]);
  const events = new Map();
  const orderModel = {
    findOne: async () => order,
    updateOne: async (_query, update) => { Object.assign(order, update.$set); }
  };
  const productModel = {
    findOneAndUpdate: async (filter, update) => {
      const product = products.get(filter._id.toString());
      if (product.stock < filter.stock.$gte) return null;
      product.stock += update.$inc.stock;
      return product;
    }
  };
  const eventModel = {
    findOne: async ({ eventId }) => events.get(eventId) || null,
    create: async ([record]) => {
      events.set(record.eventId, { ...record });
      return [events.get(record.eventId)];
    },
    updateOne: async ({ eventId }, update) => Object.assign(events.get(eventId), update.$set)
  };
  const runInTransaction = async (operation) => {
    const stocksBefore = new Map([...products].map(([id, product]) => [id, product.stock]));
    const eventRecordsBefore = new Map(events);
    const orderBefore = { ...order };
    try {
      return await operation({});
    } catch (error) {
      for (const [id, stock] of stocksBefore) products.get(id).stock = stock;
      events.clear();
      for (const [id, event] of eventRecordsBefore) events.set(id, event);
      Object.assign(order, orderBefore);
      throw error;
    }
  };
  const event = webhookEvent({ data: { object: {
    ...webhookEvent().data.object,
    id: order.stripeSessionId,
    metadata: { orderId: order._id },
    client_reference_id: order._id,
    amount_total: order.totalAmount
  } } });

  const result = await processStripeWebhook(Buffer.from('{}'), 'test-signature', {
    stripeClient: fakeStripeClient(event),
    webhookSecret: 'whsec_api_tests_secret',
    orderModel,
    productModel,
    eventModel,
    runInTransaction
  });

  assert.deepEqual(result, { received: true, status: 'paid', inventoryStatus: 'conflict' });
  assert.equal(products.get('507f1f77bcf86cd799439012').stock, 5);
  assert.equal(products.get('507f1f77bcf86cd799439013').stock, 0);
  assert.equal(order.status, 'paid');
  assert.equal(order.inventoryStatus, 'conflict');
});

test('admin queries reject invalid filters with 400', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'admin' }));
  const queries = [
    'from=2026-13-01',
    'from=2026-02-01&to=2026-01-01',
    'page=0',
    'limit=1000',
    'unexpected=1'
  ];

  for (const query of queries) {
    const response = await send(`/api/admin/dashboard/summary?${query}`, {
      headers: { Authorization: `Bearer ${adminToken()}` }
    });
    assert.equal(response.status, 400, query);
    assert.equal((await response.json()).message, 'La solicitud contiene datos inválidos.');
  }
});

test('admin period resolves a UTC date range when explicit dates are absent', () => {
  const now = new Date('2026-12-10T12:00:00.000Z');
  assert.deepEqual(resolveAdminDateRange({ period: 'day', now }), {
    from: '2026-12-10',
    to: '2026-12-10'
  });
  assert.deepEqual(resolveAdminDateRange({ period: 'week', now }), {
    from: '2026-12-07',
    to: '2026-12-10'
  });
  assert.deepEqual(resolveAdminDateRange({ period: 'month', now }), {
    from: '2026-12-01',
    to: '2026-12-10'
  });
  assert.deepEqual(resolveAdminDateRange({ period: 'year', now }), {
    from: '2026-01-01',
    to: '2026-12-10'
  });
  assert.deepEqual(resolveAdminDateRange({
    from: '2026-01-02',
    to: '2026-01-03',
    period: 'month',
    now
  }), {
    from: '2026-01-02',
    to: '2026-01-03'
  });
});

test('admin export endpoint streams the full CSV with export metadata', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'admin' }));
  const order = {
    _id: 'o1',
    createdAt: new Date('2026-01-02T00:00:00.000Z'),
    userId: { _id: 'u1' },
    status: 'paid',
    paymentStatus: 'succeeded',
    refundStatus: 'none',
    totalAmount: 100,
    currency: 'CLP',
    refundedAmount: 0,
    netAmount: 100
  };
  const query = {
    populate: () => query,
    sort: () => query,
    skip: () => query,
    limit: () => query,
    lean: async () => [order]
  };
  let findFilter;
  context.mock.method(Order, 'find', (filter) => {
    findFilter = filter;
    return query;
  });
  context.mock.method(Order, 'countDocuments', async () => 1);

  const response = await send('/api/admin/reports/export?from=2026-01-01', {
    headers: {
      Authorization: `Bearer ${adminToken()}`,
      Origin: 'https://staging.e-full-stack.example'
    }
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-export-total'), '1');
  assert.equal(response.headers.get('x-export-truncated'), 'false');
  assert.match(response.headers.get('access-control-expose-headers') || '', /X-Export-Total/i);
  assert.match(response.headers.get('access-control-expose-headers') || '', /X-Export-Truncated/i);
  assert.equal(response.headers.get('content-disposition'), 'attachment; filename="orders.csv"');
  assert.ok(findFilter.createdAt);
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 3)], [0xEF, 0xBB, 0xBF]);
  const body = new TextDecoder().decode(bytes);
  assert.match(body, /"o1","2026-01-02T00:00:00\.000Z","u1","paid"/);
  assert.match(body, /"100","CLP","0","100"/);
});

test('admin summary and orders services shape aggregates and pagination', async (context) => {
  const aggregateResults = [
    [{ grossRevenue: 1000, refundedAmount: 100, netRevenue: 900, orders: 2, averageTicket: 500 }],
    [{ pending: 1, failed: 0, expired: 0, refunded: 0 }],
    [{ _id: 'u1', orders: 2 }, { _id: 'u2', orders: 1 }],
    [{ _id: '2026-01-02', revenue: 900, orders: 2 }],
    [{ _id: 'p1', name: 'Producto', category: 'Categoría', quantity: 2, revenue: 900 }],
    [{ _id: 'Categoría', quantity: 2, revenue: 900 }]
  ];
  const pipelines = [];
  context.mock.method(Order, 'aggregate', async (pipeline) => {
    pipelines.push(pipeline);
    return aggregateResults.shift() ?? [];
  });
  context.mock.method(User, 'find', () => ({
    lean: async () => [
      { _id: 'u1', createdAt: new Date('2026-01-15T00:00:00.000Z') },
      { _id: 'u2', createdAt: new Date('2025-12-15T00:00:00.000Z') }
    ]
  }));

  const summary = await getAdminSummary({
    from: '2026-01-01',
    to: '2026-01-31',
    period: 'month'
  });

  assert.equal(pipelines.length, 6);
  assert.equal(summary.from, '2026-01-01');
  assert.equal(summary.to, '2026-01-31');
  assert.deepEqual(summary.kpis, {
    grossRevenue: 1000,
    netRevenue: 900,
    refundedAmount: 100,
    totalOrders: 2,
    averageTicket: 500,
    totalCustomers: 2,
    newCustomers: 1,
    recurringCustomers: 1
  });
  assert.deepEqual(summary.statuses, { pending: 1, failed: 0, expired: 0, refunded: 0 });
  assert.deepEqual(summary.trend, [{ _id: '2026-01-02', revenue: 900, orders: 2 }]);
  assert.deepEqual(summary.topProducts, [
    { _id: 'p1', name: 'Producto', category: 'Categoría', quantity: 2, revenue: 900 }
  ]);
  assert.deepEqual(summary.categoryPerformance, [
    { _id: 'Categoría', quantity: 2, revenue: 900 }
  ]);

  let filterReceived;
  let skipValue;
  let limitValue;
  const query = {
    populate() { return this; },
    sort() { return this; },
    skip(value) { skipValue = value; return this; },
    limit(value) { limitValue = value; return this; },
    lean: async () => [{ _id: 'o1' }]
  };
  context.mock.method(Order, 'find', (filter) => {
    filterReceived = filter;
    return query;
  });
  context.mock.method(Order, 'countDocuments', async () => 25);

  const orders = await getAdminOrders({
    from: '2026-01-01',
    to: '2026-01-31',
    status: 'paid',
    page: 2,
    limit: 10
  });

  assert.deepEqual(orders, {
    orders: [{ _id: 'o1' }],
    pagination: { page: 2, limit: 10, total: 25, pages: 3 }
  });
  assert.equal(filterReceived.status, 'paid');
  assert.ok(filterReceived.createdAt.$gte instanceof Date);
  assert.ok(filterReceived.createdAt.$lte instanceof Date);
  assert.equal(skipValue, 10);
  assert.equal(limitValue, 10);
});

test('historical sync follows session and refund pagination cursors', async () => {
  const sessionCalls = [];
  const refundCalls = [];
  const result = await syncHistoricalStripeData({
    stripeClient: {
      checkout: {
        sessions: {
          list: async (params) => {
            sessionCalls.push(params);
            return sessionCalls.length === 1
              ? { data: [{ id: 'cs_page_1', payment_status: 'unpaid' }], has_more: true }
              : { data: [{ id: 'cs_page_2', payment_status: 'unpaid' }], has_more: false };
          }
        }
      },
      refunds: {
        list: async (params) => {
          refundCalls.push(params);
          return refundCalls.length === 1
            ? { data: [{ id: 're_page_1', amount: 100 }], has_more: true }
            : { data: [{ id: 're_page_2', amount: 100 }], has_more: false };
        }
      }
    },
    orderModel: {
      findById: async () => null,
      findOne: async () => null
    },
    eventModel: {
      findOne: async () => null,
      create: async () => []
    }
  });

  assert.equal(result.sessionsReviewed, 2);
  assert.equal(result.sessionsUnmatched, 2);
  assert.equal(result.sessionsHasMore, false);
  assert.equal(result.sessionsCursor, 'cs_page_2');
  assert.equal(sessionCalls[1].starting_after, 'cs_page_1');
  assert.equal(result.refundsReviewed, 2);
  assert.equal(result.refundsHasMore, false);
  assert.equal(result.refundsCursor, 're_page_2');
  assert.equal(refundCalls[1].starting_after, 're_page_1');
  assert.equal(result.hasMore, false);
});

test('historical sync reports truncated pages when max sessions is reached', async () => {
  const result = await syncHistoricalStripeData({
    stripeClient: {
      checkout: {
        sessions: {
          list: async () => ({ data: [{ id: 'cs_capped', payment_status: 'unpaid' }], has_more: true })
        }
      },
      refunds: { list: async () => ({ data: [], has_more: false }) }
    },
    orderModel: {
      findById: async () => null,
      findOne: async () => null
    },
    eventModel: {
      findOne: async () => null,
      create: async () => []
    },
    maxSessions: 1
  });

  assert.equal(result.sessionsReviewed, 1);
  assert.equal(result.sessionsHasMore, true);
  assert.equal(result.sessionsCursor, 'cs_capped');
  assert.equal(result.refundsHasMore, false);
  assert.equal(result.hasMore, true);
});

test('historical sync reports missing Stripe config and propagates API errors', async () => {
  const originalKey = config.stripeSecretKey;
  config.stripeSecretKey = '';
  try {
    await assert.rejects(syncHistoricalStripeData(), { status: 503 });
  } finally {
    config.stripeSecretKey = originalKey;
  }

  const failure = new Error('Stripe unavailable');
  await assert.rejects(
    syncHistoricalStripeData({
      stripeClient: {
        checkout: {
          sessions: {
            list: async () => { throw failure; }
          }
        }
      },
      orderModel: {},
      eventModel: {}
    }),
    (error) => error === failure
  );
});

test('historical sync does not mark paid when currency or amount differs', async () => {
  const order = {
    _id: '507f1f77bcf86cd799439011',
    status: 'pending',
    totalAmount: 5000,
    currency: 'CLP',
    paymentStatus: 'not_started',
    inventoryStatus: 'not_applied'
  };
  const eventRecords = new Map();
  let updated;
  const result = await syncHistoricalStripeData({
    stripeClient: {
      checkout: { sessions: { list: async () => ({
        data: [{
          id: 'cs_currency',
          payment_status: 'paid',
          status: 'complete',
          amount_total: 5000,
          currency: 'usd',
          payment_intent: 'pi_currency',
          metadata: { orderId: order._id }
        }],
        has_more: false
      }) } },
      refunds: { list: async () => ({ data: [], has_more: false }) }
    },
    orderModel: {
      findById: async () => order,
      findOne: async () => null,
      updateOne: async (_filter, update) => {
        updated = update.$set;
        Object.assign(order, updated);
      }
    },
    eventModel: {
      findOne: async ({ eventId }) => eventRecords.get(eventId) || null,
      create: async ([record]) => {
        eventRecords.set(record.eventId, record);
        return [record];
      }
    }
  });

  assert.equal(result.sessionsConflicts, 1);
  assert.equal(order.status, 'pending');
  assert.equal(updated.paymentStatus, 'processing');
  assert.ok(eventRecords.has('stripe_sync_session_cs_currency'));
});

test('historical sync accumulates refunds by payment intent and updates net revenue', async () => {
  const order = {
    _id: '507f1f77bcf86cd799439011',
    status: 'paid',
    totalAmount: 10000,
    refundedAmount: 0,
    netAmount: 10000,
    currency: 'CLP',
    paymentStatus: 'succeeded',
    refundStatus: 'none'
  };
  const eventRecords = new Map();
  const result = await syncHistoricalStripeData({
    stripeClient: {
      checkout: { sessions: { list: async () => ({ data: [], has_more: false }) } },
      refunds: { list: async () => ({
        data: [
          { id: 're_1', payment_intent: 'pi_sync_refund', charge: 'ch_1', amount: 2000 },
          { id: 're_2', payment_intent: 'pi_sync_refund', charge: 'ch_2', amount: 3000 }
        ],
        has_more: false
      }) },
      charges: {
        list: async () => ({ data: [] }),
        retrieve: async (id) => ({ amount_refunded: id === 'ch_1' ? 2000 : 3000 })
      }
    },
    orderModel: {
      findById: async () => null,
      findOne: async ({ stripePaymentIntentId }) => stripePaymentIntentId === 'pi_sync_refund' ? order : null,
      updateOne: async (_filter, update) => { Object.assign(order, update.$set); }
    },
    eventModel: {
      findOne: async ({ eventId }) => eventRecords.get(eventId) || null,
      create: async ([record]) => {
        eventRecords.set(record.eventId, record);
        return [record];
      }
    }
  });

  assert.equal(result.refundsMatched, 2);
  assert.equal(order.refundedAmount, 5000);
  assert.equal(order.netAmount, 5000);
  assert.equal(order.refundStatus, 'partial');
  assert.equal(order.paymentStatus, 'partially_refunded');
  assert.ok(eventRecords.has('stripe_sync_refund_re_1'));
  assert.ok(eventRecords.has('stripe_sync_refund_re_2'));
});

test('financial webhook records ignored events when no order is found', async () => {
  const records = new Map();
  const eventModel = {
    findOne: async ({ eventId }) => records.get(eventId) || null,
    updateOne: async (filter, update, options) => {
      assert.equal(options.upsert, true);
      records.set(filter.eventId, {
        eventId: filter.eventId,
        eventType: update.$setOnInsert.eventType,
        ...update.$set
      });
    }
  };
  const orderModel = { findById: async () => null, findOne: async () => null };
  const event = webhookEvent({
    id: 'evt_unmatched_refund',
    type: 'refund.created',
    data: { object: { id: 're_unmatched', payment_intent: 'pi_unmatched', amount: 100, charge: 'ch_unmatched' } }
  });

  const result = await processStripeWebhook(Buffer.from('{}'), 'test-signature', {
    stripeClient: fakeStripeClient(event),
    webhookSecret: 'whsec_api_tests_secret',
    orderModel,
    eventModel,
    runInTransaction: runInTestTransaction
  });

  assert.deepEqual(result, { received: true, ignored: true });
  assert.equal(records.get('evt_unmatched_refund').status, 'ignored');
  assert.equal(records.get('evt_unmatched_refund').reason, 'order_not_found');
});

test('webhook treats a concurrent event insert as an existing processed event', async (context) => {
  const order = { _id: '507f1f77bcf86cd799439011', stripeSessionId: 'cs_race', status: 'pending' };
  const eventModel = {
    findOne: async () => null,
    create: async () => { throw Object.assign(new Error('duplicate'), { code: 11000 }); },
    updateOne: async () => { throw new Error('No debería actualizar un evento duplicado.'); }
  };
  context.mock.method(Order, 'findOne', async () => order);
  let orderUpdates = 0;
  context.mock.method(Order, 'updateOne', async () => { orderUpdates += 1; });
  context.mock.method(Product, 'findOneAndUpdate', async () => ({ stock: 1 }));

  const event = webhookEvent({ id: 'evt_race', data: { object: {
    ...webhookEvent().data.object,
    id: 'cs_race',
    amount_total: 25980
  } } });
  const result = await processStripeWebhook(Buffer.from('{}'), 'test-signature', {
    stripeClient: fakeStripeClient(event),
    webhookSecret: 'whsec_api_tests_secret',
    eventModel,
    runInTransaction: runInTestTransaction
  });

  assert.deepEqual(result, { received: true, duplicate: true });
  assert.equal(orderUpdates, 0);
  assert.equal(order.status, 'pending');
});
