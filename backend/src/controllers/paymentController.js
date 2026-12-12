import Stripe from 'stripe';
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

export const createCheckoutSession = async (req, res, next) => {
  try {
    const session = await getStripeClient().checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: req.body.items.map(item => ({
        price_data: {
          currency: 'CLP',
          product_data: { name: item.name },
          unit_amount: item.price ,
        },
        quantity: item.quantity,
      })),
      success_url: `${req.headers.origin}/success`,
      cancel_url: `${req.headers.origin}/cancel`,
    });

    res.json({ sessionId: session.id });
  } catch (err) {
    next(err);
  }
};
