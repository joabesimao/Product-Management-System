import { z } from 'zod';
import { MAX_INT4 } from '../../../shared/constants/int4';
import { PRODUCT_SORTS } from '../domain/product';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;
const MAX_PRICE = 99_999_999.99;

const positiveIntParam = (max: number) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, { error: 'must be a positive integer' })
    .transform(Number)
    .pipe(z.number().max(max));

const textParam = z.string().refine((value) => !value.includes('\0'), {
  error: 'must not contain null characters',
});

const hasAtMostTwoDecimals = (value: number): boolean =>
  Number(value.toFixed(2)) === value;

export const listProductsSchema = z.object({
  page: positiveIntParam(MAX_INT4).default(1),
  limit: positiveIntParam(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  category: textParam.min(1).optional(),
  search: textParam.trim().min(1).max(MAX_SEARCH_LENGTH).optional(),
  sort: z.enum(PRODUCT_SORTS).optional(),
});

export const createProductSchema = z.object({
  name: z.string().min(3),
  description: z.string().min(10).max(1000),
  price: z.number().positive().max(MAX_PRICE).refine(hasAtMostTwoDecimals, {
    error: 'must have at most 2 decimal places',
  }),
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
