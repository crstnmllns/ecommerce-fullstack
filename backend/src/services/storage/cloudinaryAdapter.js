import crypto from 'node:crypto';
import { HttpError } from '../../errors/HttpError.js';

const signParams = (params, apiSecret) => {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${payload}${apiSecret}`).digest('hex');
};

const parseResponse = async (response, action) => {
  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error?.message || `Cloudinary rechazó la operación de ${action}.`;
    throw new HttpError(502, message, { expose: true });
  }

  return data;
};

export const createCloudinaryAdapter = ({
  cloudName,
  apiKey,
  apiSecret,
  folder = 'ecommerce/products',
  fetchImpl = fetch,
  now = () => Math.floor(Date.now() / 1000)
} = {}) => {
  const isConfigured = Boolean(cloudName && apiKey && apiSecret);
  const baseUrl = () => `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}`;

  const assertConfigured = () => {
    if (!isConfigured) {
      throw new HttpError(
        503,
        'El almacenamiento de imágenes no está configurado. Define CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET.',
        { expose: true }
      );
    }
  };

  return {
    provider: 'cloudinary',
    isConfigured,
    async upload({ buffer, mimeType, fileName, folder: targetFolder } = {}) {
      assertConfigured();
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new HttpError(400, 'El archivo de imagen está vacío.');
      }

      const timestamp = now();
      const uploadFolder = targetFolder || folder;
      const params = { folder: uploadFolder, timestamp };
      const signature = signParams(params, apiSecret);
      const form = new FormData();
      form.append('file', new Blob([buffer], { type: mimeType }), fileName || 'image');
      form.append('api_key', apiKey);
      form.append('timestamp', String(timestamp));
      form.append('folder', uploadFolder);
      form.append('signature', signature);

      const response = await fetchImpl(`${baseUrl()}/image/upload`, {
        method: 'POST',
        body: form
      });
      const data = await parseResponse(response, 'subida');
      if (!data?.public_id || !data?.secure_url) {
        throw new HttpError(502, 'Cloudinary devolvió una respuesta incompleta.', { expose: true });
      }

      return {
        provider: 'cloudinary',
        key: data.public_id,
        url: data.secure_url,
        width: Number.isFinite(Number(data.width)) ? Number(data.width) : undefined,
        height: Number.isFinite(Number(data.height)) ? Number(data.height) : undefined,
        format: data.format || undefined,
        bytes: Number.isFinite(Number(data.bytes)) ? Number(data.bytes) : buffer.length
      };
    },
    async delete({ key } = {}) {
      assertConfigured();
      if (!key) throw new HttpError(400, 'La imagen no tiene una clave de almacenamiento.');

      const timestamp = now();
      const params = { public_id: key, timestamp };
      const signature = signParams(params, apiSecret);
      const body = new URLSearchParams({
        public_id: key,
        timestamp: String(timestamp),
        api_key: apiKey,
        signature
      });

      const response = await fetchImpl(`${baseUrl()}/image/destroy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });
      const data = await parseResponse(response, 'eliminación');
      return data?.result === 'ok' || data?.result === 'not found';
    }
  };
};
