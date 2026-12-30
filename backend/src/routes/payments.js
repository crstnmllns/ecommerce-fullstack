import express from 'express';
import { createCheckoutSession, getOrderStatus } from '../controllers/paymentController.js';
import { optionalAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validateRequest.js';
import { checkoutSchema, orderIdSchema } from '../validators/requestSchemas.js';

const router = express.Router();

router.post('/create-checkout-session', optionalAuth, validateBody(checkoutSchema), createCheckoutSession);
router.get('/orders/:orderId/status', validateParams(orderIdSchema), getOrderStatus);

export default router;
