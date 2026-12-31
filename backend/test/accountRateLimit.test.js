import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'account-limit-secret';
process.env.AUTH_RATE_LIMIT_MAX = '2';
process.env.RATE_LIMIT_WINDOW_MS = '60000';

const [
  { app },
  { default: User }
] = await Promise.all([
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
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test('password reset requests are rate limited', async (context) => {
  context.mock.method(User, 'findOne', async () => null);
  const request = (index) => fetch(`${baseUrl}/api/auth/password-reset/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.10' },
    body: JSON.stringify({ email: `user${index}@example.com` })
  });

  assert.equal((await request(1)).status, 200);
  assert.equal((await request(2)).status, 200);
  assert.equal((await request(3)).status, 429);
});
