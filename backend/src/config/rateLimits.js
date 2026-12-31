const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const rateLimitConfig = {
  windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  authMax: parsePositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  checkoutMax: parsePositiveInt(process.env.CHECKOUT_RATE_LIMIT_MAX, 30)
};
