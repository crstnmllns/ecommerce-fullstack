import express from 'express';
import { login, signup } from '../controllers/authController.js';
import { validateBody } from '../middleware/validateRequest.js';
import { loginSchema, signupSchema } from '../validators/requestSchemas.js';

const router = express.Router();

router.post('/signup', validateBody(signupSchema), signup);
router.post('/login', validateBody(loginSchema), login);

export default router;
