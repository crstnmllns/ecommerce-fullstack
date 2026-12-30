export const createRateLimiter = ({ windowMs, max, now = () => Date.now() }) => {
  const hits = new Map();

  const pruneExpired = (current) => {
    for (const [key, entry] of hits) {
      if (current - entry.start >= windowMs) hits.delete(key);
    }
  };

  return (req, res, next) => {
    const current = now();
    if (hits.size > 1000) pruneExpired(current);

    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const existing = hits.get(key);
    const entry = !existing || current - existing.start >= windowMs
      ? { start: current, count: 0 }
      : existing;

    entry.count += 1;
    hits.set(key, entry);

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.start + windowMs - current) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({ message: 'Demasiadas solicitudes. Intenta nuevamente más tarde.' });
    }

    return next();
  };
};
