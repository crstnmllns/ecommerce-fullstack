import mongoose from 'mongoose';

const StripeEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true, trim: true },
  eventType: { type: String, required: true, trim: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  status: { type: String, required: true, enum: ['processing', 'processed'], default: 'processing' },
  processedAt: Date
}, { timestamps: true });

export default mongoose.model('StripeEvent', StripeEventSchema);
