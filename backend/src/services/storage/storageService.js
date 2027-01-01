import { config } from '../../config/config.js';
import { HttpError } from '../../errors/HttpError.js';
import { createCloudinaryAdapter } from './cloudinaryAdapter.js';
import { createMemoryStorageAdapter } from './memoryAdapter.js';
import { createS3Adapter } from './s3Adapter.js';

let currentService;

export const createStorageService = ({
  provider = 'cloudinary',
  adapters = {},
  defaultAdapter
} = {}) => {
  const registry = { ...adapters };
  if (defaultAdapter) registry[defaultAdapter.provider || provider] = defaultAdapter;

  const getAdapter = (requestedProvider = provider) => {
    const adapter = registry[requestedProvider];
    if (!adapter) {
      throw new HttpError(503, `El proveedor de almacenamiento "${requestedProvider}" no está disponible.`, { expose: true });
    }
    return adapter;
  };

  const defaultStorage = getAdapter(provider);
  return {
    provider,
    get isConfigured() {
      return defaultStorage.isConfigured !== false;
    },
    async upload(file) {
      return getAdapter(provider).upload(file);
    },
    async delete({ provider: imageProvider, key } = {}) {
      return getAdapter(imageProvider || provider).delete({ key });
    }
  };
};

export const getStorageService = () => {
  if (!currentService) {
    const provider = config.storageProvider || 'cloudinary';
    if (provider === 'cloudinary') {
      currentService = createStorageService({
        provider,
        defaultAdapter: createCloudinaryAdapter({
          cloudName: config.cloudinaryCloudName,
          apiKey: config.cloudinaryApiKey,
          apiSecret: config.cloudinaryApiSecret,
          folder: config.cloudinaryFolder
        })
      });
    } else if (provider === 's3') {
      currentService = createStorageService({
        provider,
        defaultAdapter: createS3Adapter({
          endpoint: config.s3Endpoint,
          region: config.s3Region,
          bucket: config.s3Bucket,
          accessKeyId: config.s3AccessKeyId,
          secretAccessKey: config.s3SecretAccessKey,
          publicUrl: config.s3PublicUrl,
          folder: config.s3Folder
        })
      });
    } else if (provider === 'memory') {
      currentService = createStorageService({
        provider,
        defaultAdapter: createMemoryStorageAdapter()
      });
    } else {
      currentService = createStorageService({ provider });
    }
  }

  return currentService;
};

export const resetStorageService = () => {
  currentService = null;
};
