// Express 5 forwards rejected promises automatically, but this wrapper makes
// the intent explicit and keeps controllers clean.
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
