import { z } from 'zod';
import {
  accountNameSchema,
  emailSchema,
  newPasswordSchema,
} from '../../../shared/validation/account.schema';

export const signupSchema = z.object({
  name: accountNameSchema,
  email: emailSchema,
  password: newPasswordSchema(6),
});

// Accounts created before the signup limit may have longer passwords.
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(6).max(1000),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
