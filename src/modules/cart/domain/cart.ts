export interface CartLine {
  productId: number;
  name: string;
  price: number;
  stock: number;
  active: boolean;
  quantity: number;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  stock: number;
  quantity: number;
  subtotal: number;
  available: boolean;
}

export interface Cart {
  items: CartItem[];
  total: number;
}

const toCents = (price: number): number => Math.round(price * 100);

export const buildCart = (lines: CartLine[]): Cart => {
  let totalInCents = 0;
  const items = lines.map(({ active, ...line }) => {
    const subtotalInCents = toCents(line.price) * line.quantity;
    totalInCents += subtotalInCents;
    return {
      ...line,
      subtotal: subtotalInCents / 100,
      available: active && line.stock >= line.quantity,
    };
  });
  return { items, total: totalInCents / 100 };
};
