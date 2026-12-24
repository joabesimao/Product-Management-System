import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(3),
  description: z.string().min(10).max(1000),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  category: z.string().min(3),
  status: z.boolean(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    error: 'At least one field must be provided',
  });

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
