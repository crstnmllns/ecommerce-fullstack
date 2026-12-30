import jwt from 'jsonwebtoken';
import { HttpError } from '../errors/HttpError.js';

export const isAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return next(new HttpError(401, 'Sin token.'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    next(new HttpError(401, 'Token inválido.'));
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

export const isAdmin = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    return next(new HttpError(403, 'Acceso denegado.'));
  }

  return next();
};
