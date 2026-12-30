import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

export const CartContext = createContext();
export const CART_STORAGE_KEY = 'cartItems';
export const MAX_CART_QUANTITY = 100;

export const getCartItemLimit = (product) => {
  const rawStock = product?.stock;
  if (rawStock === undefined || rawStock === null || rawStock === '') return MAX_CART_QUANTITY;
  const stock = Number(rawStock);
  if (!Number.isFinite(stock)) return MAX_CART_QUANTITY;
  return Math.max(0, Math.min(Math.floor(stock), MAX_CART_QUANTITY));
};

const readStoredItems = () => {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item._id !== 'string' || typeof item.name !== 'string') return [];
      const price = Number(item.price);
      const qty = Number(item.qty);
      const limit = getCartItemLimit(item);
      if (!Number.isFinite(price) || price < 0 || !Number.isFinite(qty) || qty < 1 || limit < 1) {
        return [];
      }
      return [{ ...item, price, qty: Math.min(Math.floor(qty), limit) }];
    });
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredItems);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      return;
    }
  }, [items]);

  const addToCart = useCallback((product) => {
    if (!product?._id) return;
    setItems((prev) => {
      const limit = getCartItemLimit(product);
      const exists = prev.find((item) => item._id === product._id);
      if (limit < 1) {
        return exists ? prev.filter((item) => item._id !== product._id) : prev;
      }
      if (exists) {
        return prev.map((item) => (
          item._id === product._id
            ? { ...item, ...product, qty: Math.min((Number(item.qty) || 0) + 1, limit) }
            : item
        ));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    setItems((prev) => prev.reduce((next, item) => {
      if (item._id !== id) {
        next.push(item);
        return next;
      }
      const limit = getCartItemLimit(item);
      if (limit < 1) return next;
      const parsed = Number(quantity);
      const qty = Math.max(1, Math.min(Number.isFinite(parsed) ? Math.floor(parsed) : 1, limit));
      next.push({ ...item, qty });
      return next;
    }, []));
  }, []);

  const removeFromCart = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item._id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const { total, itemCount } = useMemo(() => items.reduce(
    (totals, item) => ({
      total: totals.total + item.price * item.qty,
      itemCount: totals.itemCount + item.qty
    }),
    { total: 0, itemCount: 0 }
  ), [items]);

  const value = useMemo(() => ({
    items,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    total,
    itemCount
  }), [items, addToCart, updateQuantity, removeFromCart, clearCart, total, itemCount]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}