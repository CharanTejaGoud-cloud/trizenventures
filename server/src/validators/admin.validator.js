import { z } from "zod";
import { APPLICATION_STATUS } from "../utils/constants.js";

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
