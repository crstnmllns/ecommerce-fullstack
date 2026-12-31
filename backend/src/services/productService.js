import Product from '../models/Product.js';
import { HttpError } from '../errors/HttpError.js';
import { getStorageService } from './storage/storageService.js';

const requireProduct = (product) => {
  if (!product) throw new HttpError(404, 'Producto no encontrado.');
  return product;
};

const normalizeProductPayload = (data) => {
  if (!Array.isArray(data.images)) return data;
  const images = [...data.images].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return {
    ...data,
    images,
    imageURL: data.imageURL || images[0]?.url || ''
  };
};

const cleanupImages = async (images = []) => {
  for (const image of images) {
    if (!image?.key) continue;
    try {
      await getStorageService().delete({ provider: image.provider, key: image.key });
    } catch {
      // La eliminación del producto no debe fallar por un asset ya inexistente.
    }
  }
};

export const create = async (data) => {
  const prod = new Product(normalizeProductPayload(data));
  return await prod.save();
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getAll = async ({ q, category, page = 1, limit = 12 } = {}) => {
  const conditions = [];
  const query = typeof q === 'string' ? q.trim() : '';
  const categoryFilter = typeof category === 'string' ? category.trim() : '';
  const isTextQuery = query.length > 0 && /\s/.test(query);

  if (isTextQuery) {
    conditions.push({ $text: { $search: query } });
  } else if (query) {
    const prefixPattern = new RegExp(`^${escapeRegExp(query)}`, 'i');
    const containsPattern = new RegExp(escapeRegExp(query), 'i');
    conditions.push({
      $or: [
        { name: prefixPattern },
        { category: prefixPattern },
        { description: containsPattern }
      ]
    });
  }
  if (categoryFilter) {
    conditions.push({ category: new RegExp(`^${escapeRegExp(categoryFilter)}$`, 'i') });
  }

  const filter = conditions.length === 0
    ? {}
    : isTextQuery && conditions.length === 2
      ? { $text: conditions[0].$text, category: conditions[1].category }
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
  const existing = requireProduct(await Product.findById(id));
  const updated = requireProduct(await Product.findByIdAndUpdate(
    id,
    normalizeProductPayload(data),
    { new: true, runValidators: true }
  ));

  if (Array.isArray(existing.images)) {
    const retainedKeys = new Set((updated.images || []).map((image) => image.key));
    const removed = existing.images.filter((image) => image.key && !retainedKeys.has(image.key));
    if (removed.length > 0) await cleanupImages(removed);
  }

  return updated;
};

export const remove = async (id) => {
  const removed = requireProduct(await Product.findByIdAndDelete(id));
  if (Array.isArray(removed.images)) await cleanupImages(removed.images);
  return removed;
};
