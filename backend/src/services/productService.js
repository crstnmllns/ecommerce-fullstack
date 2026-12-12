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

export const getAll = async () => {
  return await Product.find();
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
