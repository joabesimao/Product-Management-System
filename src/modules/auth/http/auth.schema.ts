import { z } from 'zod';
import { textSchema } from '../../../shared/validation/text.schema';

export const signupSchema = z.object({
  name: textSchema.min(3),
  email: z.email().toLowerCase(),
  password: z.string().min(6),
});

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(6),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
