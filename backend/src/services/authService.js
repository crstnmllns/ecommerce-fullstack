import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import { HttpError } from '../errors/HttpError.js';

const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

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

  const token = jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: '2h' });

  return {
    token,
    user: toPublicUser(user)
  };
};
