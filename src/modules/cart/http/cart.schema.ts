import { z } from 'zod';

const MAX_QUANTITY = 999;

export const setCartItemSchema = z.object({
  quantity: z.number().int().positive().max(MAX_QUANTITY),
});

export type SetCartItemInput = z.infer<typeof setCartItemSchema>;
