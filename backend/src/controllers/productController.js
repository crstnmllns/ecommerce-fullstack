import * as productService from '../services/productService.js';
import { getStorageService } from '../services/storage/storageService.js';
import { HttpError } from '../errors/HttpError.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const createProduct = async (req, res, next) => {
  try {
    const newProduct = await productService.create(req.body);
    res.status(201).json(newProduct);
  } catch (err) {
    next(err);
  }
};

export const getAllProducts = async (req, res, next) => {
  try {
    const list = await productService.getAll(req.validatedQuery);
    res.json(list);
  } catch (err) {
    next(err);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const product = await productService.getById(req.params.id);
    res.json(product);
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const updated = await productService.update(req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    await productService.remove(req.params.id);
    res.json({ message: 'Producto eliminado' });
  } catch (err) {
    next(err);
  }
};

export const uploadProductImage = async (req, res, next) => {
  try {
    const { fileName, mimeType, data, alt } = req.body;
    const rawBase64 = data.includes(',') ? data.split(',').at(-1) : data;
    const buffer = Buffer.from(rawBase64, 'base64');
    if (!buffer.length) {
      throw new HttpError(400, 'El archivo de imagen está vacío.');
    }
    if (buffer.length > MAX_IMAGE_BYTES) {
      throw new HttpError(413, 'La imagen supera el tamaño máximo permitido de 5 MB.');
    }

    const storage = getStorageService();
    if (!storage.isConfigured) {
      throw new HttpError(503, 'El almacenamiento de imágenes no está configurado en este servidor.', { expose: true });
    }

    const metadata = await storage.upload({ buffer, mimeType, fileName });
    res.status(201).json({
      image: {
        ...metadata,
        alt: alt || fileName.replace(/\.[^.]+$/, '')
      }
    });
  } catch (err) {
    next(err);
  }
};

export const deleteProductImage = async (req, res, next) => {
  try {
    const storage = getStorageService();
    if (!storage.isConfigured) {
      throw new HttpError(503, 'El almacenamiento de imágenes no está configurado en este servidor.', { expose: true });
    }
    await storage.delete(req.body);
    res.json({ message: 'Imagen eliminada.' });
  } catch (err) {
    next(err);
  }
};
