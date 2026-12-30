import Stripe from 'stripe';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { config } from '../config/config.js';
import { MAX_CHECKOUT_QUANTITY } from '../config/checkoutLimits.js';
import { HttpError } from '../errors/HttpError.js';

let stripe;

const getStripeClient = () => {
  if (!config.stripeSecretKey) {
    throw new HttpError(503, 'Los pagos no están configurados en este servidor.', { expose: true });
  }

  stripe ??= new Stripe(config.stripeSecretKey);
  return stripe;
};

const appendOrderId = (successUrl, orderId) => {
  if (!successUrl) return successUrl;
  const separator = successUrl.includes('?') ? '&' : '?';
  return `${successUrl}${separator}orderId=${encodeURIComponent(orderId)}`;
};

const assertCheckoutInfrastructure = () => {
  if (!config.stripeWebhookSecret) {
    throw new HttpError(503, 'Los pagos requieren configurar STRIPE_WEBHOOK_SECRET.', { expose: true });
  }

  if (mongoose.connection.readyState !== 1) return;

  const topologyType = mongoose.connection.getClient()?.topology?.description?.type;
  if (topologyType && !['ReplicaSetWithPrimary', 'Sharded', 'LoadBalanced'].includes(topologyType)) {
    throw new HttpError(503, 'Los pagos requieren MongoDB configurado como replica set para actualizar el inventario.', { expose: true });
  }
};

const aggregateItems = (items) => {
  const quantities = new Map();

  for (const { productId, quantity } of items) {
    const normalizedId = productId.toLowerCase();
    const totalQuantity = (quantities.get(normalizedId) || 0) + quantity;

    if (totalQuantity > MAX_CHECKOUT_QUANTITY) {
      throw new HttpError(400, `La cantidad máxima por producto es ${MAX_CHECKOUT_QUANTITY}.`);
    }

    quantities.set(normalizedId, totalQuantity);
  }

  return quantities;
};

const buildCheckoutItems = async (items) => {
  const quantities = aggregateItems(items);
  const productIds = [...quantities.keys()];
  const products = await Product.find({ _id: { $in: productIds } });
  const productsById = new Map(products.map((product) => [product._id.toString().toLowerCase(), product]));

  if (productsById.size !== productIds.length) {
    throw new HttpError(404, 'Uno o más productos no están disponibles.');
  }

  const orderItems = productIds.map((productId) => {
    const product = productsById.get(productId);
    const quantity = quantities.get(productId);
    const stock = product.stock ?? 0;

    if (!Number.isSafeInteger(product.price) || product.price <= 0) {
      throw new HttpError(409, 'Uno o más productos no están disponibles para compra.');
    }

    if (!Number.isSafeInteger(stock) || stock < quantity) {
      throw new HttpError(409, 'Stock insuficiente para uno o más productos.');
    }

    const subtotal = product.price * quantity;
    if (!Number.isSafeInteger(subtotal) || subtotal <= 0) {
      throw new HttpError(409, 'El total de uno o más productos no es válido.');
    }

    return {
      productId: product._id,
      name: product.name,
      category: product.category || 'Sin categoría',
      unitPrice: product.price,
      quantity,
      subtotal
    };
  });

  const totalAmount = orderItems.reduce((total, item) => total + item.subtotal, 0);
  if (!Number.isSafeInteger(totalAmount) || totalAmount <= 0) {
    throw new HttpError(409, 'El total de la compra no es válido.');
  }

  return {
    orderItems,
    totalAmount,
    lineItems: orderItems.map((item) => ({
      price_data: {
        currency: 'CLP',
        product_data: { name: item.name },
        unit_amount: item.unitPrice
      },
      quantity: item.quantity
    }))
  };
};

export const createCheckoutSession = async (
  items,
  { successUrl, cancelUrl, stripeClient, userId } = {}
) => {
  assertCheckoutInfrastructure();
  const { orderItems, totalAmount, lineItems } = await buildCheckoutItems(items);
  const client = stripeClient || getStripeClient();
  const orderUserId = userId && mongoose.isValidObjectId(userId) ? userId : null;
  const order = new Order({
    userId: orderUserId,
    items: orderItems,
    totalAmount,
    netAmount: totalAmount,
    currency: 'CLP',
    status: 'pending'
  });
  await order.save();

  let session;
  try {
    const orderId = order._id.toString();
    session = await client.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: lineItems,
      success_url: appendOrderId(successUrl, orderId),
      cancel_url: cancelUrl,
      client_reference_id: orderId,
      metadata: { orderId }
    });

    order.stripeSessionId = session.id;
    await order.save();
    return { session, orderId };
  } catch (error) {
    if (session?.id) {
      try {
        await client.checkout.sessions.expire(session.id);
      } catch {
        // Keep the original persistence/Stripe error; reconciliation belongs to payment operations.
      }
    }

    order.status = 'failed';
    await order.save().catch(() => {});
    throw error;
  }
};
