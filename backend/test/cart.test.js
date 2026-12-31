import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'cart-tests-secret';
process.env.AUTH_RATE_LIMIT_MAX = '1000';

const [
  { getCartService, updateCartService, clearCartService },
  { app },
  { default: User },
  { default: Product },
  { default: Cart }
] = await Promise.all([
  import('../src/services/cartService.js'),
  import('../src/server.js'),
  import('../src/models/User.js'),
  import('../src/models/Product.js'),
  import('../src/models/Cart.js')
]);

const PRODUCT_A = '507f1f77bcf86cd799439021';
const PRODUCT_B = '507f1f77bcf86cd799439022';
const USER_A = '507f1f77bcf86cd799439011';
const USER_B = '507f1f77bcf86cd799439012';

const makeProduct = (id, overrides = {}) => ({
  _id: id,
  name: `Producto ${id.slice(-2)}`,
  price: 1000,
  stock: 5,
  category: 'Accesorios',
  imageURL: 'https://images.example/product.jpg',
  images: [],
  isActive: true,
  ...overrides
});

const productModelReturning = (products) => ({
  find: () => ({
    select() {
      return this;
    },
    lean: async () => products
  })
});

const readCart = async (cart, products) => getCartService(USER_A, {
  cartModel: { findOne: () => ({ lean: async () => cart }) },
  productModel: productModelReturning(products)
});

test('getCartService hydrates products, clamps quantities, and omits unavailable items', async () => {
  const cart = {
    items: [
      { productId: PRODUCT_A, qty: 9 },
      { productId: PRODUCT_B, qty: 2 },
      { productId: '507f1f77bcf86cd799439023', qty: 1 }
    ]
  };
  const products = [
    makeProduct(PRODUCT_A, { stock: 3 }),
    makeProduct(PRODUCT_B, { isActive: false })
  ];

  const result = await readCart(cart, products);

  assert.equal(result.items.length, 1);
  assert.deepEqual(result.items[0], {
    _id: PRODUCT_A,
    productId: PRODUCT_A,
    name: 'Producto 21',
    price: 1000,
    stock: 3,
    category: 'Accesorios',
    imageURL: 'https://images.example/product.jpg',
    images: [],
    qty: 3
  });
  assert.equal(result.itemCount, 3);
  assert.equal(result.total, 3000);
});

test('updateCartService replaces or merges quantities without exceeding stock or the 100 limit', async () => {
  let savedUpdate;
  const models = {
    cartModel: {
      findOne: () => ({ lean: async () => ({ items: [{ productId: PRODUCT_A, qty: 4 }] }) }),
      findOneAndUpdate: async (_filter, update) => {
        savedUpdate = update;
        return {};
      }
    },
    productModel: productModelReturning([
      makeProduct(PRODUCT_A, { stock: 5 }),
      makeProduct(PRODUCT_B, { stock: 150 })
    ])
  };

  const merged = await updateCartService(USER_A, {
    merge: true,
    items: [
      { productId: PRODUCT_A, qty: 4 },
      { productId: PRODUCT_B, qty: 100 },
      { productId: PRODUCT_B, qty: 100 }
    ]
  }, models);

  assert.deepEqual(
    savedUpdate.$set.items.map((item) => [String(item.productId), item.qty]),
    [[PRODUCT_A, 5], [PRODUCT_B, 100]]
  );
  assert.equal(savedUpdate.$set.expiresAt instanceof Date, true);
  assert.deepEqual(
    merged.items.map((item) => [item._id, item.qty]),
    [[PRODUCT_A, 5], [PRODUCT_B, 100]]
  );

  const replaced = await updateCartService(USER_A, {
    items: [{ productId: PRODUCT_B, qty: 2 }]
  }, models);
  assert.deepEqual(
    savedUpdate.$set.items.map((item) => [String(item.productId), item.qty]),
    [[PRODUCT_B, 2]]
  );
  assert.equal(replaced.items.length, 1);
});

test('cart update limits distinct products to 100 and clear removes only the current user cart', async () => {
  const products = Array.from({ length: 102 }, (_, index) => makeProduct(
    index.toString(16).padStart(24, '0'),
    { stock: 1 }
  ));
  let savedUpdate;
  const cartModel = {
    findOne: () => ({ lean: async () => null }),
    findOneAndUpdate: async (_filter, update) => {
      savedUpdate = update;
      return {};
    },
    deleteOne: async () => {}
  };

  const result = await updateCartService(USER_A, {
    items: products.map((product) => ({ productId: product._id, qty: 1 }))
  }, { cartModel, productModel: productModelReturning(products) });

  assert.equal(result.items.length, 100);
  assert.equal(savedUpdate.$set.items.length, 100);

  let deletedFilter;
  await clearCartService(USER_A, {
    cartModel: { deleteOne: async (filter) => { deletedFilter = filter; } }
  });
  assert.deepEqual(deletedFilter, { userId: USER_A });
});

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

const tokenFor = (userId) => jwt.sign({ id: userId, role: 'user', tv: 0 }, process.env.JWT_SECRET);

const cartRequest = (path, options = {}) => fetch(`${baseUrl}${path}`, {
  ...options,
  headers: {
    Authorization: `Bearer ${tokenFor(options.userId || USER_A)}`,
    'Content-Type': 'application/json',
    ...options.headers
  }
});

test('cart endpoints require JWT, isolate users, and validate payloads', async (context) => {
  context.mock.method(User, 'findById', async () => ({ role: 'user', tokenVersion: 0 }));
  context.mock.method(Product, 'find', () => ({
    select() {
      return this;
    },
    lean: async () => [makeProduct(PRODUCT_A, { stock: 5 })]
  }));

  const unauthenticated = await fetch(`${baseUrl}/api/cart`);
  assert.equal(unauthenticated.status, 401);

  let writtenFilter;
  context.mock.method(Cart, 'findOneAndUpdate', async (filter, update) => {
    writtenFilter = { ...filter };
    assert.equal(update.$set.items.length, 1);
    return {};
  });
  const updated = await cartRequest('/api/cart', {
    method: 'PUT',
    body: JSON.stringify({ items: [{ productId: PRODUCT_A, qty: 2 }] })
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).itemCount, 2);
  assert.deepEqual(writtenFilter, { userId: USER_A });

  let readFilter;
  context.mock.method(Cart, 'findOne', (filter) => {
    readFilter = { ...filter };
    return { lean: async () => null };
  });
  const isolated = await cartRequest('/api/cart', { userId: USER_B });
  assert.equal(isolated.status, 200);
  assert.deepEqual(await isolated.json(), { items: [], itemCount: 0, total: 0 });
  assert.equal(readFilter.userId, USER_B);

  const invalid = await cartRequest('/api/cart', {
    method: 'PUT',
    body: JSON.stringify({ items: [{ productId: 'not-an-id', qty: 200 }] })
  });
  assert.equal(invalid.status, 400);
});
