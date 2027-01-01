import express from 'express';
import {
  changePassword,
  confirmEmailVerification,
  confirmPasswordReset,
  getCurrentUser,
  googleLogin,
  login,
  requestEmailVerification,
  requestPasswordReset,
  signup,
  updateProfile
} from '../controllers/authController.js';
import { isAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validateRequest.js';
import { rateLimitConfig } from '../config/rateLimits.js';
import {
  changePasswordSchema,
  emailVerificationConfirmSchema,
  googleAuthSchema,
  loginSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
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
router.post('/verify-email/request', isAuth, authRateLimit, requestEmailVerification);
router.post('/verify-email/confirm', authRateLimit, validateBody(emailVerificationConfirmSchema), confirmEmailVerification);
router.post('/password-reset/request', authRateLimit, validateBody(passwordResetRequestSchema), requestPasswordReset);
router.post('/password-reset/confirm', authRateLimit, validateBody(passwordResetConfirmSchema), confirmPasswordReset);
router.post('/signup', authRateLimit, validateBody(signupSchema), signup);
router.post('/login', authRateLimit, validateBody(loginSchema), login);
router.post('/google', authRateLimit, validateBody(googleAuthSchema), googleLogin);

export default router;
