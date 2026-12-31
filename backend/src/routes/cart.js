import express from 'express';
import { clearCart, getCart, updateCart } from '../controllers/cartController.js';
import { isAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validateRequest.js';
import { cartUpdateSchema } from '../validators/requestSchemas.js';

const router = express.Router();

router.use(isAuth);
router.get('/', getCart);
router.put('/', validateBody(cartUpdateSchema), updateCart);
router.delete('/', clearCart);

export default router;
