import {
  changePasswordService,
  confirmEmailVerificationService,
  confirmPasswordResetService,
  getCurrentUserService,
  loginService,
  requestEmailVerificationService,
  requestPasswordResetService,
  signupService,
  updateProfileService
} from '../services/authService.js';
import { googleLoginService } from '../services/googleAuthService.js';

export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await getCurrentUserService(req.user.id);
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

export const signup = async (req, res, next) => {
  try {
    await signupService(req.body);
    res.status(201).json({ msg: 'Usuario creado' });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { token, user } = await loginService(req.body);
    res.json({ token, user });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await updateProfileService(req.user.id, req.body);
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

export const googleLogin = async (req, res, next) => {
  try {
    const { token, user } = await googleLoginService(req.body.credential);
    res.json({ token, user });
  } catch (error) {
    next(error);
  }
};

export const requestEmailVerification = async (req, res, next) => {
  try {
    res.json(await requestEmailVerificationService(req.user.id));
  } catch (error) {
    next(error);
  }
};

export const confirmEmailVerification = async (req, res, next) => {
  try {
    res.json(await confirmEmailVerificationService(req.body.token));
  } catch (error) {
    next(error);
  }
};

export const requestPasswordReset = async (req, res, next) => {
  try {
    res.json(await requestPasswordResetService(req.body));
  } catch (error) {
    next(error);
  }
};

export const confirmPasswordReset = async (req, res, next) => {
  try {
    res.json(await confirmPasswordResetService(req.body));
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const result = await changePasswordService(req.user.id, req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
};