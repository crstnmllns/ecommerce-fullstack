import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import {
  CartContext,
  CartProvider,
  MAX_CART_QUANTITY
} from './CartContext';

const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;
const product = { _id: 'p1', name: 'Producto', price: 1000, stock: 3 };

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
});
