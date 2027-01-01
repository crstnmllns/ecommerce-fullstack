import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import paymentRoutes from './routes/payments.js';
import stripeWebhookRoutes from './routes/stripeWebhook.js';
import adminRoutes from './routes/admin.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import { errorHandler } from './middleware/errorHandler.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { HttpError } from './errors/HttpError.js';
import { IMAGE_UPLOAD_JSON_LIMIT, JSON_BODY_LIMIT } from './config/requestLimits.js';
import { config, validateConfig } from './config/config.ts';
import { connectDB, isDatabaseReady } from './config/db.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const app = express();

const defaultAllowedOrigins = [
  'http://localhost:5173',
  'https://e-full-stack.netlify.app'
];

const configuredAllowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

export const allowedOrigins = new Set([
  ...defaultAllowedOrigins,
  ...configuredAllowedOrigins
]);

app.use(securityHeaders);

app.use(cors({
  origin: (origin, callback) => {
    const isNetlifyPreview = process.env.CORS_ALLOW_NETLIFY_PREVIEWS === 'true'
      && /^https:\/\/deploy-preview-\d+--e-full-stack\.netlify\.app$/.test(origin || '');

    if (!origin || allowedOrigins.has(origin) || isNetlifyPreview) {
      callback(null, true);
    } else {
      callback(new HttpError(403, 'Origen no permitido.'));
    }
  },
  credentials: true,
  exposedHeaders: ['X-Export-Total', 'X-Export-Truncated']
}));

// Stripe signs the exact request bytes, so the webhook must run before JSON parsing.
app.use('/api/payments/webhook', stripeWebhookRoutes);
// Image uploads carry base64 content; all other JSON routes keep the smaller limit.
app.use('/api/products/images', express.json({ limit: IMAGE_UPLOAD_JSON_LIMIT }));
app.use(express.json({ limit: JSON_BODY_LIMIT }));

export const createReadinessHandler = (isReady = isDatabaseReady) => (_req, res) => {
  if (!isReady()) {
    return res.status(503).json({ status: 'not_ready', database: 'disconnected' });
  }

  return res.status(200).json({ status: 'ready', database: 'connected' });
};

export const readinessHandler = createReadinessHandler();

app.get('/health/ready', readinessHandler);

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.use((_req, _res, next) => {
  next(new HttpError(404, 'Ruta no encontrada.'));
});

app.use(errorHandler);

export const startServer = async () => {
  validateConfig();
  await connectDB();

  return new Promise((resolve, reject) => {
    const server = app.listen(config.port, () => {
      console.log(`🚀 Server en puerto ${config.port}`);
      resolve(server);
    });

    server.once('error', reject);
  });
};

const isMainModule = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  startServer().catch((error) => {
    console.error(`❌ No se pudo iniciar el backend: ${error.message}`);
    process.exitCode = 1;
  });
}
