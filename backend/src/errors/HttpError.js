export class HttpError extends Error {
  constructor(status, message, { errors, expose = status < 500 } = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.expose = expose;
    if (errors) this.errors = errors;
  }
}
