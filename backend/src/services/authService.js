import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import { HttpError } from '../errors/HttpError.js';
import { emailService } from './emailService.js';
import { createOpaqueToken, hashOpaqueToken } from './tokenService.js';

export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const GENERIC_EMAIL_VERIFICATION_MESSAGE = 'Si tu correo requiere verificación, enviaremos un enlace a tu email.';
const GENERIC_PASSWORD_RESET_MESSAGE = 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.';

export const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

export const issueToken = (user) => jwt.sign(
  { id: user._id, role: user.role, tv: user.tokenVersion || 0 },
  config.jwtSecret,
  { expiresIn: '2h' }
);

export const signupService = async ({ name, email, password }) => {
  const user = new User({ name, email: email.trim().toLowerCase(), password, role: 'user' });
  await user.save();
};

export const getCurrentUserService = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, 'La sesión ya no es válida.');

  return toPublicUser(user);
};

export const loginService = async ({ email, password }) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await user.comparePwd(password))) {
    throw new HttpError(400, 'Credenciales inválidas.');
  }

  return {
    token: issueToken(user),
    user: toPublicUser(user)
  };
};

export const updateProfileService = async (userId, { name }) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { name } },
    { new: true, runValidators: true }
  );
  if (!user) throw new HttpError(401, 'La sesión ya no es válida.');

  return toPublicUser(user);
};

export const requestEmailVerificationService = async (
  userId,
  { now = new Date(), userModel = User, mailer = emailService } = {}
) => {
  const user = await userModel.findById(userId);
  if (!user) throw new HttpError(401, 'La sesión ya no es válida.');
  if (user.emailVerified) return { message: GENERIC_EMAIL_VERIFICATION_MESSAGE };

  const token = createOpaqueToken();
  user.emailVerificationTokenHash = hashOpaqueToken(token);
  user.emailVerificationExpiresAt = new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS);
  await user.save();
  try {
    await mailer.sendVerification({ to: user.email, token });
  } catch {
    throw new HttpError(503, 'No se pudo enviar el correo de verificación. Inténtalo nuevamente.');
  }

  return { message: GENERIC_EMAIL_VERIFICATION_MESSAGE };
};

export const confirmEmailVerificationService = async (
  token,
  { now = new Date(), userModel = User } = {}
) => {
  const user = await userModel.findOne({
    emailVerificationTokenHash: hashOpaqueToken(token),
    emailVerificationExpiresAt: { $gt: now }
  });
  if (!user) throw new HttpError(400, 'El enlace de verificación es inválido o ha expirado.');

  user.emailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();
  return { message: 'Correo verificado correctamente.' };
};

export const requestPasswordResetService = async (
  { email },
  { now = new Date(), userModel = User, mailer = emailService } = {}
) => {
  const user = await userModel.findOne({ email: email.trim().toLowerCase() });
  if (user) {
    const token = createOpaqueToken();
    user.passwordResetTokenHash = hashOpaqueToken(token);
    user.passwordResetExpiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);
    await user.save();
    try {
      await mailer.sendPasswordReset({ to: user.email, token });
    } catch {
      // La respuesta debe seguir siendo genérica para no revelar el estado de la cuenta.
    }
  }

  return { message: GENERIC_PASSWORD_RESET_MESSAGE };
};

export const confirmPasswordResetService = async (
  { token, newPassword },
  { now = new Date(), userModel = User } = {}
) => {
  const user = await userModel.findOne({
    passwordResetTokenHash: hashOpaqueToken(token),
    passwordResetExpiresAt: { $gt: now }
  });
  if (!user) throw new HttpError(400, 'El enlace de recuperación es inválido o ha expirado.');

  user.password = newPassword;
  user.tokenVersion = (Number(user.tokenVersion) || 0) + 1;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  return { message: 'Contraseña actualizada. Inicia sesión nuevamente.' };
};

export const changePasswordService = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, 'La sesión ya no es válida.');
  if (!user.password || !(await user.comparePwd(currentPassword))) {
    throw new HttpError(400, 'La contraseña actual no es correcta.');
  }

  user.password = newPassword;
  user.tokenVersion = (Number(user.tokenVersion) || 0) + 1;
  await user.save();

  return {
    message: 'Contraseña actualizada.',
    token: issueToken(user),
    user: toPublicUser(user)
  };
};
