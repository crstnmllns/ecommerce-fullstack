import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import { HttpError } from '../errors/HttpError.js';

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
