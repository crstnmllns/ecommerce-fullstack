import { createCheckoutSession as createSession } from '../services/checkoutService.js';

export const createCheckoutSession = async (req, res, next) => {
  try {
    const { session, orderId } = await createSession(req.body.items, {
      successUrl: `${req.headers.origin}/success`,
      cancelUrl: `${req.headers.origin}/cancel`
    });

    res.json({ sessionId: session.id, orderId });
  } catch (err) {
    next(err);
  }
};
