import { z } from 'zod';
import { MAX_CHECKOUT_ITEMS, MAX_CHECKOUT_QUANTITY } from '../config/checkoutLimits.js';
import { MAX_CART_ITEMS, MAX_CART_QUANTITY } from '../config/cartLimits.js';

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

export const googleAuthSchema = z.strictObject({
  credential: z.string().trim().min(1).max(4096)
});

export const profileUpdateSchema = z.strictObject({
  name: z.string().trim().min(1).max(100)
});

const opaqueTokenSchema = z.string().trim().regex(/^[a-f\d]{64}$/i, 'El token no es válido.');

export const emailVerificationConfirmSchema = z.strictObject({
  token: opaqueTokenSchema
});

export const passwordResetRequestSchema = z.strictObject({
  email: emailSchema
});

export const passwordResetConfirmSchema = z.strictObject({
  token: opaqueTokenSchema,
  newPassword: z.string().min(8).max(72)
});

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72)
}).refine(({ currentPassword, newPassword }) => currentPassword !== newPassword, {
  message: 'La nueva contraseña debe ser diferente a la actual.',
  path: ['newPassword']
});

const productImageSchema = z.strictObject({
  provider: z.enum(['cloudinary', 's3', 'memory']).optional(),
  key: z.string().trim().min(1).max(512).optional(),
  url: z.url().max(2048),
  alt: z.string().trim().max(200).optional(),
  width: z.number().int().nonnegative().optional(),
  height: z.number().int().nonnegative().optional(),
  format: z.string().trim().max(20).optional(),
  bytes: z.number().int().nonnegative().optional(),
  order: z.number().int().nonnegative().optional()
});

const imagesSchema = z.array(productImageSchema).max(5);

const productFields = {
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  category: z.string().trim().min(1).max(100),
  price: z.number().int().positive(),
  imageURL: z.string().trim().max(2048),
  images: imagesSchema,
  sku: z.string().trim().min(1).max(100),
  isActive: z.boolean(),
  stock: z.number().int().nonnegative()
};

export const createProductSchema = z.strictObject({
  name: productFields.name,
  description: productFields.description.optional(),
  category: productFields.category.optional(),
  price: productFields.price,
  imageURL: productFields.imageURL.optional(),
  images: productFields.images.optional(),
  sku: productFields.sku.optional(),
  isActive: productFields.isActive.optional(),
  stock: productFields.stock.optional()
});

export const updateProductSchema = z.strictObject({
  name: productFields.name.optional(),
  description: productFields.description.optional(),
  category: productFields.category.optional(),
  price: productFields.price.optional(),
  imageURL: productFields.imageURL.optional(),
  images: productFields.images.optional(),
  sku: productFields.sku.optional(),
  isActive: productFields.isActive.optional(),
  stock: productFields.stock.optional()
}).refine((payload) => Object.keys(payload).length > 0, {
  message: 'Debe incluir al menos un campo permitido para actualizar.'
});

export const productImageUploadSchema = z.strictObject({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  data: z.string().trim().min(1),
  alt: z.string().trim().max(200).optional()
});

export const productImageDeleteSchema = z.strictObject({
  provider: z.enum(['cloudinary', 's3', 'memory']).optional(),
  key: z.string().trim().min(1).max(512)
});

export const productIdSchema = z.strictObject({
  id: objectIdSchema
});

export const productQuerySchema = z.strictObject({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});

export const orderIdSchema = z.strictObject({
  orderId: objectIdSchema
});

export const refundOrderSchema = z.strictObject({
  amount: z.number().int().positive().max(1_000_000_000).optional(),
  reason: z.enum(['duplicate', 'fraudulent', 'requested_by_customer']).optional(),
  idempotencyKey: z.string().trim().regex(/^[A-Za-z0-9_-]{8,100}$/, 'La clave de idempotencia no es válida.').optional()
});

export const userOrdersQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});

export const cartUpdateSchema = z.strictObject({
  items: z.array(z.strictObject({
    productId: objectIdSchema,
    qty: z.number().int().min(1).max(MAX_CART_QUANTITY)
  })).max(MAX_CART_ITEMS),
  merge: z.boolean().optional().default(false)
});

export const checkoutSchema = z.strictObject({
  items: z.array(z.strictObject({
    productId: objectIdSchema,
    quantity: z.number().int().min(1).max(MAX_CHECKOUT_QUANTITY)
  })).min(1).max(MAX_CHECKOUT_ITEMS)
});

const adminDateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'La fecha no es válida.');

const adminPageSchema = z.coerce.number().int().min(1);

export const adminQuerySchema = z.strictObject({
  from: adminDateSchema.optional(),
  to: adminDateSchema.optional(),
  period: z.enum(['day', 'week', 'month', 'year']).optional(),
  status: z.enum(['pending', 'paid', 'failed', 'expired']).optional(),
  paymentStatus: z.enum([
    'not_started', 'processing', 'succeeded', 'failed', 'canceled', 'refunded', 'partially_refunded'
  ]).optional(),
  refundStatus: z.enum(['none', 'partial', 'refunded']).optional(),
  page: adminPageSchema.optional(),
  limit: adminPageSchema.max(100).optional()
}).refine(({ from, to }) => !from || !to || from <= to, {
  message: 'La fecha "from" no puede ser posterior a "to".',
  path: ['from']
});
