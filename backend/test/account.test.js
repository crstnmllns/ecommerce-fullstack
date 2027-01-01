import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'account-tests-secret';
process.env.AUTH_RATE_LIMIT_MAX = '1000';

const [
  { app },
  { default: User },
  { emailService },
  { hashOpaqueToken }
] = await Promise.all([
  import('../src/server.js'),
  import('../src/models/User.js'),
  import('../src/services/emailService.js'),
  import('../src/services/tokenService.js')
]);

const USER_ID = '507f1f77bcf86cd799439071';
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

const postJson = (path, body, headers = {}) => fetch(`${baseUrl}${path}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body)
});

const tokenFor = () => jwt.sign({ id: USER_ID, role: 'user', tv: 0 }, process.env.JWT_SECRET);

test('password reset returns a generic response, stores only a token hash, and invalidates old sessions', async (context) => {
  const sent = [];
  context.mock.method(emailService, 'sendPasswordReset', async ({ token, to }) => {
    sent.push({ token, to });
  });

  const user = {
    _id: USER_ID,
    email: 'ana@example.com',
    password: 'old-password',
    tokenVersion: 0,
    async save() {
      this.saved = true;
      return this;
    }
  };
  context.mock.method(User, 'findOne', async (filter) => {
    if (filter.email) return filter.email === user.email ? user : null;
    if (filter.passwordResetTokenHash) {
      const notExpired = user.passwordResetExpiresAt > filter.passwordResetExpiresAt.$gt;
      return user.passwordResetTokenHash === filter.passwordResetTokenHash && notExpired ? user : null;
    }
    return null;
  });

  const unknown = await postJson('/api/auth/password-reset/request', { email: 'missing@example.com' });
  assert.equal(unknown.status, 200);
  const unknownBody = await unknown.json();
  assert.equal(sent.length, 0);

  const requested = await postJson('/api/auth/password-reset/request', { email: ' ANA@EXAMPLE.COM ' });
  assert.equal(requested.status, 200);
  const requestedBody = await requested.json();
  assert.deepEqual(requestedBody, unknownBody);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ana@example.com');
  assert.match(sent[0].token, /^[a-f\d]{64}$/);
  assert.notEqual(user.passwordResetTokenHash, sent[0].token);
  assert.equal(user.passwordResetTokenHash, hashOpaqueToken(sent[0].token));
  assert.ok(user.passwordResetExpiresAt > new Date());

  const confirmed = await postJson('/api/auth/password-reset/confirm', {
    token: sent[0].token,
    newPassword: 'new-password-123'
  });
  assert.equal(confirmed.status, 200);
  assert.equal(user.password, 'new-password-123');
  assert.equal(user.tokenVersion, 1);
  assert.equal(user.passwordResetTokenHash, undefined);
  assert.equal(user.passwordResetExpiresAt, undefined);

  const replay = await postJson('/api/auth/password-reset/confirm', {
    token: sent[0].token,
    newPassword: 'another-password-123'
  });
  assert.equal(replay.status, 400);
});

test('expired or malformed password reset tokens are rejected', async (context) => {
  context.mock.method(User, 'findOne', async () => null);

  const expired = await postJson('/api/auth/password-reset/confirm', {
    token: 'a'.repeat(64),
    newPassword: 'new-password-123'
  });
  assert.equal(expired.status, 400);

  const malformed = await postJson('/api/auth/password-reset/confirm', {
    token: 'short',
    newPassword: 'new-password-123'
  });
  assert.equal(malformed.status, 400);
});

test('email verification request and confirmation use one-time hashed tokens', async (context) => {
  const sent = [];
  context.mock.method(emailService, 'sendVerification', async ({ token, to }) => {
    sent.push({ token, to });
  });

  const user = {
    _id: USER_ID,
    email: 'ana@example.com',
    emailVerified: false,
    tokenVersion: 0,
    async save() {
      this.saved = true;
      return this;
    }
  };
  context.mock.method(User, 'findById', async () => user);
  context.mock.method(User, 'findOne', async (filter) => {
    const notExpired = user.emailVerificationExpiresAt > filter.emailVerificationExpiresAt.$gt;
    const matches = user.emailVerificationTokenHash === filter.emailVerificationTokenHash
      && !user.emailVerified
      && notExpired;
    return matches ? user : null;
  });

  const unauthorized = await postJson('/api/auth/verify-email/request', {});
  assert.equal(unauthorized.status, 401);

  const requested = await postJson('/api/auth/verify-email/request', {}, {
    Authorization: `Bearer ${tokenFor()}`
  });
  assert.equal(requested.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ana@example.com');
  assert.match(sent[0].token, /^[a-f\d]{64}$/);
  assert.notEqual(user.emailVerificationTokenHash, sent[0].token);
  assert.equal(user.emailVerificationTokenHash, hashOpaqueToken(sent[0].token));

  const confirmed = await postJson('/api/auth/verify-email/confirm', { token: sent[0].token });
  assert.equal(confirmed.status, 200);
  assert.equal(user.emailVerified, true);
  assert.equal(user.emailVerificationTokenHash, undefined);
  assert.equal(user.emailVerificationExpiresAt, undefined);

  const replay = await postJson('/api/auth/verify-email/confirm', { token: sent[0].token });
  assert.equal(replay.status, 400);

  const alreadyVerified = await postJson('/api/auth/verify-email/request', {}, {
    Authorization: `Bearer ${tokenFor()}`
  });
  assert.equal(alreadyVerified.status, 200);
  assert.equal(sent.length, 1);
});
