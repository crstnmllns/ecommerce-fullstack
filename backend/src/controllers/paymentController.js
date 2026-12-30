import { createCheckoutSession as createSession } from '../services/checkoutService.js';
import { getStatus as getOrderStatusService } from '../services/orderService.js';

export const createCheckoutSession = async (req, res, next) => {
  try {
    const { session, orderId } = await createSession(req.body.items, {
      successUrl: `${req.headers.origin}/success`,
      cancelUrl: `${req.headers.origin}/cancel`,
      userId: req.user?.id
    });

    res.json({ sessionId: session.id, orderId });
  } catch (err) {
    next(err);
  }
};

export const getOrderStatus = async (req, res, next) => {
  try {
    const status = await getOrderStatusService(req.params.orderId, req.user?.id);
    res.json(status);
  } catch (err) {
    next(err);
  }
};
