import express from 'express';
import {
  changePassword,
  getCurrentUser,
  login,
  signup,
  updateProfile
} from '../controllers/authController.js';
import { isAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validateRequest.js';
import { rateLimitConfig } from '../config/rateLimits.js';
import {
  changePasswordSchema,
  loginSchema,
  profileUpdateSchema,
  signupSchema
} from '../validators/requestSchemas.js';

const router = express.Router();
const authRateLimit = createRateLimiter({
  windowMs: rateLimitConfig.windowMs,
  max: rateLimitConfig.authMax
});

router.get('/me', isAuth, getCurrentUser);
router.patch('/profile', isAuth, validateBody(profileUpdateSchema), updateProfile);
router.post('/change-password', isAuth, authRateLimit, validateBody(changePasswordSchema), changePassword);
router.post('/signup', authRateLimit, validateBody(signupSchema), signup);
router.post('/login', authRateLimit, validateBody(loginSchema), login);

export default router;
