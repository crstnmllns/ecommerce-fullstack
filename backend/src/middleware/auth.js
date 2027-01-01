import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError } from '../errors/HttpError.js';

export const isAuth = async (req, _res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return next(new HttpError(401, 'Sin token.'));

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return next(new HttpError(401, 'Token inválido.'));
  }

  try {
    const user = await User.findById(decoded.id);
    if (!user) return next(new HttpError(401, 'La sesión ya no es válida.'));
    if ((Number(decoded.tv) || 0) !== (Number(user.tokenVersion) || 0)) {
      return next(new HttpError(401, 'La sesión ya no es válida.'));
    }

    req.user = { ...decoded, role: user.role };
    return next();
  } catch (error) {
    return next(error);
  }
};

export const optionalAuth = (req, _res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return next();

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    req.user = undefined;
  }

  return next();
};

export const isAdmin = async (req, _res, next) => {
  if (!req.user?.id) {
    return next(new HttpError(403, 'Acceso denegado.'));
  }

  try {
    const user = await User.findById(req.user.id);
    if (user?.role !== 'admin') {
      return next(new HttpError(403, 'Acceso denegado.'));
    }

    req.user = { ...req.user, role: user.role };
    return next();
  } catch (error) {
    return next(error);
  }
};
