import express from 'express';
import { createCheckoutSession, getOrderStatus } from '../controllers/paymentController.js';
import { optionalAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { validateBody, validateParams } from '../middleware/validateRequest.js';
import { rateLimitConfig } from '../config/rateLimits.js';
import { checkoutSchema, orderIdSchema } from '../validators/requestSchemas.js';

const router = express.Router();
const checkoutRateLimit = createRateLimiter({
  windowMs: rateLimitConfig.windowMs,
  max: rateLimitConfig.checkoutMax
});

router.post('/create-checkout-session', checkoutRateLimit, optionalAuth, validateBody(checkoutSchema), createCheckoutSession);
router.get('/orders/:orderId/status', optionalAuth, validateParams(orderIdSchema), getOrderStatus);

export default router;
