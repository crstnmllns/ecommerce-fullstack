import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const execFileAsync = promisify(execFile);
const backendDir = fileURLToPath(new URL('..', import.meta.url));
const scriptEnvironment = {
  ...process.env,
  MONGO_URI: '',
  JWT_SECRET: '',
  STRIPE_SECRET_KEY: '',
  STRIPE_WEBHOOK_SECRET: ''
};

const runScript = async (script, args = []) => {
  try {
    const result = await execFileAsync(
      process.execPath,
      ['--import', 'tsx', path.join(backendDir, 'scripts', script), ...args],
      { cwd: backendDir, env: scriptEnvironment }
    );
    return { code: 0, ...result };
  } catch (error) {
    return { code: error.code, stdout: error.stdout, stderr: error.stderr };
  }
};

test('grant-admin script validates arguments and MONGO_URI before connecting', async () => {
  const missingArguments = await runScript('grant-admin.js');
  assert.equal(missingArguments.code, 1);
  assert.match(missingArguments.stderr, /Uso: npm run admin:grant/);

  const missingMongo = await runScript('grant-admin.js', [
    'admin@example.com',
    '--confirm-email=admin@example.com'
  ]);
  assert.equal(missingMongo.code, 1);
  assert.match(missingMongo.stderr, /Falta MONGO_URI/);
});

test('seed script requires MONGO_URI before connecting', async () => {
  const result = await runScript('seed.js');
  assert.equal(result.code, 1);
  assert.match(result.stderr, /Falta MONGO_URI/);
});

test('migrate-images-to-s3 script requires MONGO_URI before connecting', async () => {
  const result = await runScript('migrate-images-to-s3.js');
  assert.equal(result.code, 1);
  assert.match(result.stderr, /Falta MONGO_URI/);
});
