import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from './AuthContext';
import api from '../services/api';

export const CartContext = createContext();
export const CART_STORAGE_KEY = 'cartItems';
export const CART_OWNER_KEY = 'cartOwner';
export const MAX_CART_QUANTITY = 100;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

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

const readStoredOwner = () => {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(CART_OWNER_KEY);
  } catch {
    return null;
  }
};

const toServerItems = (items) => items.flatMap((item) => {
  const productId = item?._id || item?.productId;
  if (typeof productId !== 'string' || !OBJECT_ID_PATTERN.test(productId)) return [];
  const qty = Math.floor(Number(item.qty));
  if (!Number.isFinite(qty) || qty < 1) return [];
  return [{ productId, qty: Math.min(qty, MAX_CART_QUANTITY) }];
}).slice(0, 100);

export function CartProvider({ children }) {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const isAuthLoading = Boolean(auth?.isLoading);
  const [items, setItems] = useState(readStoredItems);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [syncAttempt, setSyncAttempt] = useState(0);
  const itemsRef = useRef(items);
  const userRef = useRef(user);
  const ownerRef = useRef(readStoredOwner());
  const previousUserRef = useRef(null);
  const syncStartedRef = useRef(null);
  const syncGenerationRef = useRef(0);
  const syncSequenceRef = useRef(0);
  const syncQueueRef = useRef(Promise.resolve());
  userRef.current = user;

  const setOwner = useCallback((ownerId) => {
    ownerRef.current = ownerId;
    try {
      if (ownerId) localStorage.setItem(CART_OWNER_KEY, ownerId);
      else localStorage.removeItem(CART_OWNER_KEY);
    } catch {
      return;
    }
  }, []);

  const commitItems = useCallback((nextItems) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextItems));
    } catch {
      return;
    }
  }, []);

  const queueServerSync = useCallback((nextItems) => {
    const userId = userRef.current?.id;
    if (!userId || ownerRef.current !== userId) return;

    const payload = toServerItems(nextItems);
    const sequence = ++syncSequenceRef.current;
    syncQueueRef.current = syncQueueRef.current
      .catch(() => {})
      .then(async () => {
        try {
          const { data } = await api.put('/cart', { items: payload, merge: false });
          if (sequence === syncSequenceRef.current) {
            commitItems(Array.isArray(data.items) ? data.items : []);
            setSyncError('');
          }
        } catch {
          if (sequence === syncSequenceRef.current) {
            setSyncError('No se pudo guardar el carrito en el servidor. Se conserva tu carrito local.');
          }
        }
      });
  }, [commitItems]);

  useEffect(() => {
    if (isAuthLoading) return;

    const userId = user?.id ?? null;
    if (!userId) {
      if (ownerRef.current || previousUserRef.current) {
        syncGenerationRef.current += 1;
        syncStartedRef.current = null;
        setOwner(null);
        commitItems([]);
        setSyncError('');
        setIsSyncing(false);
      }
      previousUserRef.current = null;
      return;
    }

    previousUserRef.current = userId;
    if (syncStartedRef.current === userId) return;
    syncStartedRef.current = userId;

    const generation = ++syncGenerationRef.current;
    const owner = ownerRef.current;
    const isCurrent = () => generation === syncGenerationRef.current;
    setIsSyncing(true);
    setSyncError('');

    const finish = () => {
      if (isCurrent()) setIsSyncing(false);
    };

    if (owner === userId) {
      api.get('/cart')
        .then(({ data }) => {
          if (!isCurrent()) return;
          commitItems(Array.isArray(data.items) ? data.items : []);
          setSyncError('');
        })
        .catch(() => {
          if (isCurrent()) setSyncError('No se pudo cargar tu carrito guardado. Se muestra el carrito local.');
        })
        .finally(finish);
      return;
    }

    if (!owner) {
      const guestItems = toServerItems(itemsRef.current);
      api.put('/cart', { items: guestItems, merge: true })
        .then(({ data }) => {
          if (!isCurrent()) return;
          setOwner(userId);
          commitItems(Array.isArray(data.items) ? data.items : []);
          setSyncError('');
        })
        .catch(() => {
          if (isCurrent()) setSyncError('No se pudo fusionar tu carrito con la cuenta. Se conserva el carrito local.');
        })
        .finally(finish);
      return;
    }

    api.get('/cart')
      .then(({ data }) => {
        if (!isCurrent()) return;
        setOwner(userId);
        commitItems(Array.isArray(data.items) ? data.items : []);
        setSyncError('');
      })
      .catch(() => {
        if (isCurrent()) setSyncError('No se pudo cargar tu carrito guardado. Se muestra el carrito local.');
      })
      .finally(finish);
  }, [user?.id, isAuthLoading, syncAttempt, commitItems, setOwner]);

  const addToCart = useCallback((product) => {
    if (!product?._id) return;
    const prev = itemsRef.current;
    const limit = getCartItemLimit(product);
    const exists = prev.find((item) => item._id === product._id);
    let next;
    if (limit < 1) {
      next = exists ? prev.filter((item) => item._id !== product._id) : prev;
    } else if (exists) {
      next = prev.map((item) => (
        item._id === product._id
          ? { ...item, ...product, qty: Math.min((Number(item.qty) || 0) + 1, limit) }
          : item
      ));
    } else {
      next = [...prev, { ...product, qty: 1 }];
    }
    if (next === prev) return;
    commitItems(next);
    queueServerSync(next);
  }, [commitItems, queueServerSync]);

  const updateQuantity = useCallback((id, quantity) => {
    const next = itemsRef.current.reduce((result, item) => {
      if (item._id !== id) {
        result.push(item);
        return result;
      }
      const limit = getCartItemLimit(item);
      if (limit < 1) return result;
      const parsed = Number(quantity);
      const qty = Math.max(1, Math.min(Number.isFinite(parsed) ? Math.floor(parsed) : 1, limit));
      result.push({ ...item, qty });
      return result;
    }, []);
    commitItems(next);
    queueServerSync(next);
  }, [commitItems, queueServerSync]);

  const removeFromCart = useCallback((id) => {
    const next = itemsRef.current.filter((item) => item._id !== id);
    commitItems(next);
    queueServerSync(next);
  }, [commitItems, queueServerSync]);

  const clearCart = useCallback(() => {
    commitItems([]);
    queueServerSync([]);
  }, [commitItems, queueServerSync]);

  const retrySync = useCallback(() => {
    syncStartedRef.current = null;
    setSyncAttempt((attempt) => attempt + 1);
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
    itemCount,
    isSyncing,
    syncError,
    retrySync
  }), [items, addToCart, updateQuantity, removeFromCart, clearCart, total, itemCount, isSyncing, syncError, retrySync]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}
