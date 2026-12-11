const sendValidationError = (res, error) => res.status(400).json({
  message: 'La solicitud contiene datos inválidos.',
  errors: error.issues.map(({ path, message }) => ({
    field: path.join('.'),
    message
  }))
});

export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return sendValidationError(res, result.error);

  req.body = result.data;
  return next();
};

export const validateParams = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) return sendValidationError(res, result.error);

  req.params = result.data;
  return next();
};
