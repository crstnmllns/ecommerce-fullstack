import { useEffect, useState } from 'react';
import { getAdminOrders } from '../../services/adminApi';
import { Button } from '../../components/ui/Button';
import AdminFilters from '../../components/admin/AdminFilters';
import AdminTable from '../../components/admin/AdminTable';
import StatusBadge from '../../components/admin/StatusBadge';

const clp = (value) => `$${Number(value || 0).toLocaleString('es-CL')}`;
const formatDate = (value) => value ? new Date(value).toLocaleString('es-CL') : '-';

export default function AdminOrders() {
  const [filters, setFilters] = useState({ page: 1, limit: 20 });
  const [data, setData] = useState({ orders: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminOrders(filters, { signal: controller.signal })
      .then(setData)
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(requestError.response?.data?.message || requestError.message || 'No se pudieron cargar las órdenes.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters]);

  const updateFilters = (patch) => setFilters((current) => ({ ...current, ...patch }));
  const pages = Math.max(data.pagination.pages || 0, 1);

  const columns = [
    { key: '_id', label: 'Orden', className: 'px-5 py-4 font-mono text-xs', render: (order) => order._id },
    { key: 'createdAt', label: 'Fecha', render: (order) => formatDate(order.createdAt) },
    { key: 'customer', label: 'Cliente', render: (order) => order.userId?.email || 'Invitado' },
    { key: 'totalAmount', label: 'Total', className: 'font-bold', render: (order) => clp(order.totalAmount) },
    { key: 'status', label: 'Estado', render: (order) => <StatusBadge value={order.status} /> },
    { key: 'paymentStatus', label: 'Pago', render: (order) => <StatusBadge value={order.paymentStatus} /> },
    { key: 'refundStatus', label: 'Reembolso', render: (order) => <StatusBadge value={order.refundStatus} /> }
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-graphite-900">Órdenes</h1>
      </div>
      <AdminFilters filters={filters} onChange={(patch) => updateFilters({ ...patch, page: 1 })}>
        <select
          aria-label="Estado"
          value={filters.status || ''}
          onChange={(event) => updateFilters({ status: event.target.value, page: 1 })}
          className="h-11 rounded-lg border border-sand-300 bg-white px-3 text-sm"
        >
          <option value="">Todos los estados</option>
          <option value="pending">Pendiente</option>
          <option value="paid">Pagada</option>
          <option value="failed">Fallida</option>
          <option value="expired">Expirada</option>
        </select>
      </AdminFilters>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <AdminTable
        columns={columns}
        rows={data.orders}
        loading={loading}
        minWidth="800px"
        emptyMessage="No hay órdenes en el período seleccionado."
      />
      <div className="flex items-center justify-between">
        <p className="text-sm text-graphite-500">
          Página {data.pagination.page} de {pages} · {data.pagination.total || 0} órdenes
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" type="button" disabled={filters.page <= 1} onClick={() => updateFilters({ page: filters.page - 1 })}>Anterior</Button>
          <Button type="button" disabled={filters.page >= pages} onClick={() => updateFilters({ page: filters.page + 1 })}>Siguiente</Button>
        </div>
      </div>
    </div>
  );
}
