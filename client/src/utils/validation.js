import { z } from "zod";
import {
  MAX_PROFILE_CATEGORIES,
  MAX_PROFILE_SKILLS,
  SERVICE_CATEGORIES,
} from "./constants";

// Client-side validation gives fast feedback.
// The server validates the same rules again — never trust the browser.

const isUnique = (values) => {
  const normalized = values.map((value) => value.toLowerCase());
  return new Set(normalized).size === normalized.length;
};

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileFormSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$/, "Enter a valid phone number with 8-15 digits"),
  serviceCategories: z
    .array(z.enum(SERVICE_CATEGORIES))
    .min(1, "Select at least one service category")
    .max(
      MAX_PROFILE_CATEGORIES,
      `Select at most ${MAX_PROFILE_CATEGORIES} service categories`
    )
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
    .max(MAX_PROFILE_SKILLS, `You can add at most ${MAX_PROFILE_SKILLS} skills`)
    .refine(isUnique, { message: "Skills must be unique" }),
  experienceYears: z.coerce
    .number()
    .min(0, "Experience cannot be negative")
    .max(60, "Experience cannot exceed 60 years"),
  serviceLocation: z.object({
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
  }),
});

export const registerFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name cannot exceed 100 characters"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Please provide a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password cannot exceed 72 characters")
      .regex(/[A-Za-z]/, "Password must contain at least one letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
