import express from 'express';
import { getCurrentUser, login, signup } from '../controllers/authController.js';
import { isAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validateRequest.js';
import { loginSchema, signupSchema } from '../validators/requestSchemas.js';

const router = express.Router();

router.get('/me', isAuth, getCurrentUser);
router.post('/signup', validateBody(signupSchema), signup);
router.post('/login', validateBody(loginSchema), login);

export default router;
