import { z } from 'zod';
import { MAX_INT4 } from '../../../shared/constants/int4';
import { paginationSchema } from '../../../shared/pagination/pagination.schema';
import { PRODUCT_SORTS } from '../domain/product';

const MAX_SEARCH_LENGTH = 100;
const MAX_PRICE = 99_999_999.99;

const textParam = z.string().refine((value) => !value.includes('\0'), {
  error: 'must not contain null characters',
});

const hasAtMostTwoDecimals = (value: number): boolean =>
  Number(value.toFixed(2)) === value;

const priceParam = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, {
    error: 'must be a number with at most 2 decimal places',
  })
  .transform(Number)
  .pipe(z.number().max(MAX_PRICE));

const filterFields = {
  search: textParam.trim().min(1).max(MAX_SEARCH_LENGTH).optional(),
  minPrice: priceParam.optional(),
  maxPrice: priceParam.optional(),
  inStock: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
};

export const listCategoriesSchema = z.object(filterFields);

export const listProductsSchema = paginationSchema.extend({
  ...filterFields,
  category: textParam.min(1).optional(),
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
export type ListCategoriesQuery = z.infer<typeof listCategoriesSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
