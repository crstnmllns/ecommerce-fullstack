import { useEffect, useState } from 'react';
import { getAdminPayments } from '../../services/adminApi';
import { Button } from '../../components/ui/Button';

export default function AdminPayments() {
  const [filters, setFilters] = useState({ page: 1, limit: 20 });
  const [data, setData] = useState({ payments: [], pagination: { page: 1, pages: 1 } });
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminPayments(filters)
      .then(setData)
      .catch((requestError) => setError(requestError.response?.data?.message || 'No se pudieron cargar los pagos.'));
  }, [filters]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-ink-900">Pagos y reembolsos</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        <input type="date" aria-label="Desde" value={filters.from || ''} onChange={(event) => setFilters((current) => ({ ...current, page: 1, from: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        <input type="date" aria-label="Hasta" value={filters.to || ''} onChange={(event) => setFilters((current) => ({ ...current, page: 1, to: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        <select aria-label="Reembolso" value={filters.refundStatus || ''} onChange={(event) => setFilters((current) => ({ ...current, page: 1, refundStatus: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm">
          <option value="">Todos los reembolsos</option>
          <option value="none">Sin reembolso</option>
          <option value="partial">Parcial</option>
          <option value="refunded">Total</option>
        </select>
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-card border border-slate-200 bg-white">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-ink-500">
            <tr><th className="px-5 py-4">Sesión Stripe</th><th>PaymentIntent</th><th>Estado pedido</th><th>Estado pago</th><th>Reembolso</th><th>Importe</th><th>Reembolsado</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.payments.map((payment) => (
              <tr key={payment._id}>
                <td className="px-5 py-4 font-mono text-xs">{payment.stripeSessionId}</td>
                <td className="font-mono text-xs">{payment.stripePaymentIntentId || '-'}</td>
                <td>{payment.status}</td>
                <td>{payment.paymentStatus}</td>
                <td>{payment.refundStatus}</td>
                <td className="font-bold">${Number(payment.totalAmount).toLocaleString('es-CL')}</td>
                <td>${Number(payment.refundedAmount || 0).toLocaleString('es-CL')}</td>
              </tr>
            ))}
            {data.payments.length === 0 && (
              <tr><td colSpan="7" className="py-10 text-center text-ink-500">Sin pagos reales registrados.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-500">Página {data.pagination.page} de {data.pagination.pages}</p>
        <div className="flex gap-2">
          <Button variant="secondary" type="button" disabled={filters.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}>Anterior</Button>
          <Button type="button" disabled={filters.page >= data.pagination.pages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}>Siguiente</Button>
        </div>
      </div>
    </div>
  );
}
