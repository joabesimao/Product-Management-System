import { z } from 'zod';
import { MAX_INT4 } from '../../../shared/constants/int4';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const positiveIntParam = (max: number) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, { error: 'must be a positive integer' })
    .transform(Number)
    .pipe(z.number().max(max));

export const listProductsSchema = z.object({
  page: positiveIntParam(MAX_INT4).default(1),
  limit: positiveIntParam(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export const createProductSchema = z.object({
  name: z.string().min(3),
  description: z.string().min(10).max(1000),
  price: z.number().positive(),
  stock: z.number().int().min(0).max(MAX_INT4),
  category: z.string().min(3),
  status: z.boolean(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    error: 'At least one field must be provided',
  });

export type ListProductsQuery = z.infer<typeof listProductsSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
