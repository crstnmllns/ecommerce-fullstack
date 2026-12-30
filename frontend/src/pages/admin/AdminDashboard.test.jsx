import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminDashboard from './AdminDashboard';
import { getAdminSummary } from '../../services/adminApi';

vi.mock('../../services/adminApi', () => ({
  getAdminSummary: vi.fn(),
  downloadAdminOrders: vi.fn(),
  syncHistoricalStripe: vi.fn()
}));

const summary = {
  kpis: {
    netRevenue: 1000,
    grossRevenue: 1200,
    refundedAmount: 200,
    totalOrders: 2,
    averageTicket: 500,
    totalCustomers: 1,
    recurringCustomers: 0,
    newCustomers: 1
  },
  statuses: { pending: 1 },
  trend: [],
  categoryPerformance: [],
  topProducts: []
};

describe('AdminDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAdminSummary.mockResolvedValue(summary);
  });

  it('requests the dashboard summary when the period selector changes', async () => {
    render(<AdminDashboard />);

    await waitFor(() => {
      expect(getAdminSummary).toHaveBeenCalledWith({ period: 'day' }, expect.anything());
    });
    expect(await screen.findByText('Ingresos netos')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Periodo'), { target: { value: 'month' } });

    await waitFor(() => {
      expect(getAdminSummary).toHaveBeenCalledWith({ period: 'month' }, expect.anything());
    });
  });
});
