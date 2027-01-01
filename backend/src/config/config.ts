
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
  s3Endpoint: process.env.S3_ENDPOINT?.trim(),
  s3Region: process.env.S3_REGION?.trim() || 'auto',
  s3Bucket: process.env.S3_BUCKET?.trim(),
  s3AccessKeyId: process.env.S3_ACCESS_KEY_ID?.trim(),
  s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY?.trim(),
  s3PublicUrl: process.env.S3_PUBLIC_URL?.trim() || undefined,
  s3Folder: process.env.S3_FOLDER?.trim() || 'ecommerce/products',
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim(),
  emailProvider: (process.env.EMAIL_PROVIDER || (process.env.NODE_ENV === 'production' ? 'none' : 'console')).trim().toLowerCase(),
  emailFrom: process.env.EMAIL_FROM?.trim(),
  emailAppUrl: process.env.APP_URL?.trim() || 'http://localhost:5173',
  resendApiKey: process.env.RESEND_API_KEY?.trim()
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
      throw new Error(`El almacenamiento de imǭgenes requiere: ${missingCloudinary.join(', ')}.`);
    }
  }

  const s3Keys = ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'];
  const hasS3Values = s3Keys.some((key) => Boolean(environment[key]?.trim()));
  const s3Requested = storageProvider === 's3' || hasS3Values;
  if (s3Requested) {
    const missingS3 = s3Keys.filter((key) => !environment[key]?.trim());
    if (missingS3.length > 0) {
      throw new Error(`El almacenamiento S3-compatible requiere: ${missingS3.join(', ')}.`);
    }

    for (const key of ['S3_ENDPOINT', 'S3_PUBLIC_URL']) {
      const value = environment[key]?.trim();
      if (!value) continue;
      try {
        const parsed = new URL(value);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
      } catch {
        throw new Error(`${key} debe ser una URL http(s) vǭlida.`);
      }
    }
  }

  const allowedEmailProviders = ['console', 'resend', 'none'];
  const emailProvider = (environment.EMAIL_PROVIDER || '').trim().toLowerCase();
  if (emailProvider && !allowedEmailProviders.includes(emailProvider)) {
    throw new Error(`EMAIL_PROVIDER debe ser uno de: ${allowedEmailProviders.join(', ')}.`);
  }
  if (emailProvider === 'resend') {
    const missingEmail = ['RESEND_API_KEY', 'EMAIL_FROM'].filter((key) => !environment[key]?.trim());
    if (missingEmail.length > 0) {
      throw new Error(`El envío de correos con Resend requiere: ${missingEmail.join(', ')}.`);
    }
  }

  const appUrl = environment.APP_URL?.trim();
  if (appUrl) {
    try {
      const parsed = new URL(appUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
    } catch {
      throw new Error('APP_URL debe ser una URL http(s) válida.');
    }
  }
};
