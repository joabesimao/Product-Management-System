import { z } from 'zod';

export const textSchema = z.string().refine((value) => !value.includes('\0'), {
  error: 'must not contain null characters',
});
