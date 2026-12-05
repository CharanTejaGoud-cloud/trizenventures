import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import User from "../models/user.model.js";

// Verifies the JWT and attaches a minimal user object to the request.
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new ApiError(401, "Please log in to access this resource");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired token. Please log in again.");
  }

  // Confirm the account still exists (it may have been deleted after the token was issued).
  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, "The account for this token no longer exists");
  }

  req.user = {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  };

  return next();
});

// Role-based access control. Always use after protect().
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, "Authentication is required"));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, "You do not have permission to perform this action")
    );
  }

  return next();
};
