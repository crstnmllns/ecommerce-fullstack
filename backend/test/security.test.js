import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'security-tests-secret';
process.env.AUTH_RATE_LIMIT_MAX = '1000';

const { app } = await import('../src/server.js');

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

test('security headers are present on success and error responses', async () => {
  for (const path of ['/health/ready', '/api/unknown-route']) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(
      response.headers.get('permissions-policy'),
      'camera=(), microphone=(), geolocation=()'
    );
  }
});

test('normal JSON routes reject payloads over 100 KB with a JSON 413', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@example.com', password: 'x'.repeat(110 * 1024) })
  });

  assert.equal(response.status, 413);
  assert.match(response.headers.get('content-type') || '', /application\/json/);
  const body = await response.json();
  assert.match(body.message, /tamaño permitido/);
});

test('only the image upload route accepts larger JSON payloads', async () => {
  const payload = JSON.stringify({
    fileName: 'image.png',
    mimeType: 'image/png',
    data: 'a'.repeat(200 * 1024)
  });

  const response = await fetch(`${baseUrl}/api/products/images`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload
  });

  assert.equal(response.status, 401);
  assert.match(response.headers.get('content-type') || '', /application\/json/);
});
