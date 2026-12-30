import {
  EmptyCartError,
  PendingOrderLimitError,
  UnavailableItemsError,
} from '../../../shared/errors';
import type { Pagination } from '../../../shared/pagination/pagination';
import type { Payment } from './payment';
import { buildCart, PricedCart, PricedLine } from '../../cart/domain/cart';

export const OrderStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export type NextOrderStatus = Exclude<OrderStatus, 'PENDING'>;

export const STATUS_ORIGINS: Record<NextOrderStatus, OrderStatus[]> = {
  PAID: [OrderStatus.PENDING],
  SHIPPED: [OrderStatus.PAID],
  DELIVERED: [OrderStatus.SHIPPED],
  CANCELLED: [OrderStatus.PENDING, OrderStatus.PAID],
};

export const CUSTOMER_CANCEL_ORIGINS: OrderStatus[] = [OrderStatus.PENDING];

export const MAX_PENDING_ORDERS = 3;

export interface OrderItem {
  productId: number | null;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: number;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  /** The most recent attempt to pay. */
  payment: Payment | null;
  createdAt: Date;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
}

export interface CustomerOrder extends Order {
  customer: Customer;
}

export interface OrderQuery extends Pagination {
  status?: OrderStatus;
}

export interface OrderList<T extends Order = Order> {
  items: T[];
  total: number;
}

export type OrderPage<T extends Order = Order> = OrderList<T> & Pagination;

// Unpaid orders hold stock, so each account can only keep a few of them.
export const assertCanOrder = (pendingOrders: number): void => {
  if (pendingOrders >= MAX_PENDING_ORDERS) {
    throw new PendingOrderLimitError();
  }
};

export const checkOut = (lines: PricedLine[]): PricedCart => {
  const cart = buildCart(lines);
  if (cart.items.length === 0) {
    throw new EmptyCartError();
  }
  if (cart.items.some(({ available }) => !available)) {
    throw new UnavailableItemsError();
  }
  return cart;
};
