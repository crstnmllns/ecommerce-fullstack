import Product from '../../models/Product.js';

const inferMimeType = (response, image) => {
  const header = response?.headers?.get?.('content-type');
  if (typeof header === 'string' && header.trim()) return header.split(';')[0].trim();
  if (image?.format) return `image/${image.format}`;
  const match = String(image?.url || '').match(/\.([a-z0-9]+)(?:$|[?#])/i);
  if (match) return `image/${match[1].toLowerCase()}`;
  return 'application/octet-stream';
};

export const migrateProductImages = async ({
  productModel = Product,
  targetAdapter,
  targetProvider = targetAdapter?.provider || 's3',
  targetFolder = 'ecommerce/products',
  fetchImpl = fetch,
  logger = console
} = {}) => {
  if (!targetAdapter?.upload) {
    throw new Error('Se requiere un adaptador de almacenamiento de destino.');
  }

  const products = await productModel.find({ 'images.0': { $exists: true } });
  const stats = {
    productsScanned: products.length,
    productsUpdated: 0,
    imagesScanned: 0,
    imagesMigrated: 0,
    imagesSkipped: 0,
    imagesFailed: 0,
    errors: []
  };

  for (const product of products) {
    const images = Array.isArray(product.images) ? product.images.map((image) => ({ ...image })) : [];
    let changed = false;

    for (let index = 0; index < images.length; index += 1) {
      const image = images[index];
      stats.imagesScanned += 1;
      if (!image?.url) {
        stats.imagesSkipped += 1;
        continue;
      }
      if (image.provider === targetProvider && image.key) {
        stats.imagesSkipped += 1;
        continue;
      }

      try {
        const response = await fetchImpl(image.url);
        if (!response || response.ok === false) {
          throw new Error(`No se pudo descargar la imagen (HTTP ${response?.status ?? 'error'}).`);
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.length) throw new Error('La imagen de origen está vacía.');

        const uploaded = await targetAdapter.upload({
          buffer,
          mimeType: inferMimeType(response, image),
          fileName: String(image.key || image.url).split('/').pop() || `image-${index}`,
          folder: targetFolder
        });
        if (!uploaded?.key || !uploaded?.url) {
          throw new Error('El almacenamiento de destino devolvió una respuesta incompleta.');
        }
        if (typeof targetAdapter.verify === 'function') {
          const verified = await targetAdapter.verify({ key: uploaded.key, url: uploaded.url });
          if (!verified) throw new Error('No se pudo verificar la copia en el almacenamiento de destino.');
        }

        images[index] = {
          ...image,
          provider: targetProvider,
          key: uploaded.key,
          url: uploaded.url,
          bytes: uploaded.bytes ?? image.bytes,
          format: uploaded.format ?? image.format
        };
        changed = true;
        stats.imagesMigrated += 1;
      } catch (error) {
        stats.imagesFailed += 1;
        const message = String(error?.message || error).slice(0, 300);
        stats.errors.push({
          productId: String(product._id),
          key: image.key || null,
          url: image.url,
          message
        });
        logger?.warn?.(`No se pudo migrar ${image.url}: ${message}`);
      }
    }

    if (changed) {
      await productModel.updateOne(
        { _id: product._id },
        {
          $set: {
            images,
            imageURL: images[0]?.url || product.imageURL || ''
          }
        }
      );
      stats.productsUpdated += 1;
    }
  }

  return stats;
};
