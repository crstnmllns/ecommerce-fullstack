import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCloudinaryAdapter } from '../src/services/storage/cloudinaryAdapter.js';
import { createMemoryStorageAdapter } from '../src/services/storage/memoryAdapter.js';
import { createStorageService } from '../src/services/storage/storageService.js';
import Product from '../src/models/Product.js';

test('Cloudinary adapter uploads signed files and normalizes metadata', async () => {
  let uploadRequest;
  const adapter = createCloudinaryAdapter({
    cloudName: 'demo-cloud',
    apiKey: 'demo-key',
    apiSecret: 'demo-secret',
    folder: 'ecommerce/products',
    now: () => 1700000000,
    fetchImpl: async (url, options) => {
      uploadRequest = { url, options };
      return {
        ok: true,
        json: async () => ({
          public_id: 'ecommerce/products/demo',
          secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/demo.jpg',
          width: 800,
          height: 600,
          format: 'jpg',
          bytes: 4
        })
      };
    }
  });

  assert.equal(adapter.isConfigured, true);
  const result = await adapter.upload({
    buffer: Buffer.from('test'),
    mimeType: 'image/jpeg',
    fileName: 'demo.jpg'
  });

  assert.equal(result.provider, 'cloudinary');
  assert.equal(result.key, 'ecommerce/products/demo');
  assert.equal(result.url, 'https://res.cloudinary.com/demo-cloud/image/upload/demo.jpg');
  assert.equal(result.width, 800);
  assert.match(uploadRequest.url, /\/v1_1\/demo-cloud\/image\/upload$/);
  assert.equal(uploadRequest.options.body.get('api_key'), 'demo-key');
  assert.equal(uploadRequest.options.body.get('folder'), 'ecommerce/products');
  assert.match(uploadRequest.options.body.get('signature'), /^[a-f0-9]{40}$/);
});

test('Cloudinary adapter deletes assets by key', async () => {
  let deleteRequest;
  const adapter = createCloudinaryAdapter({
    cloudName: 'demo-cloud',
    apiKey: 'demo-key',
    apiSecret: 'demo-secret',
    fetchImpl: async (url, options) => {
      deleteRequest = { url, options };
      return { ok: true, json: async () => ({ result: 'ok' }) };
    }
  });

  const deleted = await adapter.delete({ key: 'ecommerce/products/demo' });
  assert.equal(deleted, true);
  assert.match(deleteRequest.url, /\/image\/destroy$/);
  assert.equal(deleteRequest.options.body.get('public_id'), 'ecommerce/products/demo');
  assert.match(deleteRequest.options.body.get('signature'), /^[a-f0-9]{40}$/);
});

test('storage service keeps provider-specific uploads and deletions behind one contract', async () => {
  const memory = createMemoryStorageAdapter();
  const storage = createStorageService({ provider: 'memory', adapters: { memory } });
  const uploaded = await storage.upload({
    buffer: Buffer.from('image'),
    mimeType: 'image/png',
    fileName: 'foto.png'
  });

  assert.equal(uploaded.provider, 'memory');
  assert.match(uploaded.key, /^memory\/.*foto\.png$/);
  assert.equal(await storage.delete({ provider: uploaded.provider, key: uploaded.key }), true);
  assert.equal(memory.items.size, 0);
});

test('Product schema enforces image limits and preserves image metadata', async () => {
  const tooMany = new Product({
    name: 'Producto',
    price: 1000,
    stock: 1,
    images: Array.from({ length: 6 }, (_, index) => ({
      url: `https://example.com/${index}.jpg`,
      key: `key-${index}`
    }))
  });
  assert.ok(tooMany.validateSync().errors.images);

  const product = new Product({
    name: 'Producto',
    price: 1000,
    stock: 1,
    images: [{
      provider: 'cloudinary',
      key: 'ecommerce/products/a',
      url: 'https://res.cloudinary.com/demo/image/upload/a.jpg',
      alt: 'Foto',
      order: 0
    }]
  });
  assert.equal(product.validateSync(), undefined);
});
