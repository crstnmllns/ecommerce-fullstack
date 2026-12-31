import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { CART_TTL_MS, MAX_CART_ITEMS, MAX_CART_QUANTITY } from '../config/cartLimits.js';

const productLimit = (product) => Math.min(
  MAX_CART_QUANTITY,
  Math.max(0, Math.floor(Number(product?.stock) || 0))
);

const serializeProduct = (product, qty) => {
  const images = Array.isArray(product.images) ? product.images : [];
  const primaryImage = images[0]?.url || product.imageURL || '';
  return {
    _id: String(product._id),
    productId: String(product._id),
    name: product.name,
    price: product.price,
    stock: product.stock,
    category: product.category,
    imageURL: primaryImage,
    images,
    qty
  };
};

const serializeCart = (items, productMap) => {
  const responseItems = [];
  for (const item of items) {
    const product = productMap.get(String(item.productId));
    if (!product || product.isActive === false) continue;
    const limit = productLimit(product);
    if (limit < 1) continue;
    const qty = Math.min(Math.max(1, Math.floor(Number(item.qty) || 1)), limit);
    responseItems.push(serializeProduct(product, qty));
    if (responseItems.length >= MAX_CART_ITEMS) break;
  }

  return {
    items: responseItems,
    itemCount: responseItems.reduce((sum, item) => sum + item.qty, 0),
    total: responseItems.reduce((sum, item) => sum + item.price * item.qty, 0)
  };
};

const findProducts = async (productModel, ids) => {
  if (ids.length === 0) return new Map();
  const products = await productModel.find({
    _id: { $in: ids },
    isActive: true
  }).select('name price stock category imageURL images isActive').lean();
  return new Map(products.map((product) => [String(product._id), product]));
};

export const getCartService = async (
  userId,
  { cartModel = Cart, productModel = Product, now = new Date() } = {}
) => {
  const cart = await cartModel.findOne({ userId, expiresAt: { $gt: now } }).lean();
  if (!cart?.items?.length) return { items: [], itemCount: 0, total: 0 };

  const productMap = await findProducts(productModel, cart.items.map((item) => item.productId));
  return serializeCart(cart.items, productMap);
};

export const updateCartService = async (
  userId,
  { items = [], merge = false },
  { cartModel = Cart, productModel = Product, now = new Date() } = {}
) => {
  const quantities = new Map();
  if (merge) {
    const current = await cartModel.findOne({ userId, expiresAt: { $gt: now } }).lean();
    for (const item of current?.items || []) {
      const key = String(item.productId);
      if (!quantities.has(key)) quantities.set(key, 0);
      quantities.set(key, Math.min(MAX_CART_QUANTITY, quantities.get(key) + (Number(item.qty) || 0)));
    }
  }

  for (const item of items) {
    const key = String(item.productId);
    const previous = quantities.get(key) || 0;
    quantities.set(key, Math.min(MAX_CART_QUANTITY, previous + (Number(item.qty) || 0)));
  }

  const productMap = await findProducts(productModel, [...quantities.keys()]);
  const normalizedItems = [];
  for (const [productId, qty] of quantities) {
    const product = productMap.get(productId);
    if (!product || product.isActive === false) continue;
    const limit = productLimit(product);
    if (limit < 1) continue;
    normalizedItems.push({
      productId: product._id,
      qty: Math.min(Math.max(1, Math.floor(qty)), limit)
    });
    if (normalizedItems.length >= MAX_CART_ITEMS) break;
  }

  await cartModel.findOneAndUpdate(
    { userId },
    {
      $set: {
        items: normalizedItems,
        expiresAt: new Date(now.getTime() + CART_TTL_MS)
      }
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  return serializeCart(normalizedItems, productMap);
};

export const clearCartService = async (userId, { cartModel = Cart } = {}) => {
  await cartModel.deleteOne({ userId });
};
