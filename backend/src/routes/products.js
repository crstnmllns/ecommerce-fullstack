import express from 'express';
import { isAdmin, isAuth } from '../middleware/auth.js';
import * as productCtrl from '../controllers/productController.js';

const router = express.Router();

router.post('/', isAuth, isAdmin, productCtrl.createProduct);
router.get('/', productCtrl.getAllProducts);
router.get('/:id', productCtrl.getProductById);
router.put('/:id', isAuth, isAdmin, productCtrl.updateProduct);
router.delete('/:id', isAuth, isAdmin, productCtrl.deleteProduct);

export default router;
