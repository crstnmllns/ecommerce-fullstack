import { config } from '../config/config.js';
import { HttpError } from '../errors/HttpError.js';
import { processStripeWebhook } from '../services/stripeWebhookService.js';

export const stripeWebhookController = async (req, res, next) => {
  try {
    if (!config.stripeWebhookSecret) {
      throw new HttpError(503, 'El webhook de Stripe no está configurado.', { expose: true });
    }

    const result = await processStripeWebhook(
      req.body,
      req.get('stripe-signature'),
      { webhookSecret: config.stripeWebhookSecret }
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};
