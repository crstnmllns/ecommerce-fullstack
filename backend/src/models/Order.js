import mongoose from 'mongoose';

const OrderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, default: 'Sin categoría', trim: true },
  unitPrice: { type: Number, required: true, min: 1 },
  quantity: { type: Number, required: true, min: 1 },
  subtotal: { type: Number, required: true, min: 1 }
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  // Checkout is currently public, so userId remains optional for guest orders.
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  stripeSessionId: { type: String, unique: true, sparse: true, trim: true },
  stripePaymentIntentId: { type: String, unique: true, sparse: true, trim: true },
  stripeRefundId: { type: String, default: null, trim: true },
  items: { type: [OrderItemSchema], required: true, validate: (items) => items.length > 0 },
  totalAmount: { type: Number, required: true, min: 1 },
  refundedAmount: { type: Number, default: 0, min: 0 },
  netAmount: { type: Number, default: 0, min: 0 },
  source: { type: String, enum: ['live', 'seed'], default: 'live', index: true },
  currency: { type: String, required: true, enum: ['CLP'], default: 'CLP' },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'paid', 'failed', 'expired'],
    default: 'pending'
  },
  inventoryStatus: {
    type: String,
    required: true,
    enum: ['not_applied', 'committed', 'conflict'],
    default: 'not_applied'
  },
  paymentStatus: {
    type: String,
    required: true,
    enum: ['not_started', 'processing', 'succeeded', 'failed', 'canceled', 'refunded', 'partially_refunded'],
    default: 'not_started'
  },
  refundStatus: {
    type: String,
    required: true,
    enum: ['none', 'partial', 'refunded'],
    default: 'none'
  },
  lastStripeEventAt: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model('Order', OrderSchema);
