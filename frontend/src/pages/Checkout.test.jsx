import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Checkout from './Checkout';
import { CartContext } from '../context/CartContext';

const renderCheckout = (value) => render(
  <MemoryRouter>
    <CartContext.Provider value={value}>
      <Checkout />
    </CartContext.Provider>
  </MemoryRouter>
);

describe('Checkout cart lines', () => {
  it('renders image, product link, category, stock status, and accessible controls', () => {
    const updateQuantity = vi.fn();
    const removeFromCart = vi.fn();
    renderCheckout({
      items: [{
        _id: '507f1f77bcf86cd799439031',
        name: 'Lámpara Nórdica',
        price: 25000,
        qty: 2,
        stock: 3,
        category: 'Iluminación',
        images: [{ url: 'https://images.example/lamp.jpg', alt: 'Lámpara encendida' }]
      }],
      total: 50000,
      updateQuantity,
      removeFromCart
    });

    const image = screen.getByRole('img', { name: 'Lámpara encendida' });
    expect(image).toHaveAttribute('src', 'https://images.example/lamp.jpg');
    expect(screen.getAllByRole('link', { name: /Lámpara Nórdica/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Iluminación')).toBeInTheDocument();
    expect(screen.getByText('Stock disponible: 3')).toBeInTheDocument();

    screen.getByRole('button', { name: 'Aumentar cantidad de Lámpara Nórdica' }).click();
    expect(updateQuantity).toHaveBeenCalledWith('507f1f77bcf86cd799439031', 3);

    screen.getByRole('button', { name: 'Quitar Lámpara Nórdica del carrito' }).click();
    expect(removeFromCart).toHaveBeenCalledWith('507f1f77bcf86cd799439031');
  });

  it('uses a visible fallback when the product has no image', () => {
    renderCheckout({
      items: [{
        _id: 'p2',
        name: 'Producto sin foto',
        price: 1000,
        qty: 1,
        stock: 1
      }],
      total: 1000,
      updateQuantity: vi.fn(),
      removeFromCart: vi.fn()
    });

    expect(screen.getByRole('img', { name: 'Sin imagen para Producto sin foto' })).toHaveTextContent('P');
    expect(screen.getByText(/máximo en carrito/i)).toBeInTheDocument();
  });
});
