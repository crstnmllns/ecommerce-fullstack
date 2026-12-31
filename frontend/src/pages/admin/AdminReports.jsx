import { useEffect, useState } from 'react';
import { downloadAdminOrders, getAdminSummary } from '../../services/adminApi';
import AdminFilters from '../../components/admin/AdminFilters';
import AdminKpi from '../../components/admin/AdminKpi';
import AdminTable from '../../components/admin/AdminTable';
import { Button } from '../../components/ui/Button';

const clp = (value) => `$${Number(value || 0).toLocaleString('es-CL')}`;

export default function AdminReports() {
  const [filters, setFilters] = useState({ period: 'month' });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
        setError(requestError.response?.data?.message || requestError.message || 'No se pudo cargar el reporte.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters]);

  const updateFilters = (patch) => setFilters((current) => ({ ...current, ...patch }));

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

  const statusColumns = [
    { key: 'label', label: 'Estado', className: 'px-5 py-4 font-semibold' },
    { key: 'value', label: 'Órdenes', render: (row) => row.value }
  ];

  const statusRows = summary ? [
    { label: 'Pagadas', value: summary.kpis.totalOrders },
    { label: 'Pendientes', value: summary.statuses.pending || 0 },
    { label: 'Fallidas', value: summary.statuses.failed || 0 },
    { label: 'Expiradas', value: summary.statuses.expired || 0 },
    { label: 'Con reembolso', value: summary.statuses.refunded || 0 }
  ] : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-graphite-900">Reportes</h1>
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
        <Button type="button" variant="outline" onClick={handleExport}>Exportar CSV</Button>
      </div>

      {exportMessage && <p role="status" className="rounded-lg border border-accent-100 bg-accent-50 px-4 py-3 text-sm text-accent-700">{exportMessage}</p>}
      {exportError && <p role="alert" className="ui-alert-error">{exportError}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminKpi label="Ingresos brutos" value={clp(summary?.kpis.grossRevenue)} />
        <AdminKpi label="Ingresos netos" value={clp(summary?.kpis.netRevenue)} />
        <AdminKpi label="Reembolsado" value={clp(summary?.kpis.refundedAmount)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-black text-graphite-900">Órdenes por estado</h2>
          <AdminTable columns={statusColumns} rows={statusRows} loading={loading} emptyMessage="Sin órdenes en el período." />
        </section>
        <section>
          <h2 className="mb-3 text-lg font-black text-graphite-900">Ventas por categoría</h2>
          <AdminTable
            columns={[
              { key: '_id', label: 'Categoría', className: 'px-5 py-4 font-semibold' },
              { key: 'quantity', label: 'Unidades', render: (row) => row.quantity },
              { key: 'revenue', label: 'Ingresos', className: 'font-bold', render: (row) => clp(row.revenue) }
            ]}
            rows={summary?.categoryPerformance || []}
            loading={loading}
            emptyMessage="Sin categorías con ventas en el período."
          />
        </section>
      </div>
    </div>
  );
}
