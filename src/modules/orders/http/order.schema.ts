import { z } from 'zod';
import { paginationSchema } from '../../../shared/pagination/pagination.schema';
import { OrderStatus } from '../domain/order';

export const listOrdersSchema = paginationSchema.extend({
  status: z.enum(OrderStatus).optional(),
});

export const changeOrderStatusSchema = z.object({
  status: z.enum(OrderStatus).exclude(['PENDING']),
});

export type ListOrdersQuery = z.infer<typeof listOrdersSchema>;
export type ChangeOrderStatusInput = z.infer<typeof changeOrderStatusSchema>;
