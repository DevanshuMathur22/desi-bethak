'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type Item = {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  price: number | null;
  stock?: number;
  available?: boolean;
  featured?: boolean;
  priceNeedsVerification?: boolean;
  nameNeedsVerification?: boolean;
  category?: { name: string; slug: string };
};

type Cart = {
  items: Record<string, { product: Item; quantity: number }>;
  add: (product: Item, quantity?: number) => void;
  set: (id: string, quantity: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
};

const CartContext = createContext<Cart | null>(null);

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('CartProvider is missing');
  return cart;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Cart['items']>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setItems(JSON.parse(localStorage.getItem('db-cart') || '{}'));
      } catch {
        setItems({});
      }
      setHydrated(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem('db-cart', JSON.stringify(items));
  }, [items, hydrated]);

  const add = (product: Item, quantity = 1) => {
    if (product.price === null || product.available === false || (product.stock != null && product.stock <= 0)) return;
    setItems(current => {
      const existing = current[product._id]?.quantity || 0;
      const nextQuantity = product.stock == null ? existing + quantity : Math.min(existing + quantity, product.stock);
      return { ...current, [product._id]: { product, quantity: nextQuantity } };
    });
  };

  const set = (id: string, quantity: number) => {
    setItems(current => {
      const next = { ...current };
      const item = next[id];
      if (!item || quantity <= 0) delete next[id];
      else if (item.product.available === false || (item.product.stock != null && item.product.stock <= 0)) delete next[id];
      else next[id] = { ...item, quantity: item.product.stock == null ? quantity : Math.min(quantity, item.product.stock) };
      return next;
    });
  };

  const values = Object.values(items);
  const cart: Cart = {
    items,
    add,
    set,
    clear: () => setItems({}),
    count: values.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: values.reduce((sum, item) => sum + item.quantity * (item.product.price || 0), 0),
  };

  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}
