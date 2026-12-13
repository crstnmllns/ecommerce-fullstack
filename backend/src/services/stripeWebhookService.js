import Stripe from 'stripe';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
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

class InventoryUnavailableError extends Error {
  constructor() {
    super('No hay stock suficiente para completar todos los artículos del pedido.');
    this.name = 'InventoryUnavailableError';
  }
}

const withMongoTransaction = async (operation) => {
  const mongoSession = await mongoose.startSession();
  try {
    return await mongoSession.withTransaction(() => operation(mongoSession));
  } finally {
    await mongoSession.endSession();
  }
};

const persistInventoryConflict = async ({ event, orderId, session, orderModel, eventModel, runInTransaction }) => {
  await runInTransaction(async (mongoSession) => {
    const existingEvent = await eventModel.findOne({ eventId: event.id }, null, { session: mongoSession });
    if (!existingEvent) {
      await eventModel.create([{
        eventId: event.id,
        eventType: event.type,
        orderId,
        status: 'processing'
      }], { session: mongoSession });
    }
    await orderModel.updateOne(
      { _id: orderId, stripeSessionId: session.id, status: 'pending' },
      { $set: { status: 'paid', inventoryStatus: 'conflict' } },
      { session: mongoSession }
    );
    await eventModel.updateOne(
      { eventId: event.id },
      { $set: { status: 'processed', processedAt: new Date() } },
      { session: mongoSession }
    );
  });
};

export const processStripeWebhook = async (
  payload,
  signature,
  {
    stripeClient,
    webhookSecret,
    orderModel = Order,
    productModel = Product,
    eventModel = StripeEvent,
    runInTransaction = withMongoTransaction
  } = {}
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
  let duplicate = false;
  const transactionArgs = { event, orderId, session, orderModel, productModel, eventModel };

  const applyEvent = async (mongoSession) => {
    duplicate = false;
    const previousEvent = await eventModel.findOne({ eventId: event.id }, null, { session: mongoSession });
    if (previousEvent?.status === 'processed') {
      duplicate = true;
      return;
    }

    if (!previousEvent) {
      await eventModel.create([{
        eventId: event.id,
        eventType: event.type,
        orderId,
        status: 'processing'
      }], { session: mongoSession });
    }

    const order = await orderModel.findOne({ _id: orderId, stripeSessionId: session.id }, null, { session: mongoSession });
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
      if (nextStatus === 'paid') {
        for (const item of order.items) {
          const updatedProduct = await productModel.findOneAndUpdate(
            { _id: item.productId, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true, session: mongoSession }
          );
          if (!updatedProduct) throw new InventoryUnavailableError();
        }

        await orderModel.updateOne(
          { _id: orderId, stripeSessionId: session.id, status: 'pending' },
          { $set: { status: 'paid', inventoryStatus: 'committed' } },
          { session: mongoSession }
        );
      } else {
        await orderModel.updateOne(
          { _id: orderId, stripeSessionId: session.id, status: 'pending' },
          { $set: { status: nextStatus } },
          { session: mongoSession }
        );
      }
    }

    await eventModel.updateOne(
      { eventId: event.id },
      { $set: { status: 'processed', processedAt: new Date() } },
      { session: mongoSession }
    );
  };

  try {
    await runInTransaction((mongoSession) => applyEvent(mongoSession));
  } catch (error) {
    if (!(error instanceof InventoryUnavailableError)) throw error;
    await persistInventoryConflict({
      ...transactionArgs,
      runInTransaction
    });
    return { received: true, status: 'paid', inventoryStatus: 'conflict' };
  }

  return duplicate ? { received: true, duplicate: true } : { received: true, status: nextStatus };
};
