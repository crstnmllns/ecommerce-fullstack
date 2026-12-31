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
    throw new HttpError(503, 'Stripe no está configurado en el servidor.', { expose: true });
  }

  stripe ??= new Stripe(config.stripeSecretKey);
  return stripe;
};

const withMongoTransaction = async (operation) => {
  if (mongoose.connection.readyState !== 1) {
    return operation(null);
  }

  const mongoSession = await mongoose.startSession();
  try {
    return await mongoSession.withTransaction(() => operation(mongoSession));
  } finally {
    await mongoSession.endSession();
  }
};

const isDuplicateKeyError = (error) => error?.code === 11000;

class InventoryUnavailableError extends Error {
  constructor() {
    super('No hay stock suficiente para completar todos los artículos del pedido.');
    this.name = 'InventoryUnavailableError';
  }
}

const ensureReconciliationEvent = async ({ eventModel, eventId, eventType, orderId, mongoSession }) => {
  const options = mongoSession ? { session: mongoSession } : {};
  const existing = await eventModel.findOne(
    { eventId },
    null,
    mongoSession ? { session: mongoSession } : {}
  );

  if (existing?.status === 'processed') return { duplicate: true };

  if (existing) {
    await eventModel.updateOne(
      { eventId },
      { $set: { status: 'processing', lastError: null, orderId } },
      options
    );
    return { duplicate: false };
  }

  try {
    await eventModel.create([{
      eventId,
      eventType,
      orderId,
      status: 'processing',
      source: 'reconciliation',
      attempts: 1
    }], options);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    return { duplicate: true };
  }

  return { duplicate: false };
};

export const reconcileOrderPayment = async (
  orderId,
  {
    stripeClient,
    orderModel = Order,
    productModel = Product,
    eventModel = StripeEvent,
    runInTransaction = withMongoTransaction
  } = {}
) => {
  const order = await orderModel.findById(orderId);
  if (!order) throw new HttpError(404, 'Pedido no encontrado.');

  if (order.status === 'paid') {
    return {
      orderId: String(order._id),
      status: order.status,
      inventoryStatus: order.inventoryStatus,
      duplicate: true
    };
  }

  if (!order.stripeSessionId) {
    throw new HttpError(409, 'El pedido no tiene una sesión de Stripe asociada.');
  }

  const client = stripeClient || getStripeClient();
  const session = await client.checkout.sessions.retrieve(order.stripeSessionId);
  const eventId = `reconcile_session_${session.id}`;
  const eventType = 'reconciliation.checkout.session';
  const matchesOrder = session.currency?.toLowerCase() === String(order.currency).toLowerCase()
    && session.amount_total === order.totalAmount;
  const isPaid = session.payment_status === 'paid' && matchesOrder;

  if (!isPaid) {
    if (session.status === 'expired' && order.status === 'pending') {
      await orderModel.updateOne(
        { _id: order._id, status: 'pending' },
        { $set: { status: 'expired', paymentStatus: 'canceled', lastStripeEventAt: new Date() } }
      );
      return { orderId: String(order._id), status: 'expired', paymentStatus: 'canceled' };
    }

    if (session.payment_status === 'paid' && !matchesOrder) {
      await eventModel.updateOne(
        { eventId },
        {
          $set: {
            eventType,
            orderId: order._id,
            status: 'ignored',
            reason: 'amount_or_currency_mismatch',
            source: 'reconciliation',
            lastError: 'El importe o la moneda de Stripe no coinciden con el pedido.'
          }
        },
        { upsert: true }
      );
      throw new HttpError(409, 'El importe o la moneda del pago no coinciden con el pedido.');
    }

    return {
      orderId: String(order._id),
      status: order.status,
      paymentStatus: session.payment_status || order.paymentStatus,
      reconciled: false
    };
  }

  let duplicate = false;
  let inventoryConflict = false;

  try {
    await runInTransaction(async (mongoSession) => {
      duplicate = false;
      inventoryConflict = false;
      const eventOptions = mongoSession ? { session: mongoSession } : {};
      const eventState = await ensureReconciliationEvent({
        eventModel,
        eventId,
        eventType,
        orderId: order._id,
        mongoSession
      });
      if (eventState.duplicate) {
        duplicate = true;
        return;
      }

      const current = await orderModel.findOne(
        { _id: order._id, stripeSessionId: session.id },
        null,
        eventOptions
      );
      if (!current) {
        throw new HttpError(500, 'No se encontró el pedido asociado a la sesión de Stripe.');
      }
      if (current.status === 'paid') {
        duplicate = true;
        await eventModel.updateOne(
          { eventId },
          { $set: { status: 'processed', processedAt: new Date(), lastError: null } },
          eventOptions
        );
        return;
      }

      try {
        for (const item of current.items) {
          const updatedProduct = await productModel.findOneAndUpdate(
            { _id: item.productId, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true, ...eventOptions }
          );
          if (!updatedProduct) throw new InventoryUnavailableError();
        }
      } catch (error) {
        if (!(error instanceof InventoryUnavailableError)) throw error;
        inventoryConflict = true;
        await orderModel.updateOne(
          { _id: current._id, stripeSessionId: session.id },
          { $set: {
            status: 'paid',
            inventoryStatus: 'conflict',
            paymentStatus: 'succeeded',
            stripePaymentIntentId: session.payment_intent || undefined,
            lastStripeEventAt: new Date()
          } },
          eventOptions
        );
        await eventModel.updateOne(
          { eventId },
          { $set: { status: 'processed', processedAt: new Date(), lastError: error.message } },
          eventOptions
        );
        return;
      }

      await orderModel.updateOne(
        { _id: current._id, stripeSessionId: session.id },
        { $set: {
          status: 'paid',
          inventoryStatus: 'committed',
          paymentStatus: 'succeeded',
          netAmount: current.totalAmount,
          stripePaymentIntentId: session.payment_intent || undefined,
          lastStripeEventAt: new Date()
        } },
        eventOptions
      );
      await eventModel.updateOne(
        { eventId },
        { $set: { status: 'processed', processedAt: new Date(), lastError: null } },
        eventOptions
      );
    });
  } catch (error) {
    if (!(error instanceof InventoryUnavailableError)) throw error;
    inventoryConflict = true;
  }

  return {
    orderId: String(order._id),
    status: 'paid',
    inventoryStatus: inventoryConflict ? 'conflict' : 'committed',
    duplicate,
    reconciled: true
  };
};

export const getReconciliationOverview = async ({
  orderModel = Order,
  eventModel = StripeEvent,
  pendingLimit = 50,
  eventLimit = 50
} = {}) => {
  const [pendingOrders, events] = await Promise.all([
    orderModel.find({ status: 'pending', stripeSessionId: { $ne: null } })
      .sort({ createdAt: -1 })
      .limit(pendingLimit)
      .select({
        status: 1,
        paymentStatus: 1,
        inventoryStatus: 1,
        stripeSessionId: 1,
        totalAmount: 1,
        currency: 1,
        createdAt: 1,
        lastStripeEventAt: 1
      })
      .lean(),
    eventModel.find({})
      .sort({ updatedAt: -1 })
      .limit(eventLimit)
      .select({
        eventId: 1,
        eventType: 1,
        orderId: 1,
        status: 1,
        reason: 1,
        source: 1,
        attempts: 1,
        lastError: 1,
        processedAt: 1,
        updatedAt: 1
      })
      .lean()
  ]);

  return { pendingOrders, events };
};
