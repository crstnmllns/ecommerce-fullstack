import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  category: { type: String, trim: true, default: 'Sin categoría' },
  price: { type: Number, required: true },
  imageURL: String,
  stock: { type: Number, default: 0 },
  source: { type: String, enum: ['live', 'seed'], default: 'live', index: true }
}, { timestamps: true });

export default mongoose.model('Product', ProductSchema);
