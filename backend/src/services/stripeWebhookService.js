import Stripe from 'stripe';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import StripeEvent from '../models/StripeEvent.js';
import { config } from '../config/config.js';
import { HttpError } from '../errors/HttpError.js';

let stripe;

const getStripeClient = () => {
  if (!config.stripeSecretKey) {
    throw new HttpError(503, 'Los pagos no están configurados en este servidor.', { expose: true });
  }

  stripe ??= new Stripe(config.stripeSecretKey);
  return stripe;
};

const getTransition = (event) => {
  const session = event.data.object;

  if (event.type === 'checkout.session.completed' && session.payment_status === 'paid') {
    return 'paid';
  }
  if (event.type === 'checkout.session.async_payment_succeeded') return 'paid';
  if (event.type === 'checkout.session.async_payment_failed') return 'failed';
  if (event.type === 'checkout.session.expired') return 'expired';
  return null;
};

const getOrderId = (session) => session.metadata?.orderId || session.client_reference_id;

export const processStripeWebhook = async (
  payload,
  signature,
  { stripeClient, webhookSecret, orderModel = Order, eventModel = StripeEvent } = {}
) => {
  const secret = webhookSecret || config.stripeWebhookSecret;
  if (!secret) {
    throw new HttpError(503, 'El webhook de Stripe no está configurado.', { expose: true });
  }

  let event;
  try {
    event = (stripeClient || getStripeClient()).webhooks.constructEvent(payload, signature, secret);
  } catch {
    throw new HttpError(400, 'La firma del webhook de Stripe no es válida.');
  }

  const nextStatus = getTransition(event);
  if (!nextStatus) return { received: true, ignored: true };

  const session = event.data.object;
  const rawOrderId = getOrderId(session);
  if (!mongoose.Types.ObjectId.isValid(rawOrderId) || !session.id || !event.id) {
    throw new HttpError(400, 'El evento de Stripe no contiene una referencia de pedido válida.');
  }

  const orderId = new mongoose.Types.ObjectId(rawOrderId);
  let storedEvent = await eventModel.findOne({ eventId: event.id });
  if (storedEvent?.status === 'processed') return { received: true, duplicate: true };

  if (!storedEvent) {
    try {
      storedEvent = await eventModel.create({
        eventId: event.id,
        eventType: event.type,
        orderId,
        status: 'processing'
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      storedEvent = await eventModel.findOne({ eventId: event.id });
      if (storedEvent?.status === 'processed') return { received: true, duplicate: true };
    }
  }

  const order = await orderModel.findOne({ _id: orderId, stripeSessionId: session.id });
  if (!order) {
    throw new HttpError(500, 'No se encontró el pedido asociado al evento de Stripe.', { expose: false });
  }

  if (nextStatus === 'paid'
    && (session.currency !== order.currency.toLowerCase()
      || session.amount_total !== order.totalAmount
      || session.payment_status !== 'paid')) {
    throw new HttpError(400, 'El importe o la moneda del pago no coincide con el pedido.');
  }

  if (order.status === 'pending') {
    // The conditional update makes competing terminal events a one-way transition.
    await orderModel.updateOne(
      { _id: orderId, stripeSessionId: session.id, status: 'pending' },
      { $set: { status: nextStatus } }
    );
  }

  await eventModel.updateOne(
    { eventId: event.id },
    { $set: { status: 'processed', processedAt: new Date() } }
  );

  return { received: true, status: nextStatus };
};
