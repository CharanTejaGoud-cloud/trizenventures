import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import * as adminService from "../services/admin.service.js";

export const getStats = asyncHandler(async (_req, res) => {
  const stats = await adminService.getStats();

  return sendSuccess(res, {
    message: "Admin statistics fetched",
    data: stats,
  });
});

export const listApplications = asyncHandler(async (req, res) => {
  const result = await adminService.listApplications(
    req.validatedQuery || req.query
  );

  return sendSuccess(res, {
    message: "Applications fetched",
    data: result,
  });
});

export const getApplication = asyncHandler(async (req, res) => {
  const application = await adminService.getApplicationById(req.params.id);

  return sendSuccess(res, {
    message: "Application fetched",
    data: { application },
  });
});

export const reviewApplication = asyncHandler(async (req, res) => {
  const application = await adminService.reviewApplication(
    req.params.id,
    req.user.id,
    req.body
  );

  return sendSuccess(res, {
    message:
      req.body.decision === "approved"
        ? "Application approved"
        : "Application rejected",
    data: { application },
  });
});
