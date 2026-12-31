import mongoose from 'mongoose';

const StripeEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true, trim: true },
  eventType: { type: String, required: true, trim: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  stripeObjectId: { type: String, default: null, trim: true },
  status: { type: String, required: true, enum: ['processing', 'processed', 'ignored'], default: 'processing' },
  source: { type: String, enum: ['webhook', 'sync', 'reconciliation'], default: 'webhook' },
  attempts: { type: Number, default: 1, min: 1 },
  lastError: { type: String, trim: true, maxlength: 500, default: null },
  reason: { type: String, trim: true, default: null },
  processedAt: Date
}, { timestamps: true });

export default mongoose.model('StripeEvent', StripeEventSchema);
