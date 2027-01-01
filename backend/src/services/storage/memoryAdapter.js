import crypto from 'node:crypto';

export const createMemoryStorageAdapter = () => {
  const items = new Map();

  return {
    provider: 'memory',
    isConfigured: true,
    items,
    async upload({ buffer, fileName = 'image', folder = 'memory' } = {}) {
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error('El archivo de imagen está vacío.');
      }
      const key = `${folder}/${crypto.randomUUID()}-${fileName}`;
      const url = `https://memory.local/${encodeURIComponent(key)}`;
      items.set(key, { buffer, url, fileName });
      return { provider: 'memory', key, url, bytes: buffer.length };
    },
    async delete({ key } = {}) {
      return items.delete(key);
    }
  };
};
