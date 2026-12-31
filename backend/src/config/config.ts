
import dotenv from 'dotenv';
dotenv.config();

import type { AppConfig } from '../types/api.ts';

export const config: AppConfig = {
  port: process.env.PORT === undefined ? 5000 : Number(process.env.PORT),
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  corsAllowedOrigins: process.env.CORS_ALLOWED_ORIGINS,
  storageProvider: (process.env.STORAGE_PROVIDER || 'cloudinary').trim().toLowerCase(),
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER?.trim() || 'ecommerce/products',
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim()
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

  const stripeKeys = ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'];
  const paymentsEnabled = stripeKeys.some((key) => Boolean(environment[key]?.trim()));
  if (paymentsEnabled) {
    const missingStripe = stripeKeys.filter((key) => !environment[key]?.trim());
    if (missingStripe.length > 0) {
      throw new Error(`Los pagos están habilitados pero faltan variables de entorno: ${missingStripe.join(', ')}`);
    }
  }

  const corsOrigins = environment.CORS_ALLOWED_ORIGINS?.trim();
  if (corsOrigins) {
    const invalidOrigins = corsOrigins.split(',').map((origin) => origin.trim()).filter((origin) => {
      if (!origin) return true;
      try {
        const parsed = new URL(origin);
        return !['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin;
      } catch {
        return true;
      }
    });
    if (invalidOrigins.length > 0) {
      throw new Error(`CORS_ALLOWED_ORIGINS contiene orígenes inválidos: ${invalidOrigins.join(', ')}`);
    }
  }

  const allowedStorageProviders = ['cloudinary', 's3', 'memory'];
  const storageProvider = environment.STORAGE_PROVIDER?.trim().toLowerCase();
  if (storageProvider && !allowedStorageProviders.includes(storageProvider)) {
    throw new Error(`STORAGE_PROVIDER debe ser uno de: ${allowedStorageProviders.join(', ')}.`);
  }

  const cloudinaryKeys = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const hasCloudinaryValues = cloudinaryKeys.some((key) => Boolean(environment[key]?.trim()));
  const cloudinaryRequested = storageProvider === 'cloudinary' || hasCloudinaryValues;
  if (cloudinaryRequested) {
    const missingCloudinary = cloudinaryKeys.filter((key) => !environment[key]?.trim());
    if (missingCloudinary.length > 0) {
      throw new Error(`El almacenamiento de imágenes requiere: ${missingCloudinary.join(', ')}.`);
    }
  }
};
