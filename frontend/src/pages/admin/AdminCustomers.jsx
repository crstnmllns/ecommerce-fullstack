import { useEffect, useState } from 'react';
import { getAdminCustomers } from '../../services/adminApi';
import AdminKpi from '../../components/admin/AdminKpi';

export default function AdminCustomers() {
  const [filters, setFilters] = useState({});
  const [data, setData] = useState({ customers: [], totalCustomers: 0, newCustomers: 0, recurringCustomers: 0 });
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminCustomers(filters)
      .then(setData)
      .catch((requestError) => setError(requestError.response?.data?.message || 'No se pudieron cargar los clientes.'));
  }, [filters]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-ink-900">Clientes</h1>
      </div>
      <div className="flex gap-2">
        <input type="date" aria-label="Desde" value={filters.from || ''} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        <input type="date" aria-label="Hasta" value={filters.to || ''} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <AdminKpi label="Clientes totales" value={data.totalCustomers} />
        <AdminKpi label="Clientes nuevos" value={data.newCustomers} />
        <AdminKpi label="Clientes recurrentes" value={data.recurringCustomers} />
      </div>
      <div className="overflow-x-auto rounded-card border border-slate-200 bg-white">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-ink-500">
            <tr><th className="px-5 py-4">Cliente</th><th>Email</th><th>Órdenes</th><th>Ingresos netos</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.customers.map((customer) => (
              <tr key={customer._id}>
                <td className="px-5 py-4 font-semibold">{customer.name}</td>
                <td>{customer.email}</td>
                <td>{customer.orders}</td>
                <td className="font-bold">${Number(customer.revenue).toLocaleString('es-CL')}</td>
              </tr>
            ))}
            {data.customers.length === 0 && (
              <tr><td colSpan="4" className="py-10 text-center text-ink-500">Sin clientes reales con compras en el período.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
