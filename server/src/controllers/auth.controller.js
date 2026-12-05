import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import * as authService from "../services/auth.service.js";

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerProvider(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Registration successful",
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);

  return sendSuccess(res, {
    message: "Login successful",
    data: result,
  });
});

export const me = asyncHandler(async (req, res) => {
  const result = await authService.getCurrentUser(req.user.id);

  return sendSuccess(res, {
    message: "Current user fetched",
    data: result,
  });
});
