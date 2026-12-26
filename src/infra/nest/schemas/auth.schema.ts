import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().min(3),
  email: z.email().toLowerCase(),
  password: z.string().min(6),
});

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(6),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
