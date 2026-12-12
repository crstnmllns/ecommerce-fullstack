import Stripe from 'stripe';
import Product from '../models/Product.js';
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

const buildLineItems = async (items) => {
  const quantities = aggregateItems(items);
  const productIds = [...quantities.keys()];
  const products = await Product.find({ _id: { $in: productIds } });
  const productsById = new Map(products.map((product) => [product._id.toString().toLowerCase(), product]));

  if (productsById.size !== productIds.length) {
    throw new HttpError(404, 'Uno o más productos no están disponibles.');
  }

  return productIds.map((productId) => {
    const product = productsById.get(productId);
    const quantity = quantities.get(productId);
    const stock = product.stock ?? 0;

    if (!Number.isSafeInteger(product.price) || product.price <= 0) {
      throw new HttpError(409, 'Uno o más productos no están disponibles para compra.');
    }

    if (!Number.isSafeInteger(stock) || stock < quantity) {
      throw new HttpError(409, 'Stock insuficiente para uno o más productos.');
    }

    return {
      price_data: {
        currency: 'CLP',
        product_data: { name: product.name },
        unit_amount: product.price
      },
      quantity
    };
  });
};

export const createCheckoutSession = async (
  items,
  { successUrl, cancelUrl, stripeClient } = {}
) => {
  const lineItems = await buildLineItems(items);
  const client = stripeClient || getStripeClient();

  return client.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'payment',
    line_items: lineItems,
    success_url: successUrl,
    cancel_url: cancelUrl
  });
};
