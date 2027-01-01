import mongoose from 'mongoose';
import { CART_TTL_MS, MAX_CART_ITEMS, MAX_CART_QUANTITY } from '../config/cartLimits.js';

const CartItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  qty: {
    type: Number,
    required: true,
    min: 1,
    max: MAX_CART_QUANTITY,
    validate: {
      validator: (value) => Number.isInteger(value),
      message: 'La cantidad debe ser un entero.'
    }
  }
}, { _id: false });

const CartSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  items: {
    type: [CartItemSchema],
    default: [],
    validate: {
      validator: (items) => items.length <= MAX_CART_ITEMS,
      message: `El carrito admite como máximo ${MAX_CART_ITEMS} productos distintos.`
    }
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + CART_TTL_MS)
  }
}, { timestamps: true });

CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Cart', CartSchema);
