import { z } from 'zod';
import type { PublicAccount } from '../../auth/domain/account';
import type { Cart, CartItem } from '../../cart/domain/cart';
import {
  type Customer,
  type CustomerOrder,
  type Order,
  type OrderItem,
  type OrderPage,
  OrderStatus,
} from '../../orders/domain/order';
import {
  type Payment,
  PaymentMethod,
  PaymentStatus,
} from '../../orders/domain/payment';
import type {
  CategorySummary,
  Product,
  ProductPage,
} from '../../products/domain/product';
import type { ProductImage } from '../../products/domain/product-image';

export type Schema = Record<string, unknown>;

export const text: Schema = { type: 'string' };
export const integer: Schema = { type: 'integer' };
const decimal: Schema = { type: 'number' };
const flag: Schema = { type: 'boolean' };
const instant: Schema = { type: 'string', format: 'date-time' };
const nullable = (schema: Schema): Schema => ({ ...schema, nullable: true });
const oneOf = (values: object): Schema => ({
  type: 'string',
  enum: Object.values(values),
});

export const listOf = (items: Schema): Schema => ({ type: 'array', items });

export const ref = (name: string): Schema => ({
  $ref: `#/components/schemas/${name}`,
});

const nullableRef = (name: string): Schema => ({
  type: 'object',
  nullable: true,
  allOf: [ref(name)],
});

const object = <T>(properties: Record<keyof T, Schema>): Schema => ({
  type: 'object',
  required: Object.keys(properties),
  properties,
});

export const fromZod = (schema: z.ZodType): Schema => {
  const converted = z.toJSONSchema(schema, {
    io: 'input',
    target: 'openapi-3.0',
  });
  return Object.fromEntries(
    Object.entries(converted).filter(([key]) => key !== '$schema'),
  );
};

const pageOf = (items: Schema): Record<keyof ProductPage, Schema> => ({
  items: listOf(items),
  total: integer,
  page: integer,
  limit: integer,
});

const order: Record<keyof Order, Schema> = {
  id: integer,
  status: oneOf(OrderStatus),
  items: listOf(ref('OrderItem')),
  total: decimal,
  payment: nullableRef('Payment'),
  createdAt: instant,
};

export const schemas: Record<string, Schema> = {
  Error: {
    type: 'object',
    required: ['statusCode', 'error', 'message'],
    properties: {
      statusCode: integer,
      error: text,
      message: text,
      errors: {
        ...listOf(text),
        description: 'Campos inválidos, só nos erros de validação',
      },
    },
  },
  Session: object<{ accessToken: string }>({ accessToken: text }),
  Account: object<PublicAccount>({ id: integer, name: text, email: text }),
  ProductImage: object<ProductImage>({
    id: integer,
    thumb: text,
    full: text,
  }),
  Product: object<Product>({
    id: integer,
    name: text,
    description: text,
    price: decimal,
    stock: integer,
    category: text,
    status: flag,
    images: listOf(ref('ProductImage')),
  }),
  ProductPage: object<ProductPage>(pageOf(ref('Product'))),
  CategorySummary: object<CategorySummary>({
    name: text,
    total: integer,
    minPrice: decimal,
  }),
  CartItem: object<CartItem>({
    productId: integer,
    name: text,
    price: decimal,
    stock: integer,
    quantity: integer,
    subtotal: decimal,
    available: flag,
    image: nullableRef('ProductImage'),
  }),
  Cart: object<Cart>({ items: listOf(ref('CartItem')), total: decimal }),
  OrderItem: object<OrderItem>({
    productId: nullable(integer),
    name: text,
    price: decimal,
    quantity: integer,
    subtotal: decimal,
  }),
  Payment: object<Payment>({
    id: integer,
    method: oneOf(PaymentMethod),
    status: oneOf(PaymentStatus),
    amount: decimal,
    code: nullable(text),
    createdAt: instant,
  }),
  Customer: object<Customer>({ id: integer, name: text, email: text }),
  Order: object<Order>(order),
  OrderPage: object<OrderPage>(pageOf(ref('Order'))),
  CustomerOrder: object<CustomerOrder>({ ...order, customer: ref('Customer') }),
  CustomerOrderPage: object<OrderPage<CustomerOrder>>(
    pageOf(ref('CustomerOrder')),
  ),
  Health: object<{ status: 'ok' }>({ status: oneOf(['ok']) }),
};
