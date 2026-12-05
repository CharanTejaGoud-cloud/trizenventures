import { ApiError } from "../utils/apiError.js";

// Reusable validation middleware.
// It parses req.body (or another source), strips unknown keys,
// and replaces the source with the parsed data.
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return next(new ApiError(400, "Validation failed", errors));
  }

  req[source] = result.data;
  return next();
};
