import type { ProductImage } from '../../products/domain/product-image';

export interface PricedLine {
  productId: number;
  name: string;
  price: number;
  stock: number;
  active: boolean;
  quantity: number;
}

export interface CartLine extends PricedLine {
  image: ProductImage | null;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  stock: number;
  quantity: number;
  subtotal: number;
  available: boolean;
  image: ProductImage | null;
}

export interface Cart {
  items: CartItem[];
  total: number;
}

export interface PricedCart<T extends PricedLine = PricedLine> {
  items: (Omit<T, 'active'> & { subtotal: number; available: boolean })[];
  total: number;
}

const toCents = (price: number): number => Math.round(price * 100);

export const buildCart = <T extends PricedLine>(lines: T[]): PricedCart<T> => {
  let totalInCents = 0;
  const items = lines.map((line) => {
    const { active, ...item } = line;
    const subtotalInCents = toCents(line.price) * line.quantity;
    totalInCents += subtotalInCents;
    return {
      ...item,
      subtotal: subtotalInCents / 100,
      available: active && line.stock >= line.quantity,
    };
  });
  return { items, total: totalInCents / 100 };
};
