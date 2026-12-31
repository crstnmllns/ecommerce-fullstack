import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminPayments from './AdminPayments';
import {
  getAdminPayments,
  getAdminReconciliation,
  refundAdminOrder,
  resolveAdminOrderInventory
} from '../../services/adminApi';

vi.mock('../../services/adminApi', () => ({
  getAdminPayments: vi.fn(),
  getAdminReconciliation: vi.fn(),
  refundAdminOrder: vi.fn(),
  resolveAdminOrderInventory: vi.fn()
}));

const payment = {
  _id: '507f1f77bcf86cd799439031',
  stripeSessionId: 'cs_test_refund_ui',
  stripePaymentIntentId: 'pi_test_refund_ui',
  status: 'paid',
  paymentStatus: 'succeeded',
  refundStatus: 'none',
  inventoryStatus: 'committed',
  totalAmount: 1000,
  refundedAmount: 0,
  netAmount: 1000
};

const conflict = {
  _id: '507f1f77bcf86cd799439032',
  status: 'paid',
  paymentStatus: 'succeeded',
  inventoryStatus: 'conflict',
  totalAmount: 2500,
  items: [{ name: 'Teclado', quantity: 2 }],
  createdAt: '2026-01-01T00:00:00.000Z'
};

describe('AdminPayments', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAdminPayments.mockResolvedValue({
      payments: [payment],
      pagination: { page: 1, pages: 1, total: 1 }
    });
    getAdminReconciliation.mockResolvedValue({ inventoryConflicts: [conflict], events: [] });
    resolveAdminOrderInventory.mockResolvedValue({ resolved: true, inventoryStatus: 'committed' });
    refundAdminOrder.mockResolvedValue({ duplicate: false, amount: 400, refundedAmount: 400 });
  });

  it('lists inventory conflicts and retries them from the admin UI', async () => {
    render(<AdminPayments />);

    expect(await screen.findByText('Teclado x2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar inventario' }));

    await waitFor(() => {
      expect(resolveAdminOrderInventory).toHaveBeenCalledWith(conflict._id);
    });
    expect(await screen.findByText(`Inventario del pedido ${conflict._id} aplicado correctamente.`)).toBeInTheDocument();
  });

  it('submits a partial refund with an idempotency key', async () => {
    render(<AdminPayments />);

    const refundButton = await screen.findByRole('button', { name: 'Reembolsar' });
    fireEvent.click(refundButton);
    fireEvent.change(screen.getByLabelText('Monto del reembolso'), { target: { value: '400' } });
    fireEvent.change(screen.getByLabelText('Motivo del reembolso'), { target: { value: 'duplicate' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reembolso' }));

    await waitFor(() => {
      expect(refundAdminOrder).toHaveBeenCalledWith(payment._id, {
        amount: 400,
        reason: 'duplicate',
        idempotencyKey: expect.stringMatching(/^[A-Za-z0-9_-]{8,100}$/)
      });
    });
    expect(await screen.findByText(`Reembolso de $400 procesado para el pedido ${payment._id}.`)).toBeInTheDocument();
  });
});
