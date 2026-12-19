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

const FINANCIAL_EVENT_TYPES = new Set([
  'payment_intent.succeeded',
  'payment_intent.payment_failed',
  'payment_intent.canceled',
  'charge.refunded',
  'charge.updated',
  'refund.created',
  'refund.updated',
  'refund.failed'
]);

const findOrderForFinancialEvent = async (event, orderModel) => {
  const object = event.data.object;
  const orderId = object.metadata?.orderId;
  const paymentIntentId = object.payment_intent
    || object.metadata?.paymentIntentId
    || (object.id?.startsWith('pi_') ? object.id : null);
  const chargeId = object.charge;

  if (mongoose.Types.ObjectId.isValid(orderId)) {
    const order = await orderModel.findById(orderId);
    if (order) return order;
  }

  if (paymentIntentId) {
    const order = await orderModel.findOne({ stripePaymentIntentId: paymentIntentId });
    if (order) return order;
  }

  if (object.sessionId) {
    const order = await orderModel.findOne({ stripeSessionId: object.sessionId });
    if (order) return order;
  }

  if (chargeId) {
    const order = await orderModel.findOne({ stripePaymentIntentId: chargeId });
    if (order) return order;
  }

  return null;
};

const processFinancialEvent = async ({
  event,
  orderModel,
  eventModel,
  runInTransaction
}) => {
  const order = await findOrderForFinancialEvent(event, orderModel);
  if (!order) return { received: true, ignored: true };

  await runInTransaction(async (mongoSession) => {
    const previousEvent = await eventModel.findOne({ eventId: event.id }, null, { session: mongoSession });
    if (previousEvent?.status === 'processed') return;

    if (!previousEvent) {
      await eventModel.create([{
        eventId: event.id,
        eventType: event.type,
        orderId: order._id,
        status: 'processing'
      }], { session: mongoSession });
    }

    const object = event.data.object;
    const updates = { lastStripeEventAt: new Date() };
    if (event.type === 'payment_intent.succeeded') {
      updates.paymentStatus = 'succeeded';
    } else if (event.type === 'payment_intent.payment_failed') {
      updates.paymentStatus = 'failed';
    } else if (event.type === 'payment_intent.canceled') {
      updates.paymentStatus = 'canceled';
    } else if (event.type.startsWith('refund.') || event.type === 'charge.refunded' || event.type === 'charge.updated') {
      const refundedAmount = Number(
        object.amount_refunded
        ?? object.amount
        ?? order.refundedAmount
        ?? 0
      );
      updates.refundedAmount = refundedAmount;
      if (refundedAmount <= 0) {
        updates.refundStatus = 'none';
        updates.paymentStatus = order.status === 'paid' ? 'succeeded' : order.status;
      } else if (refundedAmount >= order.totalAmount) {
        updates.refundStatus = 'refunded';
        updates.paymentStatus = 'refunded';
        updates.status = 'paid';
      } else {
        updates.refundStatus = 'partial';
        updates.paymentStatus = 'partially_refunded';
      }
    }

    await orderModel.updateOne(
      { _id: order._id },
      { $set: updates },
      { session: mongoSession }
    );
    await eventModel.updateOne(
      { eventId: event.id },
      { $set: { status: 'processed', processedAt: new Date() } },
      { session: mongoSession }
    );
  });

  return { received: true, processed: true };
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
      { $set: {
        status: 'paid',
        inventoryStatus: 'conflict',
        paymentStatus: 'succeeded',
        stripePaymentIntentId: session.payment_intent || undefined,
        lastStripeEventAt: new Date()
      } },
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

  if (FINANCIAL_EVENT_TYPES.has(event.type)) {
    return processFinancialEvent({
      event,
      orderModel,
      eventModel,
      runInTransaction
    });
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
          { $set: {
            status: 'paid',
            inventoryStatus: 'committed',
            paymentStatus: 'succeeded',
            stripePaymentIntentId: session.payment_intent || undefined,
            lastStripeEventAt: new Date()
          } },
          { session: mongoSession }
        );
      } else {
        await orderModel.updateOne(
          { _id: orderId, stripeSessionId: session.id, status: 'pending' },
          { $set: {
            status: nextStatus,
            paymentStatus: nextStatus === 'failed'
              ? 'failed'
              : nextStatus === 'expired'
                ? 'canceled'
                : 'processing',
            lastStripeEventAt: new Date()
          } },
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
