import { z } from 'zod';
import { textSchema } from './text.schema';

// bcrypt ignores everything after this many bytes.
const MAX_PASSWORD_BYTES = 72;

export const accountNameSchema = textSchema.min(3).max(100);

export const emailSchema = z.email().max(254).toLowerCase();

export const newPasswordSchema = (minLength: number) =>
  z
    .string()
    .min(minLength)
    .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, {
      error: `must have at most ${MAX_PASSWORD_BYTES} bytes`,
    });
