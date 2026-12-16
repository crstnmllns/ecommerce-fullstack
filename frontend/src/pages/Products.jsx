import { useState, useEffect, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';

export default function Products() {
  const [list, setList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const { addToCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);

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
    <main className="mx-auto max-w-7xl px-3 py-5 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-800 sm:text-3xl">Nuestros Productos</h1>

        {user && (
          <Link
            to="/products/new"
            className="w-full rounded bg-green-600 px-4 py-2 text-center text-white transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 sm:w-auto"
          >
            Crear Producto
          </Link>
        )}
      </div>

      {actionError && <p role="alert" className="mb-4 text-red-600">{actionError}</p>}
      {isLoading ? (
        <p role="status" className="text-center text-gray-600">Cargando productos...</p>
      ) : loadError ? (
        <div className="space-y-3 text-center">
          <p role="alert" className="text-red-600">{loadError}</p>
          <button
            type="button"
            onClick={loadProducts}
            className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
          >
            Reintentar
          </button>
        </div>
      ) : list.length === 0 ? (
        <p role="status" className="text-center text-gray-600">No hay productos disponibles por ahora.</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
          {list.map(p => (
            <div
              key={p._id}
              className="bg-white rounded-lg shadow hover:shadow-lg transition flex flex-col"
            >
              <Link to={`/product/${p._id}`} aria-label={`Ver ${p.name}`}>
                <div
                  className="h-48 bg-cover bg-center rounded-t-lg"
                  style={{ backgroundImage: `url(${p.imageURL})` }}
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col">
                <h2 className="text-xl font-semibold text-gray-800 mb-2">{p.name}</h2>
                <p className="text-gray-600 mb-4 flex-1">${p.price.toLocaleString()}</p>
                <div className="mt-auto flex flex-col gap-2 sm:flex-row">
                  <button
                    onClick={() => addToCart(p)}
                    aria-label={`Añadir ${p.name} al carrito`}
                    className="flex-1 rounded bg-indigo-600 px-4 py-2 text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    Añadir al carrito
                  </button>
                  <Link
                    to={`/product/${p._id}`}
                    className="flex-1 rounded border border-indigo-600 px-4 py-2 text-center text-indigo-600 transition hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    Ver detalle
                  </Link>
                </div>

                {user && (
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Link
                      to={`/products/${p._id}/edit`}
                      className="flex-1 px-3 py-1 bg-yellow-400 text-white rounded hover:bg-yellow-500 transition text-center"
                    >
                      Editar
                    </Link>
                    <button
                      onClick={() => handleDelete(p._id)}
                      disabled={isDeleting}
                      className="flex-1 px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isDeleting ? 'Eliminando...' : 'Eliminar'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
