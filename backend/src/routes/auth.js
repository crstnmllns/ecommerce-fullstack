import express from 'express';
import { getCurrentUser, login, signup } from '../controllers/authController.js';
import { isAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validateRequest.js';
import { rateLimitConfig } from '../config/rateLimits.js';
import { loginSchema, signupSchema } from '../validators/requestSchemas.js';

const router = express.Router();
const authRateLimit = createRateLimiter({
  windowMs: rateLimitConfig.windowMs,
  max: rateLimitConfig.authMax
});

router.get('/me', isAuth, getCurrentUser);
router.post('/signup', authRateLimit, validateBody(signupSchema), signup);
router.post('/login', authRateLimit, validateBody(loginSchema), login);

export default router;
