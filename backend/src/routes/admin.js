import express from 'express';
import { isAdmin, isAuth } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validateRequest.js';
import { adminQuerySchema } from '../validators/requestSchemas.js';
import {
  exportOrders,
  getDashboardSummary,
  getCustomers,
  getOrders,
  getPayments,
  getProducts,
  syncStripeHistory
} from '../controllers/adminController.js';

const router = express.Router();

router.use(isAuth, isAdmin);
router.use(validateQuery(adminQuerySchema));
router.get('/dashboard/summary', getDashboardSummary);
router.get('/orders', getOrders);
router.get('/customers/stats', getCustomers);
router.get('/products/performance', getProducts);
router.get('/payments', getPayments);
router.get('/reports/orders.csv', exportOrders);
router.get('/reports/export', exportOrders);
router.post('/payments/sync-historical', syncStripeHistory);

export default router;
