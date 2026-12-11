import mongoose from 'mongoose';
import { config } from './config.js';

export const connectDB = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('✅ MongoDB conectado');
  } catch {
    throw new Error('No se pudo conectar a MongoDB. Verifica MONGO_URI y que la instancia esté disponible.');
  }
};

export const isDatabaseReady = () => mongoose.connection.readyState === 1;
