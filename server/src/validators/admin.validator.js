import { z } from "zod";
import { APPLICATION_STATUS } from "../utils/constants.js";

const SUBMITTED_STATUSES = [
  APPLICATION_STATUS.PENDING,
  APPLICATION_STATUS.APPROVED,
  APPLICATION_STATUS.REJECTED,
];

export const listApplicationsQuerySchema = z.object({
  status: z.preprocess(
    (value) => (value === "" || value === undefined ? undefined : value),
    z
      .enum(SUBMITTED_STATUSES, {
        error: "Status must be pending, approved, or rejected",
      })
      .optional()
  ),
  search: z
    .string()
    .trim()
    .max(100, "Search cannot exceed 100 characters")
    .optional()
    .default(""),
  page: z.coerce
    .number()
    .int("Page must be a whole number")
    .min(1, "Page must be at least 1")
    .default(1),
  limit: z.coerce
    .number()
    .int("Limit must be a whole number")
    .min(1, "Limit must be at least 1")
    .max(50, "Limit cannot exceed 50")
    .default(10),
});

export const reviewApplicationSchema = z
  .object({
    decision: z.enum(
      [APPLICATION_STATUS.APPROVED, APPLICATION_STATUS.REJECTED],
      { error: "Decision must be approved or rejected" }
    ),
    remarks: z
      .string()
      .trim()
      .max(1000, "Remarks cannot exceed 1000 characters")
      .optional()
      .default(""),
  })
  .refine(
    (data) =>
      data.decision !== APPLICATION_STATUS.REJECTED ||
      data.remarks.length > 0,
    {
      message: "Remarks are required when rejecting an application",
      path: ["remarks"],
    }
  );
