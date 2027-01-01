import assert from 'node:assert/strict';
import { test } from 'node:test';
import Product from '../src/models/Product.js';
import { getAll } from '../src/services/productService.js';

test('Product declares compound and weighted text indexes for catalog queries', () => {
  const indexes = Product.schema.indexes();
  const keys = indexes.map(([fields]) => fields);

  assert.ok(keys.some((fields) => fields.category === 1 && fields.createdAt === -1));
  assert.ok(keys.some((fields) => fields.isActive === 1 && fields.createdAt === -1));
  assert.ok(keys.some((fields) => fields.isActive === 1 && fields.category === 1 && fields.createdAt === -1));
  assert.ok(keys.some((fields) => fields.source === 1 && fields.createdAt === -1));
  assert.ok(keys.some((fields) => fields.source === 1 && fields.isActive === 1 && fields.category === 1 && fields.createdAt === -1));

  const textIndex = indexes.find(([fields]) => fields.name === 'text');
  assert.ok(textIndex);
  assert.equal(textIndex[0].description, 'text');
  assert.equal(textIndex[0].category, 'text');
  assert.equal(textIndex[1].weights.name, 5);
});

test('getAll uses a prefix regex for single terms and preserves category filters and pagination', async (context) => {
  let receivedFilter;
  let skipValue;
  let limitValue;
  const query = {
    sort() { return this; },
    skip(value) { skipValue = value; return this; },
    limit(value) { limitValue = value; return this; },
    lean: async () => [{ _id: 'p1', name: 'Zapatilla urbana' }]
  };
  const mockContext = context.mock;
  mockContext.method(Product, 'find', (filter) => {
    receivedFilter = filter;
    return query;
  });
  mockContext.method(Product, 'countDocuments', async () => 21);

  const result = await getAll({ q: 'zapa', category: 'Zapatillas', page: 2, limit: 10 });
  assert.equal(result.products.length, 1);
  assert.deepEqual(result.pagination, { page: 2, limit: 10, total: 21, pages: 3 });
  assert.equal(skipValue, 10);
  assert.equal(limitValue, 10);
  assert.ok(Array.isArray(receivedFilter.$and));
  const searchCondition = receivedFilter.$and[0].$or;
  assert.ok(searchCondition[0].name.test('ZAPATILLA'));
  assert.equal(searchCondition[0].name.test('ZAPATILLA urbana'), true);
  assert.equal(searchCondition[0].name.test('ZAPATILLA urbana extra'), true);
  assert.ok(receivedFilter.$and[1].category.test('zapatillas'));
  assert.equal(receivedFilter.$and[1].category.test('zapatillas urbanas'), false);
});

test('getAll uses the text index for multi-word searches and combines category filtering', async (context) => {
  let receivedFilter;
  const query = {
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    lean: async () => []
  };
  const mockContext = context.mock;
  mockContext.method(Product, 'find', (filter) => {
    receivedFilter = filter;
    return query;
  });
  mockContext.method(Product, 'countDocuments', async () => 0);

  await getAll({ q: 'zapatilla urbana', category: 'Zapatillas' });
  assert.deepEqual(receivedFilter.$text, { $search: 'zapatilla urbana' });
  assert.ok(receivedFilter.category.test('zapatillas'));
});

test('schema indexes accept the search escape helper without breaking regex metacharacters', async (context) => {
  let receivedFilter;
  const query = {
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    lean: async () => []
  };
  context.mock.method(Product, 'find', (filter) => {
    receivedFilter = filter;
    return query;
  });
  context.mock.method(Product, 'countDocuments', async () => 0);

  await getAll({ q: 'teclado(mecánico)+' });
  const pattern = receivedFilter.$or[0].name;
  assert.equal(pattern.test('Teclado(mecánico)+ RGB'), true);
  assert.equal(pattern.test('Tecladomecanico RGB'), false);
});
