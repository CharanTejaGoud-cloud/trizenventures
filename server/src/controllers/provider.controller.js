import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import * as providerService from "../services/provider.service.js";

export const getMe = asyncHandler(async (req, res) => {
  const profile = await providerService.getMyProfile(req.user.id);

  return sendSuccess(res, {
    message: "Provider profile fetched",
    data: { profile },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await providerService.updateProfile(req.user.id, req.body);

  return sendSuccess(res, {
    message: "Profile updated successfully",
    data: { profile },
  });
});

export const uploadPhoto = asyncHandler(async (req, res) => {
  const profile = await providerService.saveProfilePhoto(
    req.user.id,
    req.file
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: "Profile photo uploaded successfully",
    data: { profile },
  });
});

export const uploadDocument = asyncHandler(async (req, res) => {
  const profile = await providerService.saveVerificationDocument(
    req.user.id,
    req.file,
    req.body.docType
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: "Verification document uploaded successfully",
    data: { profile },
  });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const profile = await providerService.deleteVerificationDocument(
    req.user.id,
    req.params.documentId
  );

  return sendSuccess(res, {
    message: "Verification document deleted",
    data: { profile },
  });
});

export const submitApplication = asyncHandler(async (req, res) => {
  const profile = await providerService.submitApplication(req.user.id);

  return sendSuccess(res, {
    message: "Application submitted for review",
    data: { profile },
  });
});

export const getStatus = asyncHandler(async (req, res) => {
  const status = await providerService.getApplicationStatus(req.user.id);

  return sendSuccess(res, {
    message: "Application status fetched",
    data: status,
  });
});
