import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "@/lib/rbac";
import { ALL_MODULE_KEYS } from "./modules";

/**
 * Input contracts for the super admin console's company routes. Kept in one
 * place so the create and edit routes (and their tests) agree on what a valid
 * company looks like.
 */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

// Indian GSTIN: 2-digit state code, 10-char PAN, entity digit, 'Z', checksum.
const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const companyDetailsSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(200),
  companyType: optionalText(100),
  regAddressLine1: optionalText(255),
  regAddressLine2: optionalText(255),
  regCity: optionalText(100),
  regState: optionalText(100),
  regPincode: optionalText(20),
  gstNo: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || GSTIN.test(v), "GST number is not a valid GSTIN"),
  panNo: optionalText(20),
  email: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.string().email().safeParse(v).success, "Company email is not valid"),
  telephoneNo: optionalText(50),
  website: optionalText(255),
});

const moduleList = z
  .array(z.string())
  .min(1, "Pick at least one module")
  .refine((keys) => keys.every((k) => ALL_MODULE_KEYS.includes(k)), "Unknown module");

const maxUsers = z.number().int("User limit must be a whole number").min(1, "User limit must be at least 1").max(10000);

export const createCompanySchema = z.object({
  company: companyDetailsSchema,
  plan: z.object({
    maxUsers,
    modules: moduleList,
  }),
  admin: z.object({
    name: z.string().trim().min(2, "Admin name is required").max(100),
    email: z.string().trim().toLowerCase().email("Admin email is not valid"),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
      .max(200),
  }),
});

export const updateCompanySchema = companyDetailsSchema.partial();

/**
 * Plan edits from the console. Each field is optional; `null` means "no limit"
 * for maxUsers and modules, and "no end date" for trialEndsAt.
 */
export const updatePlanSchema = z
  .object({
    status: z.enum(["TRIAL", "ACTIVE", "SUSPENDED"]).optional(),
    trialEndsAt: z
      .string()
      .refine((v) => !Number.isNaN(Date.parse(v)), "Trial end date is not a valid date")
      .nullable()
      .optional(),
    maxUsers: maxUsers.nullable().optional(),
    modules: moduleList.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

/** First validation message, for a `{ error }` response the UI can show as-is. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
