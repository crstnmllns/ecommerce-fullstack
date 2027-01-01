import crypto from 'node:crypto';
import { HttpError } from '../../errors/HttpError.js';

const sha256Hex = (value) => crypto.createHash('sha256').update(value).digest('hex');

const hmac = (key, value) => crypto.createHmac('sha256', key).update(value).digest();

const encodeRfc3986 = (value) => encodeURIComponent(value)
  .replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);

const canonicalQueryString = (searchParams) => Array.from(searchParams.entries())
  .map(([key, value]) => [encodeRfc3986(key), encodeRfc3986(value)])
  .sort(([keyA, valueA], [keyB, valueB]) => keyA.localeCompare(keyB) || valueA.localeCompare(valueB))
  .map(([key, value]) => `${key}=${value}`)
  .join('&');

const formatAmzDate = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  const iso = date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return iso;
};

export const createSignedHeaders = ({
  method = 'GET',
  url,
  headers = {},
  payload = Buffer.alloc(0),
  region = 'auto',
  service = 's3',
  accessKeyId,
  secretAccessKey,
  now = new Date()
}) => {
  const target = new URL(url);
  const amzDate = formatAmzDate(now);
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(payload);
  const mergedHeaders = {
    ...headers,
    host: target.host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate
  };
  const normalizedHeaders = Object.fromEntries(
    Object.entries(mergedHeaders)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [
        key.toLowerCase(),
        String(value).trim().replace(/\s+/g, ' ')
      ])
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
  );
  const signedHeaderNames = Object.keys(normalizedHeaders);
  const signedHeaders = signedHeaderNames.join(';');
  const canonicalHeaders = signedHeaderNames
    .map((key) => `${key}:${normalizedHeaders[key]}\n`)
    .join('');
  const canonicalRequest = [
    method.toUpperCase(),
    target.pathname || '/',
    canonicalQueryString(target.searchParams),
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');
  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    sha256Hex(canonicalRequest)
  ].join('\n');
  const signingKey = hmac(
    hmac(
      hmac(
        hmac(`AWS4${secretAccessKey}`, dateStamp),
        region
      ),
      service
    ),
    'aws4_request'
  );
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  return {
    ...headers,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  };
};

const encodeObjectKey = (key) => String(key)
  .split('/')
  .map((segment) => encodeURIComponent(segment))
  .join('/');

const normalizeFolder = (folder) => String(folder || 'ecommerce/products').replace(/^\/+|\/+$/g, '');

const sanitizeFileName = (fileName) => {
  const baseName = String(fileName || 'image').split(/[\\/]/).pop() || 'image';
  return baseName.replace(/[^\w.-]+/g, '-');
};

export const createS3Adapter = ({
  endpoint,
  region = 'auto',
  bucket,
  accessKeyId,
  secretAccessKey,
  publicUrl,
  folder = 'ecommerce/products',
  fetchImpl = fetch,
  now = () => new Date()
} = {}) => {
  const normalizedEndpoint = endpoint?.trim().replace(/\/+$/, '');
  const normalizedBucket = bucket?.trim();
  const isConfigured = Boolean(
    normalizedEndpoint && normalizedBucket && accessKeyId && secretAccessKey
  );

  const assertConfigured = () => {
    if (!isConfigured) {
      throw new HttpError(
        503,
        'El almacenamiento S3 no está configurado. Define S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID y S3_SECRET_ACCESS_KEY.',
        { expose: true }
      );
    }
  };

  const objectUrl = (key) => {
    const base = new URL(normalizedEndpoint);
    const basePath = base.pathname.replace(/\/+$/, '');
    return `${base.origin}${basePath}/${encodeURIComponent(normalizedBucket)}/${encodeObjectKey(key)}`;
  };

  const publicObjectUrl = (key) => {
    const base = (publicUrl?.trim() || `${new URL(normalizedEndpoint).origin}${new URL(normalizedEndpoint).pathname.replace(/\/+$/, '')}/${encodeURIComponent(normalizedBucket)}`)
      .replace(/\/+$/, '');
    return `${base}/${encodeObjectKey(key)}`;
  };

  const signedRequest = ({ method, url, headers = {}, payload = Buffer.alloc(0) }) => {
    const signedHeaders = createSignedHeaders({
      method,
      url,
      headers,
      payload,
      region,
      service: 's3',
      accessKeyId,
      secretAccessKey,
      now: now()
    });
    return { method, headers: signedHeaders };
  };

  return {
    provider: 's3',
    isConfigured,
    async upload({ buffer, mimeType = 'application/octet-stream', fileName = 'image', folder: targetFolder } = {}) {
      assertConfigured();
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new HttpError(400, 'El archivo de imagen está vacío.');
      }

      const key = `${normalizeFolder(targetFolder || folder)}/${crypto.randomUUID()}-${sanitizeFileName(fileName)}`;
      const url = objectUrl(key);
      const request = signedRequest({
        method: 'PUT',
        url,
        headers: { 'Content-Type': mimeType },
        payload: buffer
      });
      const response = await fetchImpl(url, { ...request, body: buffer });
      if (!response?.ok) {
        throw new HttpError(502, 'El almacenamiento S3 rechazó la subida de la imagen.', { expose: true });
      }

      const format = typeof mimeType === 'string' && mimeType.includes('/')
        ? mimeType.split('/')[1]
        : undefined;
      return {
        provider: 's3',
        key,
        url: publicObjectUrl(key),
        format,
        bytes: buffer.length
      };
    },
    async verify({ key } = {}) {
      assertConfigured();
      if (!key) throw new HttpError(400, 'La imagen no tiene una clave de almacenamiento.');
      const url = objectUrl(key);
      const request = signedRequest({ method: 'HEAD', url });
      const response = await fetchImpl(url, request);
      return Boolean(response?.ok);
    },
    async delete({ key } = {}) {
      assertConfigured();
      if (!key) throw new HttpError(400, 'La imagen no tiene una clave de almacenamiento.');
      const url = objectUrl(key);
      const request = signedRequest({ method: 'DELETE', url });
      const response = await fetchImpl(url, request);
      if (response?.ok || response?.status === 404) return true;
      throw new HttpError(502, 'El almacenamiento S3 rechazó la eliminación de la imagen.', { expose: true });
    }
  };
};
