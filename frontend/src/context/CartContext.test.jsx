import { useContext } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  CART_OWNER_KEY,
  CART_STORAGE_KEY,
  CartContext,
  CartProvider,
  MAX_CART_QUANTITY
} from './CartContext';
import { AuthContext } from './AuthContext';
import api from '../services/api';

const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;
const product = { _id: 'p1', name: 'Producto', price: 1000, stock: 3 };
const PRODUCT_ID = '507f1f77bcf86cd799439031';
const OTHER_ID = '507f1f77bcf86cd799439032';
const serverProduct = { _id: PRODUCT_ID, productId: PRODUCT_ID, name: 'Servidor', price: 1500, stock: 3, qty: 1 };

const renderWithAuth = (initialUser) => {
  let currentUser = initialUser;
  const AuthWrapper = ({ children }) => (
    <AuthContext.Provider value={{ user: currentUser, isLoading: false }}>
      <CartProvider>{children}</CartProvider>
    </AuthContext.Provider>
  );
  const hook = renderHook(() => useContext(CartContext), { wrapper: AuthWrapper });
  return {
    ...hook,
    setUser: (nextUser) => {
      currentUser = nextUser;
      hook.rerender();
    }
  };
};

describe('CartProvider', () => {
  it('persists cart items across remounts', () => {
    const first = renderHook(() => useContext(CartContext), { wrapper });
    act(() => first.result.current.addToCart(product));
    first.unmount();

    const second = renderHook(() => useContext(CartContext), { wrapper });

    expect(second.result.current.items).toHaveLength(1);
    expect(second.result.current.items[0]).toMatchObject({ _id: 'p1', qty: 1 });
    expect(second.result.current.itemCount).toBe(1);
    expect(second.result.current.total).toBe(1000);
  });

  it('updates quantities and clamps them to stock and checkout limits', () => {
    const { result } = renderHook(() => useContext(CartContext), { wrapper });

    act(() => result.current.addToCart(product));
    act(() => result.current.addToCart(product));
    act(() => result.current.addToCart(product));
    act(() => result.current.addToCart(product));
    expect(result.current.items[0].qty).toBe(3);

    act(() => result.current.updateQuantity('p1', 2));
    expect(result.current.items[0].qty).toBe(2);

    act(() => result.current.updateQuantity('p1', 0));
    expect(result.current.items[0].qty).toBe(1);

    const unlimitedStock = { _id: 'p2', name: 'Mayorista', price: 500, stock: 500 };
    act(() => result.current.addToCart(unlimitedStock));
    act(() => result.current.updateQuantity('p2', 500));
    expect(result.current.items.find((item) => item._id === 'p2').qty).toBe(MAX_CART_QUANTITY);
  });

  it('does not add products without stock', () => {
    const { result } = renderHook(() => useContext(CartContext), { wrapper });

    act(() => result.current.addToCart({ ...product, stock: 0 }));

    expect(result.current.items).toEqual([]);
  });

  it('merges a guest cart into the authenticated account on login', async () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([
      { _id: PRODUCT_ID, name: 'Invitado', price: 1000, stock: 5, qty: 2 }
    ]));
    const putSpy = vi.spyOn(api, 'put').mockResolvedValue({ data: { items: [serverProduct] } });

    const { result, setUser } = renderWithAuth(null);
    setUser({ id: 'user-1', name: 'Ana', role: 'user' });

    await waitFor(() => expect(result.current.items).toEqual([serverProduct]));
    expect(putSpy).toHaveBeenCalledWith('/cart', {
      items: [{ productId: PRODUCT_ID, qty: 2 }],
      merge: true
    });
    expect(localStorage.getItem(CART_OWNER_KEY)).toBe('user-1');
    expect(JSON.parse(localStorage.getItem(CART_STORAGE_KEY))).toEqual([serverProduct]);
  });

  it('loads the server cart without merging again when it already belongs to the user', async () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([
      { _id: PRODUCT_ID, name: 'Caché', price: 1000, stock: 5, qty: 1 }
    ]));
    localStorage.setItem(CART_OWNER_KEY, 'user-1');
    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [serverProduct] } });
    const putSpy = vi.spyOn(api, 'put');

    const { result } = renderWithAuth({ id: 'user-1', name: 'Ana', role: 'user' });

    await waitFor(() => expect(result.current.items).toEqual([serverProduct]));
    expect(getSpy).toHaveBeenCalledWith('/cart');
    expect(putSpy).not.toHaveBeenCalled();
  });

  it('keeps the guest cart local when the merge request fails', async () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([
      { _id: PRODUCT_ID, name: 'Invitado', price: 1000, stock: 5, qty: 2 }
    ]));
    vi.spyOn(api, 'put').mockRejectedValue(new Error('Network Error'));

    const { result, setUser } = renderWithAuth(null);
    setUser({ id: 'user-1', name: 'Ana', role: 'user' });

    await waitFor(() => expect(result.current.syncError).toMatch(/conserva el carrito local/i));
    expect(result.current.items[0]).toMatchObject({ _id: PRODUCT_ID, qty: 2 });
    expect(localStorage.getItem(CART_OWNER_KEY)).toBeNull();
  });

  it('clears only local state on logout without deleting the server cart', async () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([serverProduct]));
    localStorage.setItem(CART_OWNER_KEY, 'user-1');
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [serverProduct] } });
    const deleteSpy = vi.spyOn(api, 'delete');

    const { result, setUser } = renderWithAuth({ id: 'user-1', name: 'Ana', role: 'user' });
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    setUser(null);

    await waitFor(() => expect(result.current.items).toEqual([]));
    expect(localStorage.getItem(CART_OWNER_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(CART_STORAGE_KEY))).toEqual([]);
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it('persists authenticated quantity changes through the cart API', async () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([serverProduct]));
    localStorage.setItem(CART_OWNER_KEY, 'user-1');
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [serverProduct] } });
    const updated = { ...serverProduct, qty: 2 };
    const putSpy = vi.spyOn(api, 'put').mockResolvedValue({ data: { items: [updated] } });

    const { result } = renderWithAuth({ id: 'user-1', name: 'Ana', role: 'user' });
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    act(() => result.current.updateQuantity(PRODUCT_ID, 2));

    await waitFor(() => expect(putSpy).toHaveBeenCalledWith('/cart', {
      items: [{ productId: PRODUCT_ID, qty: 2 }],
      merge: false
    }));
    expect(result.current.items[0].qty).toBe(2);
    expect(localStorage.getItem(CART_OWNER_KEY)).toBe('user-1');
    expect(localStorage.getItem(CART_STORAGE_KEY)).not.toContain(OTHER_ID);
  });
});
