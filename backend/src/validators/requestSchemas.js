import { z } from 'zod';
import { MAX_CHECKOUT_ITEMS, MAX_CHECKOUT_QUANTITY } from '../config/checkoutLimits.js';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
const passwordSchema = z.string().min(1).max(72);
const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'El ID debe ser un ObjectId válido.');

export const signupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: passwordSchema
});

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema
});

const productFields = {
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  category: z.string().trim().min(1).max(100),
  price: z.number().int().positive(),
  imageURL: z.string().trim().max(2048),
  stock: z.number().int().nonnegative()
};

export const createProductSchema = z.strictObject({
  name: productFields.name,
  description: productFields.description.optional(),
  category: productFields.category.optional(),
  price: productFields.price,
  imageURL: productFields.imageURL.optional(),
  stock: productFields.stock.optional()
});

export const updateProductSchema = z.strictObject({
  name: productFields.name.optional(),
  description: productFields.description.optional(),
  category: productFields.category.optional(),
  price: productFields.price.optional(),
  imageURL: productFields.imageURL.optional(),
  stock: productFields.stock.optional()
}).refine((payload) => Object.keys(payload).length > 0, {
  message: 'Debe incluir al menos un campo permitido para actualizar.'
});

export const productIdSchema = z.strictObject({
  id: objectIdSchema
});

export const orderIdSchema = z.strictObject({
  orderId: objectIdSchema
});

export const checkoutSchema = z.strictObject({
  items: z.array(z.strictObject({
    productId: objectIdSchema,
    quantity: z.number().int().min(1).max(MAX_CHECKOUT_QUANTITY)
  })).min(1).max(MAX_CHECKOUT_ITEMS)
});
