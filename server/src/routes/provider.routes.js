import { Router } from "express";
import {
  getMe,
  updateProfile,
  uploadPhoto,
  uploadDocument,
  deleteDocument,
  submitApplication,
  getStatus,
} from "../controllers/provider.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  uploadProfilePhoto,
  uploadVerificationDocument,
} from "../middleware/upload.js";
import {
  updateProfileSchema,
  uploadDocumentSchema,
} from "../validators/provider.validator.js";
import { ROLES } from "../utils/constants.js";

const router = Router();

// Every provider route requires a valid provider token.
router.use(protect, authorize(ROLES.PROVIDER));

router.get("/me", getMe);
router.put("/profile", validate(updateProfileSchema), updateProfile);
router.post("/photo", uploadProfilePhoto, uploadPhoto);
router.post(
  "/documents",
  uploadVerificationDocument,
  validate(uploadDocumentSchema),
  uploadDocument
);
router.delete("/documents/:documentId", deleteDocument);
router.post("/submit", submitApplication);
router.get("/status", getStatus);

export default router;
