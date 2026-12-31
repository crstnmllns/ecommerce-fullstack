import mongoose from 'mongoose';

const ProductImageSchema = new mongoose.Schema({
  provider: { type: String, enum: ['cloudinary', 's3', 'memory'], default: 'cloudinary' },
  key: { type: String, trim: true, maxlength: 512 },
  url: { type: String, required: true, trim: true, maxlength: 2048 },
  alt: { type: String, trim: true, maxlength: 200, default: '' },
  width: { type: Number, min: 0 },
  height: { type: Number, min: 0 },
  format: { type: String, trim: true, maxlength: 20 },
  bytes: { type: Number, min: 0 },
  order: { type: Number, min: 0, default: 0 }
}, { _id: false });

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000 },
  category: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100,
    default: 'Sin categoría'
  },
  price: {
    type: Number,
    required: true,
    validate: {
      validator: (value) => Number.isSafeInteger(value) && value > 0,
      message: 'El precio debe ser un entero positivo.'
    }
  },
  imageURL: { type: String, trim: true, maxlength: 2048 },
  images: {
    type: [ProductImageSchema],
    default: [],
    validate: {
      validator: (images) => images.length <= 5,
      message: 'El producto admite como máximo 5 imágenes.'
    }
  },
  sku: { type: String, trim: true, maxlength: 100 },
  isActive: { type: Boolean, default: true },
  stock: {
    type: Number,
    required: true,
    default: 0,
    validate: {
      validator: (value) => Number.isSafeInteger(value) && value >= 0,
      message: 'El stock debe ser un entero no negativo.'
    }
  },
  source: { type: String, enum: ['live', 'seed'], default: 'live', index: true }
}, { timestamps: true });

ProductSchema.index({ sku: 1 }, { unique: true, sparse: true });
ProductSchema.index({ category: 1, createdAt: -1 });
ProductSchema.index({ isActive: 1, createdAt: -1 });
ProductSchema.index({ isActive: 1, category: 1, createdAt: -1 });
ProductSchema.index({ source: 1, createdAt: -1 });
ProductSchema.index({ source: 1, isActive: 1, category: 1, createdAt: -1 });
ProductSchema.index(
  { name: 'text', description: 'text', category: 'text' },
  { weights: { name: 5, category: 3, description: 1 }, name: 'product_catalog_text' }
);

export default mongoose.model('Product', ProductSchema);
