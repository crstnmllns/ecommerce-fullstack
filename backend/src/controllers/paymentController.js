import Stripe from 'stripe';
import { config } from '../config/config.js';

let stripe;

const getStripeClient = () => {
  if (!config.stripeSecretKey) {
    const error = new Error('Los pagos no están configurados en este servidor.');
    error.status = 503;
    throw error;
  }

  stripe ??= new Stripe(config.stripeSecretKey);
  return stripe;
};

export const createCheckoutSession = async (req, res) => {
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
    res.status(err.status || 500).json({ error: err.message });
  }
};
