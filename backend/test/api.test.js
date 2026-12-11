import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'api-tests-only-secret';

const [{ app }, { default: User }, { default: Product }] = await Promise.all([
  import('../src/server.js'),
  import('../src/models/User.js'),
  import('../src/models/Product.js')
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

const userToken = () => jwt.sign(
  { id: '507f1f77bcf86cd799439011', role: 'user' },
  process.env.JWT_SECRET
);

const adminToken = () => jwt.sign(
  { id: '507f1f77bcf86cd799439012', role: 'admin' },
  process.env.JWT_SECRET
);

test('signup creates a user and returns 201', async (context) => {
  context.mock.method(User.prototype, 'save', async function saveUser() {
    assert.equal(this.role, 'user');
    this._id = '507f1f77bcf86cd799439011';
    return this;
  });

  const response = await sendJson('/api/auth/signup', {
    name: 'Test User',
    email: 'test@example.com',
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
  context.mock.method(User, 'findOne', async () => user);

  const response = await sendJson('/api/auth/login', {
    email: user.email,
    password: 'test-password'
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).id, user._id);
  assert.deepEqual(body.user, {
    id: user._id,
    name: user.name,
    email: user.email
  });
});

test('protected product writes return 401 without a token', async () => {
  const responses = await Promise.all([
    sendJson('/api/products', { name: 'Test product', price: 100 }),
    send('/api/products/507f1f77bcf86cd799439011', { method: 'PUT' }),
    send('/api/products/507f1f77bcf86cd799439011', { method: 'DELETE' })
  ]);

  assert.deepEqual(responses.map(({ status }) => status), [401, 401, 401]);
});

test('authenticated non-admin users receive 403 for product writes', async () => {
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
    assert.deepEqual(await response.json(), { msg: 'Acceso denegado' });
  }
});

test('authenticated requests can exercise product CRUD without a database', async (context) => {
  const productId = '507f1f77bcf86cd799439011';
  const product = { _id: productId, name: 'Test product', price: 100, stock: 3 };

  context.mock.method(Product.prototype, 'save', async function saveProduct() {
    this._id = productId;
    return this;
  });
  context.mock.method(Product, 'find', async () => [product]);
  context.mock.method(Product, 'findById', async () => product);
  context.mock.method(Product, 'findByIdAndUpdate', async () => ({ ...product, price: 120 }));
  context.mock.method(Product, 'findByIdAndDelete', async () => product);

  const headers = { Authorization: `Bearer ${adminToken()}` };
  const created = await sendJson('/api/products', product, { headers });
  assert.equal(created.status, 201);
  assert.equal((await created.json()).name, product.name);

  const list = await send('/api/products');
  assert.equal(list.status, 200);
  assert.equal((await list.json()).length, 1);

  const detail = await send(`/api/products/${productId}`);
  assert.equal(detail.status, 200);
  assert.equal((await detail.json())._id, productId);

  const updated = await sendJson(`/api/products/${productId}`, { price: 120 }, {
    method: 'PUT',
    headers
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).price, 120);

  const deleted = await send(`/api/products/${productId}`, {
    method: 'DELETE',
    headers
  });
  assert.equal(deleted.status, 200);
  assert.deepEqual(await deleted.json(), { message: 'Producto eliminado' });
});
