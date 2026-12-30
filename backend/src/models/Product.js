import mongoose from 'mongoose';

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

export default mongoose.model('Product', ProductSchema);
