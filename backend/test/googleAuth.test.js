import test from 'node:test';
import assert from 'node:assert/strict';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
const { verifyGoogleIdToken, googleLoginService } = await import('../src/services/googleAuthService.js');

const googleProfile = {
  aud: 'client-id.apps.googleusercontent.com',
  iss: 'https://accounts.google.com',
  sub: 'google-123',
  email: 'Ana@Example.com',
  email_verified: 'true',
  name: 'Ana Google'
};

class FakeUser {
  constructor(data) {
    Object.assign(this, data);
    this._id = data._id || 'new-user-id';
  }

  async save() {
    this.saved = true;
    return this;
  }
}

test('verifyGoogleIdToken validates audience, issuer, email verification, and missing config', async () => {
  await assert.rejects(
    () => verifyGoogleIdToken('token', { clientId: undefined }),
    (error) => error.status === 503
  );

  await assert.rejects(
    () => verifyGoogleIdToken('token', {
      clientId: 'client-id.apps.googleusercontent.com',
      fetchImpl: async () => ({ ok: false, json: async () => ({}) })
    }),
    (error) => error.status === 401
  );

  const verifyWith = (payload, ok = true) => verifyGoogleIdToken('token', {
    clientId: 'client-id.apps.googleusercontent.com',
    fetchImpl: async () => ({ ok, json: async () => payload })
  });

  await assert.rejects(() => verifyWith({ ...googleProfile, aud: 'other-client' }), (error) => error.status === 401);
  await assert.rejects(() => verifyWith({ ...googleProfile, iss: 'evil.example' }), (error) => error.status === 401);
  await assert.rejects(() => verifyWith({ ...googleProfile, email_verified: 'false' }), (error) => error.status === 401);

  const profile = await verifyWith(googleProfile);
  assert.deepEqual(profile, {
    sub: 'google-123',
    email: 'ana@example.com',
    name: 'Ana Google',
    emailVerified: true
  });
});

test('googleLoginService creates a passwordless Google user and token', async () => {
  const lookups = [];
  FakeUser.findOne = async (query) => {
    lookups.push(query);
    return null;
  };

  const result = await googleLoginService('credential', {
    googleClientId: 'client-id.apps.googleusercontent.com',
    verifyToken: async () => ({
      sub: 'google-123',
      email: 'ana@example.com',
      emailVerified: true,
      name: 'Ana Google'
    }),
    userModel: FakeUser
  });

  assert.deepEqual(lookups, [{ googleId: 'google-123' }, { email: 'ana@example.com' }]);
  assert.equal(result.user.email, 'ana@example.com');
  assert.equal(result.user.role, 'user');
  assert.equal(result.user.password, undefined);
  assert.ok(result.token);
});

test('googleLoginService links an existing local account and rejects a conflicting Google account', async () => {
  const existing = new FakeUser({
    _id: 'existing-id',
    email: 'ana@example.com',
    name: 'Ana Local',
    role: 'user',
    tokenVersion: 2
  });
  FakeUser.findOne = async (query) => (query.email ? existing : null);

  const linked = await googleLoginService('credential', {
    googleClientId: 'client-id.apps.googleusercontent.com',
    verifyToken: async () => ({
      sub: 'google-123',
      email: 'ana@example.com',
      emailVerified: true,
      name: 'Ana Google'
    }),
    userModel: FakeUser
  });

  assert.equal(linked.user.id, 'existing-id');
  assert.equal(existing.googleId, 'google-123');
  assert.equal(existing.name, 'Ana Local');
  assert.equal(existing.saved, true);

  const conflicting = new FakeUser({
    _id: 'existing-id',
    email: 'ana@example.com',
    name: 'Ana Local',
    googleId: 'google-other',
    role: 'user'
  });
  FakeUser.findOne = async (query) => (query.email ? conflicting : null);

  await assert.rejects(
    () => googleLoginService('credential', {
      googleClientId: 'client-id.apps.googleusercontent.com',
      verifyToken: async () => ({
        sub: 'google-123',
        email: 'ana@example.com',
        emailVerified: true,
        name: 'Ana Google'
      }),
      userModel: FakeUser
    }),
    (error) => error.status === 409
  );
});
