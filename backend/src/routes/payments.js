import express from 'express';
import { createCheckoutSession } from '../controllers/paymentController.js';
import { validateBody } from '../middleware/validateRequest.js';
import { checkoutSchema } from '../validators/requestSchemas.js';

const router = express.Router();

router.post('/create-checkout-session', validateBody(checkoutSchema), createCheckoutSession);

export default router;
