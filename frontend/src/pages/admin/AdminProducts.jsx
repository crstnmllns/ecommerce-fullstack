import { useEffect, useState } from 'react';
import { getAdminProducts } from '../../services/adminApi';
import AdminFilters from '../../components/admin/AdminFilters';
import AdminTable from '../../components/admin/AdminTable';

const clp = (value) => `$${Number(value || 0).toLocaleString('es-CL')}`;

export default function AdminProducts() {
  const [filters, setFilters] = useState({});
  const [data, setData] = useState({ products: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminProducts(filters, { signal: controller.signal })
      .then(setData)
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(requestError.response?.data?.message || requestError.message || 'No se pudo cargar el rendimiento.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters]);

  const columns = [
    { key: 'name', label: 'Producto', className: 'px-5 py-4 font-semibold', render: (product) => product.name },
    { key: 'category', label: 'Categoría', render: (product) => product.category || 'Sin categoría' },
    { key: 'stock', label: 'Stock', render: (product) => product.stock },
    { key: 'quantity', label: 'Vendidos', render: (product) => product.quantity },
    { key: 'revenue', label: 'Ingresos', className: 'font-bold', render: (product) => clp(product.revenue) }
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-graphite-900">Productos</h1>
      </div>
      <AdminFilters filters={filters} onChange={(patch) => setFilters((current) => ({ ...current, ...patch }))} />
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <AdminTable
        columns={columns}
        rows={data.products}
        loading={loading}
        emptyMessage="No hay productos en el catálogo."
      />
    </div>
  );
}
