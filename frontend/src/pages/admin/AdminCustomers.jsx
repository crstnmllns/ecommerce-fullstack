import { useEffect, useState } from 'react';
import { getAdminCustomers } from '../../services/adminApi';
import AdminKpi from '../../components/admin/AdminKpi';
import AdminFilters from '../../components/admin/AdminFilters';
import AdminTable from '../../components/admin/AdminTable';

const clp = (value) => `$${Number(value || 0).toLocaleString('es-CL')}`;

export default function AdminCustomers() {
  const [filters, setFilters] = useState({});
  const [data, setData] = useState({ customers: [], totalCustomers: 0, newCustomers: 0, recurringCustomers: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminCustomers(filters, { signal: controller.signal })
      .then(setData)
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(requestError.response?.data?.message || requestError.message || 'No se pudieron cargar los clientes.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters]);

  const columns = [
    { key: 'name', label: 'Cliente', className: 'px-5 py-4 font-semibold', render: (customer) => customer.name || '-' },
    { key: 'email', label: 'Email', render: (customer) => customer.email || '-' },
    { key: 'orders', label: 'Órdenes', render: (customer) => customer.orders },
    { key: 'revenue', label: 'Ingresos netos', className: 'font-bold', render: (customer) => clp(customer.revenue) }
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-graphite-900">Clientes</h1>
      </div>
      <AdminFilters filters={filters} onChange={(patch) => setFilters((current) => ({ ...current, ...patch }))} />
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <AdminKpi label="Clientes con compras" value={data.totalCustomers} detail="En el período seleccionado" />
        <AdminKpi label="Clientes nuevos" value={data.newCustomers} detail="Registrados en el período" />
        <AdminKpi label="Clientes recurrentes" value={data.recurringCustomers} detail="Más de una orden en el período" />
      </div>
      <AdminTable
        columns={columns}
        rows={data.customers}
        loading={loading}
        emptyMessage="Sin clientes con compras en el período."
      />
    </div>
  );
}
