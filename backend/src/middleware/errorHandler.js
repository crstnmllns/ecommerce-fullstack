const internalErrorMessage = 'Error interno del servidor.';

const normalizeError = (err) => {
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'El cuerpo JSON de la solicitud no es válido.' };
  }

  if (err.type === 'entity.too.large' || Number(err.statusCode ?? err.status) === 413) {
    return { status: 413, message: 'El cuerpo de la solicitud excede el tamaño permitido.' };
  }

  if (err.code === 11000) {
    return { status: 409, message: 'Ya existe un registro con esos datos.' };
  }

  if (err.name === 'ValidationError') {
    return { status: 400, message: 'Los datos enviados no son válidos.' };
  }

  if (err.name === 'CastError') {
    return { status: 400, message: 'El identificador o valor enviado no es válido.' };
  }

  if (typeof err.type === 'string' && err.type.startsWith('Stripe')) {
    return { status: 502, message: 'No se pudo completar la solicitud al proveedor de pagos.' };
  }

  const status = Number(err.statusCode ?? err.status);
  if (Number.isInteger(status) && status >= 400 && status <= 599) {
    return {
      status,
      message: status < 500 || err.expose
        ? err.message || internalErrorMessage
        : internalErrorMessage,
      ...(Array.isArray(err.errors) ? { errors: err.errors } : {})
    };
  }

  const isProduction = process.env.NODE_ENV === 'production';
  return {
    status: 500,
    message: isProduction ? internalErrorMessage : err.message || internalErrorMessage
  };
};

export const errorHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  const { status, message, errors } = normalizeError(err);
  if (status >= 500) console.error(err.stack || err);

  return res.status(status).json({
    message,
    ...(errors ? { errors } : {})
  });
};
