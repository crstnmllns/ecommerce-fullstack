import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { test } from 'node:test';
import { createS3Adapter, createSignedHeaders } from '../src/services/storage/s3Adapter.js';
import { migrateProductImages } from '../src/services/storage/migrationService.js';
import { validateConfig } from '../src/config/config.ts';

test('createSignedHeaders matches AWS SigV4 reference example', () => {
  const headers = createSignedHeaders({
    method: 'GET',
    url: 'https://examplebucket.s3.amazonaws.com/test.txt',
    headers: { Range: 'bytes=0-9' },
    payload: Buffer.alloc(0),
    region: 'us-east-1',
    service: 's3',
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    now: new Date('2013-05-24T00:00:00Z')
  });

  assert.equal(
    headers.Authorization,
    'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, '
      + 'SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, '
      + 'Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41'
  );
  assert.equal(headers['x-amz-date'], '20130524T000000Z');
  assert.equal(
    headers['x-amz-content-sha256'],
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
});

test('S3 adapter uploads, verifies, and deletes objects with SigV4 requests', async () => {
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({ url, options });
    return { ok: true, status: 200 };
  };
  const adapter = createS3Adapter({
    endpoint: 'https://account.r2.cloudflarestorage.com/',
    region: 'auto',
    bucket: 'demo-bucket',
    accessKeyId: 'R2ACCESSKEY',
    secretAccessKey: 'R2SECRETKEY',
    publicUrl: 'https://cdn.example.com',
    folder: 'ecommerce/products',
    now: () => new Date('2024-01-02T03:04:05Z'),
    fetchImpl
  });

  assert.equal(adapter.isConfigured, true);
  const buffer = Buffer.from('image-bytes');
  const uploaded = await adapter.upload({
    buffer,
    mimeType: 'image/png',
    fileName: 'foto final.png'
  });

  assert.equal(uploaded.provider, 's3');
  assert.match(uploaded.key, /^ecommerce\/products\/[a-f0-9-]+-foto-final\.png$/);
  assert.equal(uploaded.url, `https://cdn.example.com/${uploaded.key}`);
  assert.equal(uploaded.format, 'png');
  assert.equal(uploaded.bytes, buffer.length);

  const put = requests[0];
  assert.equal(put.options.method, 'PUT');
  assert.equal(put.options.body, buffer);
  assert.equal(put.url, `https://account.r2.cloudflarestorage.com/demo-bucket/${uploaded.key}`);
  assert.match(put.options.headers.Authorization, /^AWS4-HMAC-SHA256 Credential=R2ACCESSKEY\/20240102\/auto\/s3\/aws4_request, /);
  assert.match(put.options.headers.Authorization, /SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date/);
  assert.equal(
    put.options.headers['x-amz-content-sha256'],
    crypto.createHash('sha256').update(buffer).digest('hex')
  );
  assert.equal(put.options.headers['Content-Type'], 'image/png');

  assert.equal(await adapter.verify({ key: uploaded.key }), true);
  const head = requests[1];
  assert.equal(head.options.method, 'HEAD');
  assert.equal(head.url, put.url);

  assert.equal(await adapter.delete({ key: uploaded.key }), true);
  const del = requests[2];
  assert.equal(del.options.method, 'DELETE');
  assert.equal(del.options.body, undefined);
});

test('S3 adapter rejects incomplete configuration and failed operations', async () => {
  const unconfigured = createS3Adapter({ endpoint: '', bucket: 'bucket' });
  assert.equal(unconfigured.isConfigured, false);
  await assert.rejects(
    () => unconfigured.upload({ buffer: Buffer.from('x'), fileName: 'x.png' }),
    (error) => error.status === 503
  );

  const adapter = createS3Adapter({
    endpoint: 'https://account.r2.cloudflarestorage.com',
    bucket: 'demo-bucket',
    accessKeyId: 'key',
    secretAccessKey: 'secret',
    fetchImpl: async () => ({ ok: false, status: 403 })
  });
  await assert.rejects(
    () => adapter.upload({ buffer: Buffer.from('x'), fileName: 'x.png' }),
    (error) => error.status === 502
  );
  await assert.rejects(
    () => adapter.delete({ key: 'missing-key' }),
    (error) => error.status === 502
  );
  assert.equal(await adapter.verify({ key: 'missing-key' }), false);
});

test('validateConfig requires complete S3 settings when S3 storage is selected', () => {
  const base = {
    MONGO_URI: 'mongodb://localhost:27017/ecommerce',
    JWT_SECRET: 'test-secret',
    PORT: '5000',
    STORAGE_PROVIDER: 's3'
  };

  assert.throws(() => validateConfig(base), /S3_ENDPOINT/);
  assert.throws(
    () => validateConfig({ ...base, S3_ENDPOINT: 'ftp://storage.example.com', S3_BUCKET: 'bucket', S3_ACCESS_KEY_ID: 'key', S3_SECRET_ACCESS_KEY: 'secret' }),
    /S3_ENDPOINT debe ser una URL/
  );
  assert.doesNotThrow(() => validateConfig({
    ...base,
    S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
    S3_BUCKET: 'bucket',
    S3_ACCESS_KEY_ID: 'key',
    S3_SECRET_ACCESS_KEY: 'secret',
    S3_PUBLIC_URL: 'https://cdn.example.com'
  }));
});

const createMigratedProductModel = (initialProducts) => {
  const products = initialProducts.map((product) => ({
    ...product,
    images: product.images.map((image) => ({ ...image }))
  }));
  const updates = [];
  return {
    products,
    updates,
    async find() {
      return products;
    },
    async updateOne(filter, update) {
      const target = products.find((product) => product._id === filter._id);
      Object.assign(target, update.$set);
      updates.push({ filter, update });
      return { acknowledged: true };
    }
  };
};

test('migrateProductImages copies pending images, verifies, preserves provider coexistence, and is resumable', async () => {
  const productModel = createMigratedProductModel([
    {
      _id: 'p1',
      imageURL: 'https://res.cloudinary.com/demo/a.jpg',
      images: [
        { provider: 'cloudinary', key: 'ecommerce/products/a', url: 'https://res.cloudinary.com/demo/a.jpg', format: 'jpg', order: 0 },
        { provider: 's3', key: 'ecommerce/products/already-s3', url: 'https://cdn.example.com/ecommerce/products/already-s3', order: 1 }
      ]
    },
    {
      _id: 'p2',
      imageURL: 'https://res.cloudinary.com/demo/b.jpg',
      images: [
        { provider: 'cloudinary', key: 'ecommerce/products/b', url: 'https://res.cloudinary.com/demo/b.jpg', format: 'jpg', order: 0 }
      ]
    }
  ]);
  let uploadCount = 0;
  let verifyCount = 0;
  let deleteCount = 0;
  let fetchCount = 0;
  const targetAdapter = {
    provider: 's3',
    async upload({ fileName }) {
      uploadCount += 1;
      return {
        provider: 's3',
        key: `ecommerce/products/s3-${uploadCount}-${fileName}`,
        url: `https://cdn.example.com/ecommerce/products/s3-${uploadCount}-${fileName}`,
        bytes: 16,
        format: 'jpg'
      };
    },
    async verify() {
      verifyCount += 1;
      return true;
    },
    async delete() {
      deleteCount += 1;
      return true;
    }
  };
  const fetchImpl = async () => {
    fetchCount += 1;
    return {
      ok: true,
      headers: { get: () => 'image/jpeg' },
      arrayBuffer: async () => Buffer.from('source-image-data')
    };
  };
  const logger = { warn() {} };

  const first = await migrateProductImages({ productModel, targetAdapter, fetchImpl, logger });
  assert.equal(first.imagesScanned, 3);
  assert.equal(first.imagesMigrated, 2);
  assert.equal(first.imagesSkipped, 1);
  assert.equal(first.imagesFailed, 0);
  assert.equal(first.productsUpdated, 2);
  assert.equal(uploadCount, 2);
  assert.equal(verifyCount, 2);
  assert.equal(fetchCount, 2);
  assert.equal(deleteCount, 0);
  assert.equal(productModel.products[0].images[0].provider, 's3');
  assert.equal(productModel.products[0].images[1].key, 'ecommerce/products/already-s3');
  assert.equal(productModel.products[0].imageURL, productModel.products[0].images[0].url);
  assert.equal(productModel.products[1].images[0].provider, 's3');

  const second = await migrateProductImages({ productModel, targetAdapter, fetchImpl, logger });
  assert.equal(second.imagesMigrated, 0);
  assert.equal(second.imagesSkipped, 3);
  assert.equal(second.productsUpdated, 0);
  assert.equal(uploadCount, 2);
  assert.equal(fetchCount, 2);
  assert.equal(deleteCount, 0);
});

test('migrateProductImages keeps the source reference when download or verification fails', async () => {
  const originalImage = {
    provider: 'cloudinary',
    key: 'ecommerce/products/original',
    url: 'https://res.cloudinary.com/demo/original.jpg',
    format: 'jpg',
    order: 0
  };
  const productModel = createMigratedProductModel([
    { _id: 'p1', imageURL: originalImage.url, images: [{ ...originalImage }] }
  ]);
  const errors = [];
  const targetAdapter = {
    provider: 's3',
    async upload() {
      return {
        provider: 's3',
        key: 'ecommerce/products/copy',
        url: 'https://cdn.example.com/ecommerce/products/copy',
        bytes: 10
      };
    },
    async verify() {
      return false;
    },
    async delete() {
      errors.push('delete-called');
      return true;
    }
  };

  const result = await migrateProductImages({
    productModel,
    targetAdapter,
    fetchImpl: async () => ({
      ok: true,
      headers: { get: () => 'image/jpeg' },
      arrayBuffer: async () => Buffer.from('source')
    }),
    logger: { warn() {} }
  });

  assert.equal(result.imagesFailed, 1);
  assert.equal(result.imagesMigrated, 0);
  assert.equal(productModel.updates.length, 0);
  assert.deepEqual(productModel.products[0].images[0], originalImage);
  assert.equal(productModel.products[0].imageURL, originalImage.url);
  assert.deepEqual(errors, []);
});
