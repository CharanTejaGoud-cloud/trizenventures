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

  // Express 5 exposes req.query as a getter, so validated query data is stored
  // separately. Body validation can still replace req.body directly.
  if (source === "query") {
    req.validatedQuery = result.data;
  } else {
    req[source] = result.data;
  }

  return next();
};
