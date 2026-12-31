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

const isDuplicateKeyError = (error) => error?.code === 11000;

const recordWebhookFailure = async ({ eventModel, event, orderId, error }) => {
  if (!event?.id) return;
  try {
    await eventModel.updateOne(
      { eventId: event.id },
      {
        $set: {
          eventType: event.type,
          orderId: orderId ?? null,
          status: 'processing',
          source: 'webhook',
          lastError: String(error?.message || error).slice(0, 500)
        },
        $setOnInsert: { eventId: event.id, attempts: 1 }
      },
      { upsert: true }
    );
  } catch {
    // El fallo original del webhook es la respuesta relevante.
  }
};

const ensureProcessingEvent = async ({ eventModel, event, orderId, mongoSession }) => {
  const previousEvent = await eventModel.findOne({ eventId: event.id }, null, { session: mongoSession });
  if (previousEvent?.status === 'processed') return true;

  if (previousEvent?.status === 'ignored') {
    await eventModel.updateOne(
      { eventId: event.id },
      { $set: { status: 'processing', lastError: null }, $inc: { attempts: 1 } },
      { session: mongoSession }
    );
    return false;
  }

  if (!previousEvent) {
    try {
      await eventModel.create([{
        eventId: event.id,
        eventType: event.type,
        orderId: orderId ?? null,
        status: 'processing',
        source: 'webhook',
        attempts: 1
      }], { session: mongoSession });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      return true;
    }
  }

  return false;
};

const markEventIgnored = async ({ eventModel, event, reason, orderId = null }) => {
  try {
    await eventModel.updateOne(
      { eventId: event.id, status: { $ne: 'processed' } },
      {
        $set: { status: 'ignored', reason },
        $setOnInsert: { eventId: event.id, eventType: event.type, orderId }
      },
      { upsert: true }
    );
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
  }
};

const findOrderForFinancialEvent = async (event, orderModel, stripeClient) => {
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

  if (chargeId && stripeClient?.charges?.retrieve) {
    try {
      const charge = await stripeClient.charges.retrieve(chargeId);
      if (charge?.payment_intent) {
        const order = await orderModel.findOne({ stripePaymentIntentId: charge.payment_intent });
        if (order) return order;
      }
    } catch {
      // Un cargo huérfano no invalida el resto de estrategias de asociación.
    }
  }

  return null;
};

const resolveRefundedAmount = async ({ event, object, order, stripeClient }) => {
  const totalAmount = Number(order.totalAmount);
  const fallback = Number(order.refundedAmount || 0) || 0;
  const declared = Number(object.amount_refunded ?? 0);
  const isRefundEvent = event.type.startsWith('refund.');

  let refundedAmount = !isRefundEvent && Number.isFinite(declared) && declared >= 0
    ? declared
    : fallback;

  if (isRefundEvent || !declared) {
    try {
      const paymentIntentId = object.payment_intent || order.stripePaymentIntentId;
      let cumulative = 0;

      if (paymentIntentId && stripeClient?.charges?.list) {
        const charges = await stripeClient.charges.list({ payment_intent: paymentIntentId, limit: 100 });
        cumulative = (charges.data || []).reduce(
          (total, charge) => total + Number(charge.amount_refunded || 0),
          0
        );
      }

      if (cumulative <= 0 && object.charge && stripeClient?.charges?.retrieve) {
        const charge = await stripeClient.charges.retrieve(object.charge);
        cumulative = Number(charge?.amount_refunded || 0);
      }

      if (Number.isFinite(cumulative) && cumulative > 0) {
        refundedAmount = Math.max(fallback, cumulative);
      }
    } catch {
      // Si Stripe no responde se conserva el acumulado ya persistido.
    }
  }

  if (!Number.isFinite(refundedAmount) || refundedAmount < 0) refundedAmount = fallback;
  return Math.min(Math.trunc(refundedAmount), totalAmount);
};

const processFinancialEvent = async ({
  event,
  stripeClient,
  orderModel,
  eventModel,
  runInTransaction
}) => {
  const order = await findOrderForFinancialEvent(event, orderModel, stripeClient);
  if (!order) {
    await markEventIgnored({ eventModel, event, reason: 'order_not_found' });
    return { received: true, ignored: true };
  }

  await runInTransaction(async (mongoSession) => {
    if (await ensureProcessingEvent({ eventModel, event, orderId: order._id, mongoSession })) return;

    const object = event.data.object;
    const updates = { lastStripeEventAt: new Date() };
    if (event.type === 'payment_intent.succeeded') {
      updates.paymentStatus = 'succeeded';
    } else if (event.type === 'payment_intent.payment_failed') {
      updates.paymentStatus = 'failed';
    } else if (event.type === 'payment_intent.canceled') {
      updates.paymentStatus = 'canceled';
    } else {
      const refundedAmount = await resolveRefundedAmount({ event, object, order, stripeClient });
      updates.refundedAmount = refundedAmount;
      updates.netAmount = Math.max(Number(order.totalAmount) - refundedAmount, 0);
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
    if (await ensureProcessingEvent({ eventModel, event, orderId, mongoSession })) return;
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
  const client = stripeClient || getStripeClient();
  try {
    event = client.webhooks.constructEvent(payload, signature, secret);
  } catch {
    throw new HttpError(400, 'La firma del webhook de Stripe no es válida.');
  }

  if (FINANCIAL_EVENT_TYPES.has(event.type)) {
    return processFinancialEvent({
      event,
      stripeClient: client,
      orderModel,
      eventModel,
      runInTransaction
    });
  }

  const nextStatus = getTransition(event);
  if (!nextStatus) {
    await markEventIgnored({ eventModel, event, reason: 'unhandled_event_type' });
    return { received: true, ignored: true };
  }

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
    if (await ensureProcessingEvent({ eventModel, event, orderId, mongoSession })) {
      duplicate = true;
      return;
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
            netAmount: order.totalAmount,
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
    if (!(error instanceof InventoryUnavailableError)) {
      await recordWebhookFailure({ eventModel, event, orderId, error });
      throw error;
    }
    await persistInventoryConflict({
      ...transactionArgs,
      runInTransaction
    });
    return { received: true, status: 'paid', inventoryStatus: 'conflict' };
  }

  return duplicate ? { received: true, duplicate: true } : { received: true, status: nextStatus };
};
