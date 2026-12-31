import express from 'express';
import { isAdmin, isAuth } from '../middleware/auth.js';
import * as productCtrl from '../controllers/productController.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validateRequest.js';
import {
  createProductSchema,
  productIdSchema,
  productImageDeleteSchema,
  productImageUploadSchema,
  productQuerySchema,
  updateProductSchema
} from '../validators/requestSchemas.js';

const router = express.Router();

router.post('/', isAuth, isAdmin, validateBody(createProductSchema), productCtrl.createProduct);
router.post('/images', isAuth, isAdmin, validateBody(productImageUploadSchema), productCtrl.uploadProductImage);
router.delete('/images', isAuth, isAdmin, validateBody(productImageDeleteSchema), productCtrl.deleteProductImage);
router.get('/', validateQuery(productQuerySchema), productCtrl.getAllProducts);
router.get('/:id', validateParams(productIdSchema), productCtrl.getProductById);
router.put('/:id', isAuth, isAdmin, validateParams(productIdSchema), validateBody(updateProductSchema), productCtrl.updateProduct);
router.delete('/:id', isAuth, isAdmin, validateParams(productIdSchema), productCtrl.deleteProduct);

export default router;
