import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Email addresses must be 254 characters or fewer.");

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128, "Use 128 characters or fewer.");

export const displayNameSchema = z
  .string()
  .trim()
  .max(60, "Use 60 characters or fewer.")
  .optional()
  .transform((value) => (value ? value : undefined));

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: displayNameSchema,
});

export const passwordLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128),
});

export const otpRequestSchema = z.object({
  email: emailSchema,
});

export const otpVerifySchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code."),
});

export const mfaVerifySchema = z.object({
  code: z.string().trim().min(6, "Enter a code.").max(32),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().max(128).optional(),
  newPassword: passwordSchema,
});

export const totpCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code."),
});

export const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE", {
    errorMap: () => ({ message: 'Type DELETE to confirm.' }),
  }),
  currentPassword: z.string().max(128).optional(),
  code: z.string().max(32).optional(),
});

export const adminSuspendSchema = z.object({
  suspended: z.boolean(),
});

export const passkeyRegisterVerifySchema = z.object({
  response: z.record(z.string(), z.unknown()),
  label: z.string().trim().max(60).optional(),
});

export const passkeyAuthVerifySchema = z.object({
  response: z.record(z.string(), z.unknown()),
});
