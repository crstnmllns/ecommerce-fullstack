import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Success from './Success';
import { CartProvider } from '../context/CartContext';
import api from '../services/api';

function renderSuccess(path, initialItems = []) {
  if (initialItems.length > 0) {
    localStorage.setItem('cartItems', JSON.stringify(initialItems));
  }
  return render(
    <MemoryRouter initialEntries={[path]}>
      <CartProvider>
        <Success />
      </CartProvider>
    </MemoryRouter>
  );
}

describe('Success page', () => {
  it('rejects a foreign orderId without clearing the cart', async () => {
    sessionStorage.setItem('pendingOrderId', 'own-order');
    const getSpy = vi.spyOn(api, 'get');

    renderSuccess('/success?orderId=foreign-order', [
      { _id: 'p1', name: 'Producto', price: 1000, stock: 2, qty: 1 }
    ]);

    expect(await screen.findByText(/no corresponde a esta sesión/i)).toBeInTheDocument();
    expect(getSpy).not.toHaveBeenCalled();
    const stored = JSON.parse(localStorage.getItem('cartItems'));
    expect(stored).toHaveLength(1);
    expect(stored[0]._id).toBe('p1');
  });

  it('clears pendingOrderId after a failed checkout status', async () => {
    sessionStorage.setItem('pendingOrderId', 'own-order');
    vi.spyOn(api, 'get').mockResolvedValue({ data: { status: 'failed' } });

    renderSuccess('/success');

    expect(await screen.findByText('Pago no confirmado')).toBeInTheDocument();
    expect(sessionStorage.getItem('pendingOrderId')).toBeNull();
  });

  it('confirms the session order, encodes its id, and clears the cart', async () => {
    sessionStorage.setItem('pendingOrderId', 'order/with/slash');
    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
      data: { status: 'paid', inventoryStatus: 'committed' }
    });

    renderSuccess('/success', [
      { _id: 'p1', name: 'Producto', price: 1000, stock: 2, qty: 2 }
    ]);

    expect(await screen.findByText('Compra completada')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/payments/orders/order%2Fwith%2Fslash/status');
    expect(sessionStorage.getItem('pendingOrderId')).toBeNull();
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('cartItems'))).toEqual([]);
    });
  });
});
