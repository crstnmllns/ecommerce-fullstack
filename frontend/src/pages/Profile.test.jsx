import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Profile from './Profile';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const renderProfile = () => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      orders: [{
        _id: '507f1f77bcf86cd799439051',
        status: 'paid',
        createdAt: '2026-01-02T03:04:05.000Z',
        totalAmount: 25000,
        items: [{ productId: 'p1', name: 'Lámpara Nórdica', quantity: 2, subtotal: 25000 }]
      }],
      pagination: { page: 1, pages: 2, total: 6 }
    }
  });

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{
        user: { id: 'u1', name: 'Ana', email: 'ana@example.com', role: 'user' },
        isLoading: false,
        updateProfile: vi.fn(),
        changePassword: vi.fn()
      }}>
        <Profile />
      </AuthContext.Provider>
    </MemoryRouter>
  );
};

describe('Profile order history', () => {
  it('loads and renders customer orders with status, items, total, and pagination', async () => {
    renderProfile();

    expect(await screen.findByText('Pagado')).toBeInTheDocument();
    expect(screen.getByText(/2 × Lámpara Nórdica/)).toBeInTheDocument();
    expect(screen.getAllByText('$25.000')).toHaveLength(2);
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/orders', { params: { page: 1, limit: 5 } }));
  });
});
