import { useEffect, useState } from 'react';
import { getAdminProducts } from '../../services/adminApi';

export default function AdminProducts() {
  const [filters, setFilters] = useState({});
  const [data, setData] = useState({ products: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminProducts(filters)
      .then(setData)
      .catch((requestError) => setError(requestError.response?.data?.message || 'No se pudo cargar el rendimiento.'));
  }, [filters]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-ink-900">Productos</h1>
      </div>
      <div className="flex gap-2">
        <input type="date" aria-label="Desde" value={filters.from || ''} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
        <input type="date" aria-label="Hasta" value={filters.to || ''} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value || undefined }))} className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm" />
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-card border border-slate-200 bg-white">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-ink-500">
            <tr><th className="px-5 py-4">Producto</th><th>Categoría</th><th>Stock</th><th>Vendidos</th><th>Ingresos</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.products.map((product) => (
              <tr key={product._id}>
                <td className="px-5 py-4 font-semibold">{product.name}</td>
                <td>{product.category || 'Sin categoría'}</td>
                <td>{product.stock}</td>
                <td>{product.quantity}</td>
                <td className="font-bold">${Number(product.revenue).toLocaleString('es-CL')}</td>
              </tr>
            ))}
            {data.products.length === 0 && (
              <tr><td colSpan="5" className="py-10 text-center text-ink-500">Sin productos con ventas reales en el período.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
