import { Router } from "express";
import {
  getStats,
  listApplications,
  getApplication,
  reviewApplication,
} from "../controllers/admin.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  listApplicationsQuerySchema,
  reviewApplicationSchema,
} from "../validators/admin.validator.js";
import { ROLES } from "../utils/constants.js";

const router = Router();

// Admin routes are never reachable with a provider token.
router.use(protect, authorize(ROLES.ADMIN));

router.get("/stats", getStats);
router.get(
  "/applications",
  validate(listApplicationsQuerySchema, "query"),
  listApplications
);
router.get("/applications/:id", getApplication);
router.patch(
  "/applications/:id/review",
  validate(reviewApplicationSchema),
  reviewApplication
);

export default router;
