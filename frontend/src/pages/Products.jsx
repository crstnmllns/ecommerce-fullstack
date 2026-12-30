import { useState, useEffect, useContext, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import ProductCard from '../components/ProductCard';
import SectionHeading from '../components/SectionHeading';
import { Button } from '../components/ui/Button';

const CATEGORY_OPTIONS = ['Zapatillas', 'Televisores', 'Parlantes'];

export default function Products() {
  const [list, setList] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const { addToCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() || '';
  const category = searchParams.get('category')?.trim() || '';
  const page = Math.max(Number(searchParams.get('page')) || 1, 1);
  const [searchInput, setSearchInput] = useState(query);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const params = { page };
      if (query) params.q = query;
      if (category) params.category = category;
      const { data } = await api.get('/products', { params });
      const products = Array.isArray(data) ? data : data?.products || [];
      setList(products);
      setPagination(Array.isArray(data)
        ? { page: 1, limit: products.length, total: products.length, pages: products.length > 0 ? 1 : 0 }
        : data?.pagination || { page, limit: 12, total: products.length, pages: 0 });
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'No se pudo cargar el catálogo. Inténtalo nuevamente.'));
    } finally {
      setIsLoading(false);
    }
  }, [category, page, query]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const updateFilters = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') next.delete(key);
      else next.set(key, String(value));
    });
    setSearchParams(next);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    updateFilters({ q: searchInput.trim(), page: undefined });
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const categoryOptions = [...new Set([
    ...CATEGORY_OPTIONS,
    ...(category ? [category] : [])
  ])];

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    setActionError('');
    setIsDeleting(true);
    try {
      await api.delete(`/products/${id}`);
      setList((currentList) => currentList.filter((product) => product._id !== id));
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'No se pudo eliminar el producto. Inténtalo nuevamente.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="flex-1">
      <div className="ui-container py-12 sm:py-16">
      <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          eyebrow="Colección"
          title="Nuestros Productos"
          description="Selecciona tu próximo producto y agrégalo al carrito."
        />

        {isAdmin && (
          <Link
            to="/products/new"
            className="ui-button-accent w-full sm:w-auto"
          >
            Crear Producto
          </Link>
        )}
      </div>

      <form
        id="catalog-search"
        onSubmit={handleSearchSubmit}
        className="mb-8 grid gap-3 rounded-[1.5rem] border border-sand-200 bg-white p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_220px_auto_auto] sm:items-end"
      >
        <div className="space-y-1">
          <label htmlFor="catalog-search-input" className="text-xs font-bold uppercase tracking-[0.14em] text-graphite-500">
            Buscar
          </label>
          <input
            id="catalog-search-input"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Nombre, descripción o categoría"
            className="h-11 w-full rounded-lg border border-sand-200 bg-white px-4 text-sm text-graphite-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="catalog-category-filter" className="text-xs font-bold uppercase tracking-[0.14em] text-graphite-500">
            Categoría
          </label>
          <select
            id="catalog-category-filter"
            value={category}
            onChange={(event) => updateFilters({ category: event.target.value, page: undefined })}
            className="h-11 w-full rounded-lg border border-sand-200 bg-white px-3 text-sm text-graphite-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
          >
            <option value="">Todas</option>
            {categoryOptions.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <Button type="submit">Buscar</Button>
        <Button type="button" variant="outline" onClick={clearFilters}>Limpiar</Button>
      </form>

      {!isLoading && !loadError && (
        <p role="status" className="mb-5 text-sm font-semibold text-graphite-500">
          {pagination.total} {pagination.total === 1 ? 'producto encontrado' : 'productos encontrados'}
        </p>
      )}

      {actionError && <p role="alert" className="ui-alert-error mb-5">{actionError}</p>}
      {isLoading ? (
        <div role="status" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-96 animate-pulse rounded-[1.75rem] bg-sand-100" />
          ))}
        </div>
      ) : loadError ? (
        <div className="ui-store-card mx-auto max-w-xl space-y-4 p-8 text-center">
          <p role="alert" className="text-red-700">{loadError}</p>
          <Button
            type="button"
            onClick={loadProducts}
          >
            Reintentar
          </Button>
        </div>
      ) : list.length === 0 ? (
        <div className="ui-store-card mx-auto max-w-xl p-10 text-center">
          <p role="status" className="ui-store-muted">
            {query || category
              ? 'No encontramos productos para esos filtros.'
              : 'No hay productos disponibles por ahora.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
            {list.map(p => (
              <ProductCard
                key={p._id}
                product={p}
                onAdd={addToCart}
                canManage={isAdmin}
                isDeleting={isDeleting}
                onEdit={() => navigate(`/products/${p._id}/edit`)}
                onDelete={() => handleDelete(p._id)}
              />
            ))}
          </div>
          {pagination.pages > 1 && (
            <nav aria-label="Paginación del catálogo" className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Button
                type="button"
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => updateFilters({ page: pagination.page - 1 })}
              >
                Anterior
              </Button>
              <span className="text-sm font-bold text-graphite-700">
                Página {pagination.page} de {pagination.pages}
              </span>
              <Button
                type="button"
                variant="outline"
                disabled={pagination.page >= pagination.pages}
                onClick={() => updateFilters({ page: pagination.page + 1 })}
              >
                Siguiente
              </Button>
            </nav>
          )}
        </>
      )}
      </div>
    </main>
  );
}
