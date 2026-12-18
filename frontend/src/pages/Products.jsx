import { useState, useEffect, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { useNavigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import SectionHeading from '../components/SectionHeading';
import { Button } from '../components/ui/Button';

export default function Products() {
  const [list, setList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const { addToCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get('/products');
      setList(data);
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'No se pudo cargar el catálogo. Inténtalo nuevamente.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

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
      <div className="ui-container py-10 sm:py-14">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          eyebrow="Colección"
          title="Nuestros Productos"
          description="Selecciona tu próximo producto y agrégalo al carrito."
        />

        {user && (
          <Link
            to="/products/new"
            className="ui-button-primary w-full sm:w-auto"
          >
            Crear Producto
          </Link>
        )}
      </div>

      {actionError && <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>}
      {isLoading ? (
        <div role="status" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-96 animate-pulse rounded-card bg-slate-100" />
          ))}
        </div>
      ) : loadError ? (
        <div className="ui-card mx-auto max-w-xl space-y-4 p-8 text-center">
          <p role="alert" className="text-red-700">{loadError}</p>
          <Button
            type="button"
            onClick={loadProducts}
          >
            Reintentar
          </Button>
        </div>
      ) : list.length === 0 ? (
        <div className="ui-card mx-auto max-w-xl p-10 text-center">
          <p role="status" className="text-ink-500">No hay productos disponibles por ahora.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
          {list.map(p => (
            <ProductCard
              key={p._id}
              product={p}
              onAdd={addToCart}
              canManage={Boolean(user)}
              isDeleting={isDeleting}
              onEdit={() => navigate(`/products/${p._id}/edit`)}
              onDelete={() => handleDelete(p._id)}
            />
          ))}
        </div>
      )}
      </div>
    </main>
  );
}
