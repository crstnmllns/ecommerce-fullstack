import { config } from '../../config/config.js';
import { HttpError } from '../../errors/HttpError.js';
import { createCloudinaryAdapter } from './cloudinaryAdapter.js';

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
    } else {
      currentService = createStorageService({ provider });
    }
  }

  return currentService;
};

export const resetStorageService = () => {
  currentService = null;
};
