import express from 'express';
import { isAdmin, isAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validateRequest.js';
import { adminQuerySchema, orderIdSchema, refundOrderSchema } from '../validators/requestSchemas.js';
import {
  exportOrders,
  getDashboardSummary,
  getCustomers,
  getOrders,
  getPayments,
  getProducts,
  getStripeReconciliation,
  reconcileStripeOrder,
  refundOrder,
  resolveOrderInventory,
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
router.get('/payments/reconciliation', getStripeReconciliation);
router.post('/orders/:orderId/reconcile', validateParams(orderIdSchema), reconcileStripeOrder);
router.post('/orders/:orderId/resolve-inventory', validateParams(orderIdSchema), resolveOrderInventory);
router.post('/orders/:orderId/refund', validateParams(orderIdSchema), validateBody(refundOrderSchema), refundOrder);

export default router;
