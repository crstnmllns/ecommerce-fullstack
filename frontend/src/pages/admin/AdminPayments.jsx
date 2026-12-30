import { useEffect, useState } from 'react';
import { getAdminPayments } from '../../services/adminApi';
import { Button } from '../../components/ui/Button';
import AdminFilters from '../../components/admin/AdminFilters';
import AdminTable from '../../components/admin/AdminTable';
import StatusBadge from '../../components/admin/StatusBadge';

const clp = (value) => `$${Number(value || 0).toLocaleString('es-CL')}`;

export default function AdminPayments() {
  const [filters, setFilters] = useState({ page: 1, limit: 20 });
  const [data, setData] = useState({ payments: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminPayments(filters, { signal: controller.signal })
      .then(setData)
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(requestError.response?.data?.message || requestError.message || 'No se pudieron cargar los pagos.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters]);

  const updateFilters = (patch) => setFilters((current) => ({ ...current, ...patch }));
  const pages = Math.max(data.pagination.pages || 0, 1);

  const columns = [
    { key: 'stripeSessionId', label: 'Sesión Stripe', className: 'px-5 py-4 font-mono text-xs', render: (payment) => payment.stripeSessionId },
    { key: 'stripePaymentIntentId', label: 'PaymentIntent', className: 'font-mono text-xs', render: (payment) => payment.stripePaymentIntentId || '-' },
    { key: 'status', label: 'Pedido', render: (payment) => <StatusBadge value={payment.status} /> },
    { key: 'paymentStatus', label: 'Pago', render: (payment) => <StatusBadge value={payment.paymentStatus} /> },
    { key: 'refundStatus', label: 'Reembolso', render: (payment) => <StatusBadge value={payment.refundStatus} /> },
    { key: 'totalAmount', label: 'Importe', className: 'font-bold', render: (payment) => clp(payment.totalAmount) },
    { key: 'refundedAmount', label: 'Reembolsado', render: (payment) => clp(payment.refundedAmount) },
    { key: 'netAmount', label: 'Neto', className: 'font-bold', render: (payment) => clp(payment.netAmount ?? payment.totalAmount - payment.refundedAmount) }
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-graphite-900">Pagos y reembolsos</h1>
      </div>
      <AdminFilters filters={filters} onChange={(patch) => updateFilters({ ...patch, page: 1 })}>
        <select
          aria-label="Reembolso"
          value={filters.refundStatus || ''}
          onChange={(event) => updateFilters({ refundStatus: event.target.value, page: 1 })}
          className="h-11 rounded-lg border border-sand-300 bg-white px-3 text-sm"
        >
          <option value="">Todos los reembolsos</option>
          <option value="none">Sin reembolso</option>
          <option value="partial">Parcial</option>
          <option value="refunded">Total</option>
        </select>
      </AdminFilters>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <AdminTable
        columns={columns}
        rows={data.payments}
        loading={loading}
        minWidth="900px"
        emptyMessage="Sin pagos registrados."
      />
      <div className="flex items-center justify-between">
        <p className="text-sm text-graphite-500">
          Página {data.pagination.page} de {pages} · {data.pagination.total || 0} pagos
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" type="button" disabled={filters.page <= 1} onClick={() => updateFilters({ page: filters.page - 1 })}>Anterior</Button>
          <Button type="button" disabled={filters.page >= pages} onClick={() => updateFilters({ page: filters.page + 1 })}>Siguiente</Button>
        </div>
      </div>
    </div>
  );
}
