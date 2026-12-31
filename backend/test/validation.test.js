import assert from 'node:assert/strict';
import { test } from 'node:test';
import Product from '../src/models/Product.js';
import { validateConfig } from '../src/config/config.ts';
import { errorHandler } from '../src/middleware/errorHandler.js';

test('Product schema enforces the same write invariants as the API validators', () => {
  const valid = new Product({
    name: '  Teclado mecánico  ',
    price: 45000
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.name, 'Teclado mecánico');
  assert.equal(valid.category, 'Sin categoría');
  assert.equal(valid.stock, 0);

  const invalidProducts = [
    { name: 'Producto', price: 1.5 },
    { name: 'Producto', price: 0 },
    { name: 'Producto', price: -10 },
    { name: 'Producto', price: 1000, stock: -1 },
    { name: 'Producto', price: 1000, stock: 1.5 },
    { name: '   ', price: 1000 },
    { name: 'x'.repeat(121), price: 1000 },
    { name: 'Producto', price: 1000, category: '   ' },
    { name: 'Producto', price: 1000, category: 'x'.repeat(101) },
    { name: 'Producto', price: 1000, description: 'x'.repeat(2001) },
    { name: 'Producto', price: 1000, imageURL: 'x'.repeat(2049) }
  ];

  for (const payload of invalidProducts) {
    const error = new Product(payload).validateSync();
    assert.ok(error, `Se esperaba un error de validación para ${JSON.stringify(payload).slice(0, 80)}`);
  }
});

test('validateConfig requires both Stripe keys when payment features are enabled', () => {
  const base = {
    MONGO_URI: 'mongodb://localhost:27017/ecommerce',
    JWT_SECRET: 'test-secret',
    PORT: '5000'
  };

  assert.doesNotThrow(() => validateConfig(base));
  assert.doesNotThrow(() => validateConfig({
    ...base,
    STRIPE_SECRET_KEY: 'sk_test_example',
    STRIPE_WEBHOOK_SECRET: 'whsec_example'
  }));
  assert.throws(
    () => validateConfig({ ...base, STRIPE_SECRET_KEY: 'sk_test_example' }),
    /STRIPE_WEBHOOK_SECRET/
  );
  assert.throws(
    () => validateConfig({ ...base, STRIPE_WEBHOOK_SECRET: 'whsec_example' }),
    /STRIPE_SECRET_KEY/
  );
});

test('validateConfig rejects malformed CORS origins', () => {
  const base = {
    MONGO_URI: 'mongodb://localhost:27017/ecommerce',
    JWT_SECRET: 'test-secret',
    PORT: '5000'
  };

  assert.doesNotThrow(() => validateConfig({
    ...base,
    CORS_ALLOWED_ORIGINS: 'http://localhost:5173, https://shop.example.com'
  }));
  assert.throws(
    () => validateConfig({ ...base, CORS_ALLOWED_ORIGINS: 'shop.example.com' }),
    /CORS_ALLOWED_ORIGINS/
  );
  assert.throws(
    () => validateConfig({ ...base, CORS_ALLOWED_ORIGINS: 'https://shop.example.com/path' }),
    /CORS_ALLOWED_ORIGINS/
  );
});

test('errorHandler does not expose arbitrary publicMessage values', () => {
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const response = {
      headersSent: false,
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
    };
    const error = Object.assign(new Error('detalle interno'), {
      status: 503,
      publicMessage: 'mensaje no soportado'
    });

    errorHandler(error, {}, response, () => {});

    assert.equal(response.statusCode, 503);
    assert.deepEqual(response.body, { message: 'Error interno del servidor.' });
  } finally {
    console.error = originalConsoleError;
  }
});
