import { useEffect, useState } from 'react';
import {
  downloadAdminOrders,
  getAdminSummary,
  syncHistoricalStripe
} from '../../services/adminApi';
import AdminKpi from '../../components/admin/AdminKpi';
import SalesChart from '../../components/admin/SalesChart';
import AdminFilters from '../../components/admin/AdminFilters';
import { Button } from '../../components/ui/Button';

const clp = (value) => `$${Number(value || 0).toLocaleString('es-CL')}`;

export default function AdminDashboard() {
  const [filters, setFilters] = useState({ period: 'day' });
  const [reloadKey, setReloadKey] = useState(0);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncMessage, setSyncMessage] = useState('');
  const [syncError, setSyncError] = useState('');
  const [exportMessage, setExportMessage] = useState('');
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setSummary(null);
    getAdminSummary(filters, { signal: controller.signal })
      .then(setSummary)
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(requestError.response?.data?.message || requestError.message || 'No se pudo cargar el resumen.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, reloadKey]);

  const updateFilters = (patch) => setFilters((current) => ({ ...current, ...patch }));

  const handleSync = async () => {
    setSyncMessage('');
    setSyncError('');
    try {
      const result = await syncHistoricalStripe();
      setSyncMessage(`Sincronizados ${result.sessionsMatched} pedidos y ${result.refundsMatched} reembolsos.`);
      setReloadKey((current) => current + 1);
    } catch (requestError) {
      setSyncError(requestError.response?.data?.message || requestError.message || 'No se pudo sincronizar Stripe.');
    }
  };

  const handleExport = async () => {
    setExportMessage('');
    setExportError('');
    try {
      const result = await downloadAdminOrders(filters);
      setExportMessage(result.truncated
        ? `Exportación parcial: se descargaron las primeras órdenes de ${result.total}.`
        : `Exportadas ${result.total} órdenes.`);
    } catch (requestError) {
      setExportError(requestError.message || 'No se pudo exportar el reporte.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-700">Administración</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-graphite-900">Resumen</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdminFilters filters={filters} onChange={updateFilters}>
            <select
              aria-label="Periodo"
              value={filters.period}
              onChange={(event) => updateFilters({ period: event.target.value })}
              className="h-11 rounded-lg border border-sand-300 bg-white px-3 text-sm"
            >
              <option value="day">Día</option>
              <option value="week">Semana</option>
              <option value="month">Mes</option>
              <option value="year">Año</option>
            </select>
          </AdminFilters>
          <Button type="button" variant="outline" onClick={handleExport}>Exportar</Button>
          <Button type="button" onClick={handleSync}>Sincronizar Stripe</Button>
        </div>
      </div>

      {syncMessage && <p role="status" className="rounded-lg border border-accent-100 bg-accent-50 px-4 py-3 text-sm text-accent-700">{syncMessage}</p>}
      {syncError && <p role="alert" className="ui-alert-error">{syncError}</p>}
      {exportMessage && <p role="status" className="rounded-lg border border-accent-100 bg-accent-50 px-4 py-3 text-sm text-accent-700">{exportMessage}</p>}
      {exportError && <p role="alert" className="ui-alert-error">{exportError}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {loading ? (
        <div className="h-64 animate-pulse rounded-card bg-sand-100" />
      ) : summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminKpi label="Ingresos netos" value={clp(summary.kpis.netRevenue)} detail={`Bruto ${clp(summary.kpis.grossRevenue)} · Reembolsado ${clp(summary.kpis.refundedAmount)}`} />
            <AdminKpi label="Órdenes pagadas" value={summary.kpis.totalOrders} detail={`${summary.statuses.pending || 0} pendientes`} />
            <AdminKpi label="Ticket promedio" value={clp(summary.kpis.averageTicket)} />
            <AdminKpi label="Clientes" value={summary.kpis.totalCustomers} detail={`${summary.kpis.recurringCustomers} recurrentes · ${summary.kpis.newCustomers} nuevos en el período`} />
          </div>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,.7fr)]">
            <article className="rounded-card border border-sand-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-graphite-500">Tendencia</p>
                  <h2 className="mt-1 text-lg font-black text-graphite-900">Ventas por período</h2>
                </div>
              </div>
              <SalesChart data={summary.trend} period={filters.period} />
            </article>

            <article className="rounded-card border border-sand-200 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-graphite-500">Ventas por categoría</p>
              <div className="mt-5 space-y-4">
                {summary.categoryPerformance.map((category) => (
                  <div key={category._id}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="truncate font-semibold text-graphite-700">{category._id}</span>
                      <span className="font-black">{clp(category.revenue)}</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-100">
                      <div
                        className="h-full rounded-full bg-accent-600"
                        style={{ width: `${Math.max(6, Math.min(100, (category.revenue / Math.max(...summary.categoryPerformance.map((row) => row.revenue), 1)) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
                {summary.categoryPerformance.length === 0 && (
                  <p className="text-sm text-graphite-500">Sin categorías con ventas reales.</p>
                )}
              </div>
            </article>
          </section>

          <section className="rounded-card border border-sand-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-graphite-500">Productos</p>
            <h2 className="mt-1 text-lg font-black text-graphite-900">Más vendidos</h2>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-sand-200 text-xs uppercase tracking-wider text-graphite-500">
                  <tr>
                    <th className="py-3">Producto</th>
                    <th>Categoría</th>
                    <th>Cantidad</th>
                    <th>Ingresos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {summary.topProducts.map((product) => (
                    <tr key={product._id}>
                      <td className="py-4 font-semibold">{product.name}</td>
                      <td>{product.category || 'Sin categoría'}</td>
                      <td>{product.quantity}</td>
                      <td className="font-bold">{clp(product.revenue)}</td>
                    </tr>
                  ))}
                  {summary.topProducts.length === 0 && (
                    <tr><td colSpan="4" className="py-8 text-center text-graphite-500">Sin ventas registradas.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
