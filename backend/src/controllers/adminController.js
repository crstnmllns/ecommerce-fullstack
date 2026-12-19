import {
  exportAdminOrdersCsv,
  getAdminCustomerStats,
  getAdminOrders,
  getAdminPayments,
  getAdminProductPerformance,
  getAdminSummary
} from '../services/adminService.js';
import { syncHistoricalStripeData } from '../services/stripeSyncService.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const summary = await getAdminSummary(req.query);
    res.json(summary);
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const result = await getAdminOrders(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getCustomers = async (req, res, next) => {
  try {
    const result = await getAdminCustomerStats(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getProducts = async (req, res, next) => {
  try {
    const result = await getAdminProductPerformance(req.query);
    res.json({ products: result });
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const result = await getAdminPayments(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const exportOrders = async (req, res, next) => {
  try {
    const csv = await exportAdminOrdersCsv(req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
    res.send(`\ufeff${csv}`);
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
