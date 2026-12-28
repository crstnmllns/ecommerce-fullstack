import { HttpError } from '../errors/HttpError.js';

const validationError = (error) => new HttpError(
  400,
  'La solicitud contiene datos inválidos.',
  {
    errors: error.issues.map(({ path, message }) => ({
      field: path.join('.'),
      message
    }))
  }
);

export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return next(validationError(result.error));

  req.body = result.data;
  return next();
};

export const validateParams = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) return next(validationError(result.error));

  req.params = result.data;
  return next();
};

export const validateQuery = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) return next(validationError(result.error));

  req.validatedQuery = result.data;
  return next();
};
