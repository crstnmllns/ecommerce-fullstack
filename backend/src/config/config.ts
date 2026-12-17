
import dotenv from 'dotenv';
dotenv.config();

import type { AppConfig } from '../types/api.ts';

export const config: AppConfig = {
  port: process.env.PORT === undefined ? 5000 : Number(process.env.PORT),
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  corsAllowedOrigins: process.env.CORS_ALLOWED_ORIGINS
};

export const validateConfig = (environment = process.env) => {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter(
    (key) => !environment[key]?.trim()
  );

  if (missing.length > 0) {
    throw new Error(`Faltan variables de entorno obligatorias: ${missing.join(', ')}`);
  }

  const port = environment.PORT === undefined ? 5000 : Number(environment.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT debe ser un número entero entre 1 y 65535.');
  }
};
