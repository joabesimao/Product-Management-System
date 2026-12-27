import { z } from 'zod';
import { MAX_INT4 } from '../constants/int4';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const positiveIntParam = (max: number) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, { error: 'must be a positive integer' })
    .transform(Number)
    .pipe(z.number().max(max));

export const paginationSchema = z.object({
  page: positiveIntParam(MAX_INT4).default(1),
  limit: positiveIntParam(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
