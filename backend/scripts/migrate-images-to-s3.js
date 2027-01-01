import mongoose from 'mongoose';
import Product from '../src/models/Product.js';
import { config } from '../src/config/config.ts';
import { createS3Adapter } from '../src/services/storage/s3Adapter.js';
import { migrateProductImages } from '../src/services/storage/migrationService.js';

if (!config.mongoUri?.trim()) {
  console.error('Falta MONGO_URI en backend/.env.');
  process.exitCode = 1;
} else {
  const targetAdapter = createS3Adapter({
    endpoint: config.s3Endpoint,
    region: config.s3Region,
    bucket: config.s3Bucket,
    accessKeyId: config.s3AccessKeyId,
    secretAccessKey: config.s3SecretAccessKey,
    publicUrl: config.s3PublicUrl,
    folder: config.s3Folder
  });

  if (!targetAdapter.isConfigured) {
    console.error('Falta configurar S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID y S3_SECRET_ACCESS_KEY.');
    process.exitCode = 1;
  } else {
    try {
      await mongoose.connect(config.mongoUri);
      const result = await migrateProductImages({
        productModel: Product,
        targetAdapter,
        targetFolder: config.s3Folder
      });
      console.log(
        `Migración finalizada: ${result.imagesMigrated} imágenes migradas, `
        + `${result.imagesSkipped} omitidas, ${result.imagesFailed} fallidas.`
      );
      if (result.imagesFailed > 0) {
        for (const error of result.errors) {
          console.error(`Pedido/producto ${error.productId}: ${error.message}`);
        }
        process.exitCode = 1;
      }
    } catch {
      console.error('No se pudo completar la migración. Verifica MongoDB, S3 y las URLs de origen.');
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  }
}
