import { z } from "zod";
import { DOCUMENT_TYPES, SERVICE_CATEGORIES } from "../utils/constants.js";

const isUnique = (values) => {
  const normalized = values.map((value) => value.toLowerCase());
  return new Set(normalized).size === normalized.length;
};

const locationSchema = z.object({
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(60, "City cannot exceed 60 characters"),
  area: z
    .string()
    .trim()
    .min(2, "Area must be at least 2 characters")
    .max(100, "Area cannot exceed 100 characters"),
  state: z
    .string()
    .trim()
    .min(2, "State must be at least 2 characters")
    .max(60, "State cannot exceed 60 characters"),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Pincode must be exactly 6 digits"),
});

export const updateProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[1-9]\d{7,14}$/,
      "Enter a valid phone number with 8-15 digits"
    ),
  serviceCategories: z
    .array(z.enum(SERVICE_CATEGORIES))
    .min(1, "Select at least one service category")
    .max(5, "Select at most 5 service categories")
    .refine(isUnique, { message: "Service categories must be unique" }),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(2, "Each skill must be at least 2 characters")
        .max(50, "Each skill cannot exceed 50 characters")
    )
    .min(1, "Add at least one skill")
    .max(20, "You can add at most 20 skills")
    .refine(isUnique, { message: "Skills must be unique" }),
  experienceYears: z.coerce
    .number()
    .min(0, "Experience cannot be negative")
    .max(60, "Experience cannot exceed 60 years"),
  serviceLocation: locationSchema,
});

export const uploadDocumentSchema = z.object({
  docType: z.enum(DOCUMENT_TYPES, {
    error: "Choose an identity or certificate document",
  }),
});
