import { ZodError } from "zod";
import { ApiError } from "../utils/apiError.js";

// Catch-all for unknown routes.
export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));
};

// Central error handler. Every error passes through here so responses stay consistent.
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors = err.errors;

  // Zod (safety net if validation is used outside the validate middleware)
  if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
  }

  // Invalid JSON body sent by the client
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in request body";
  }

  // MongoDB duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `A record with this ${field} already exists`;
  }

  // Invalid ObjectId in a URL parameter
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  // Mongoose schema validation
  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = "Database validation failed";
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  }

  // Multer file upload limits
  if (err.name === "MulterError") {
    statusCode = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? `${err.field === "document" ? "Document" : "Image"} is too large. Maximum size is 5 MB`
        : err.message;
  }

  // JWT errors that were not caught earlier
  if (["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(err.name)) {
    statusCode = 401;
    message = "Invalid or expired token";
  }

  if (statusCode >= 500) {
    console.error("Unhandled error:", err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};
