// One helper for every successful JSON response keeps the API format consistent.
export const sendSuccess = (
  res,
  { statusCode = 200, message = "Success", data = null }
) => res.status(statusCode).json({ success: true, message, data });
