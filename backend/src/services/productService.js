import Product from '../models/Product.js';
import { HttpError } from '../errors/HttpError.js';

const requireProduct = (product) => {
  if (!product) throw new HttpError(404, 'Producto no encontrado.');
  return product;
};

export const create = async (data) => {
  const prod = new Product(data);
  return await prod.save();
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getAll = async ({ q, category, page = 1, limit = 12 } = {}) => {
  const conditions = [];
  const query = typeof q === 'string' ? q.trim() : '';
  const categoryFilter = typeof category === 'string' ? category.trim() : '';

  if (query) {
    const pattern = new RegExp(escapeRegExp(query), 'i');
    conditions.push({ $or: [{ name: pattern }, { description: pattern }, { category: pattern }] });
  }
  if (categoryFilter) {
    conditions.push({ category: new RegExp(`^${escapeRegExp(categoryFilter)}$`, 'i') });
  }

  const filter = conditions.length === 0
    ? {}
    : conditions.length === 1
      ? conditions[0]
      : { $and: conditions };
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 50);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Product.countDocuments(filter)
  ]);

  return {
    products,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: total === 0 ? 0 : Math.ceil(total / safeLimit)
    }
  };
};

export const getById = async (id) => {
  return requireProduct(await Product.findById(id));
};

export const update = async (id, data) => {
  return requireProduct(await Product.findByIdAndUpdate(id, data, { new: true, runValidators: true }));
};

export const remove = async (id) => {
  return requireProduct(await Product.findByIdAndDelete(id));
};
