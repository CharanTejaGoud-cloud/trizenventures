// Custom error class used by services and middleware.
// The central error handler reads statusCode and turns it into a JSON response.
export class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
    if (errors) this.errors = errors;
    Error.captureStackTrace?.(this, ApiError);
  }
}
