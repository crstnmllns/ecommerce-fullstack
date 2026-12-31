import {
  exportAdminOrdersCsv,
  getAdminCustomerStats,
  getAdminOrders,
  getAdminPayments,
  getAdminProductPerformance,
  getAdminSummary
} from '../services/adminService.js';
import { syncHistoricalStripeData } from '../services/stripeSyncService.js';
import {
  getReconciliationOverview,
  reconcileOrderPayment,
  refundOrderPayment,
  resolveInventoryConflict
} from '../services/paymentReconciliationService.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const summary = await getAdminSummary(req.validatedQuery);
    res.json(summary);
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const result = await getAdminOrders(req.validatedQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getCustomers = async (req, res, next) => {
  try {
    const result = await getAdminCustomerStats(req.validatedQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getProducts = async (req, res, next) => {
  try {
    const result = await getAdminProductPerformance(req.validatedQuery);
    res.json({ products: result });
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const result = await getAdminPayments(req.validatedQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const exportOrders = async (req, res, next) => {
  try {
    const { csv, total, exported, truncated } = await exportAdminOrdersCsv(req.validatedQuery);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
    res.setHeader('X-Export-Total', String(total));
    res.setHeader('X-Export-Truncated', String(truncated));
    res.send(`\ufeff${csv}${truncated ? `\n"Aviso","Exportación limitada a ${exported} de ${total} órdenes."` : ''}`);
  } catch (error) {
    next(error);
  }
};

export const syncStripeHistory = async (_req, res, next) => {
  try {
    const result = await syncHistoricalStripeData();
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getStripeReconciliation = async (_req, res, next) => {
  try {
    const result = await getReconciliationOverview();
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const reconcileStripeOrder = async (req, res, next) => {
  try {
    const result = await reconcileOrderPayment(req.params.orderId);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const resolveOrderInventory = async (req, res, next) => {
  try {
    const result = await resolveInventoryConflict(req.params.orderId);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const refundOrder = async (req, res, next) => {
  try {
    const result = await refundOrderPayment(req.params.orderId, req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
};
