import { useCallback, useEffect, useState } from 'react';
import { getAdminOrders } from '../../services/adminApi';
import { Button } from '../../components/ui/Button';

const formatDate = (value) => value ? new Date(value).toLocaleString('es-CL') : '-';

export default function AdminOrders() {
  const [filters, setFilters] = useState({ page: 1, limit: 20 });
  const [data, setData] = useState({ orders: [], pagination: { page: 1, pages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getAdminOrders(filters));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'No se pudieron cargar las órdenes.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-ink-900">Órdenes</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        <input type="date" aria-label="Desde" value={filters.from || ''} onChange={(event) => setFilters((current) => ({ ...current, page: 1, from: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        <input type="date" aria-label="Hasta" value={filters.to || ''} onChange={(event) => setFilters((current) => ({ ...current, page: 1, to: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        <select aria-label="Estado" value={filters.status || ''} onChange={(event) => setFilters((current) => ({ ...current, page: 1, status: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm">
          <option value="">Todos los estados</option>
          <option value="pending">Pendiente</option>
          <option value="paid">Pagada</option>
          <option value="failed">Fallida</option>
          <option value="expired">Expirada</option>
        </select>
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-card border border-slate-200 bg-white">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-ink-500">
            <tr>
              <th className="px-5 py-4">Orden</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Pago</th>
              <th>Reembolso</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.orders.map((order) => (
              <tr key={order._id}>
                <td className="px-5 py-4 font-mono text-xs">{order._id}</td>
                <td>{formatDate(order.createdAt)}</td>
                <td>{order.userId?.email || 'Invitado'}</td>
                <td className="font-bold">${Number(order.totalAmount).toLocaleString('es-CL')}</td>
                <td>{order.status}</td>
                <td>{order.paymentStatus}</td>
                <td>{order.refundStatus}</td>
              </tr>
            ))}
            {!loading && data.orders.length === 0 && (
              <tr><td colSpan="7" className="py-10 text-center text-ink-500">No hay órdenes reales en el período seleccionado.</td></tr>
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
