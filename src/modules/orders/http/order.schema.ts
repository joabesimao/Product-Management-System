import { z } from 'zod';
import { paginationSchema } from '../../../shared/pagination/pagination.schema';
import { OrderStatus } from '../domain/order';

export const listOrdersSchema = paginationSchema.extend({
  status: z.enum(OrderStatus).optional(),
});

export type ListOrdersQuery = z.infer<typeof listOrdersSchema>;
