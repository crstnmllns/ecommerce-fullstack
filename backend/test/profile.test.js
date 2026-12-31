import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'profile-tests-only-secret';
process.env.AUTH_RATE_LIMIT_MAX = '1000';

const [{ app }, { default: User }] = await Promise.all([
  import('../src/server.js'),
  import('../src/models/User.js')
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

const request = (path, options = {}) => fetch(`${baseUrl}${path}`, options);
const jsonRequest = (path, body, options = {}) => request(path, {
  ...options,
  method: options.method || 'POST',
  headers: { 'Content-Type': 'application/json', ...options.headers },
  body: JSON.stringify(body)
});

const tokenFor = (id = '507f1f77bcf86cd799439011', tv = 0) => jwt.sign(
  { id, role: 'user', tv },
  process.env.JWT_SECRET
);

test('PATCH /api/auth/profile updates the name of the authenticated user', async (context) => {
  context.mock.method(User, 'findById', async () => ({ _id: '507f1f77bcf86cd799439011', role: 'user', tokenVersion: 0 }));
  let receivedPayload;
  context.mock.method(User, 'findByIdAndUpdate', async (_id, payload) => {
    receivedPayload = payload;
    return {
      _id: '507f1f77bcf86cd799439011',
      name: 'Nombre Nuevo',
      email: 'ada@example.com',
      role: 'user'
    };
  });

  const response = await jsonRequest('/api/auth/profile', { name: '  Nombre Nuevo  ' }, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokenFor()}` }
  });

  assert.equal(response.status, 200);
  assert.deepEqual(receivedPayload, { $set: { name: 'Nombre Nuevo' } });
  assert.equal((await response.json()).user.name, 'Nombre Nuevo');
});

test('profile update validates the name field', async (context) => {
  context.mock.method(User, 'findById', async () => ({ _id: '507f1f77bcf86cd799439011', role: 'user', tokenVersion: 0 }));

  const response = await jsonRequest('/api/auth/profile', { name: ' ' }, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokenFor()}` }
  });

  assert.equal(response.status, 400);
});

test('POST /api/auth/change-password validates the current password and invalidates old sessions', async (context) => {
  const storedUser = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Ada',
    email: 'ada@example.com',
    role: 'user',
    password: 'old-password',
    tokenVersion: 0,
    comparePwd: async (candidate) => candidate === 'old-password',
    save: async function saveUser() { return this; }
  };
  context.mock.method(User, 'findById', async () => storedUser);

  const wrong = await jsonRequest('/api/auth/change-password', {
    currentPassword: 'wrong-password',
    newPassword: 'new-password-123'
  }, {
    headers: { Authorization: `Bearer ${tokenFor()}` }
  });
  assert.equal(wrong.status, 400);

  const response = await jsonRequest('/api/auth/change-password', {
    currentPassword: 'old-password',
    newPassword: 'new-password-123'
  }, {
    headers: { Authorization: `Bearer ${tokenFor()}` }
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.message, 'Contraseña actualizada.');
  assert.equal(storedUser.password, 'new-password-123');
  assert.equal(storedUser.tokenVersion, 1);
  assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).tv, 1);

  const oldTokenResponse = await request('/api/auth/me', {
    headers: { Authorization: `Bearer ${tokenFor('507f1f77bcf86cd799439011', 0)}` }
  });
  assert.equal(oldTokenResponse.status, 401);
});
