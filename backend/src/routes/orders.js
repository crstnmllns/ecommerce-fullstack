import express from 'express';
import { listUserOrders } from '../controllers/orderController.js';
import { isAuth } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validateRequest.js';
import { userOrdersQuerySchema } from '../validators/requestSchemas.js';

const router = express.Router();

router.use(isAuth);
router.get('/', validateQuery(userOrdersQuerySchema), listUserOrders);

export default router;
