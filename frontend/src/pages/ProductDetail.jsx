import { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [prod, setProd] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isNotFound, setIsNotFound] = useState(false);
  const [actionError, setActionError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const { addToCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    let active = true;
    setProd(null);
    setLoadError('');
    setIsNotFound(false);
    setActionError('');
    setIsLoading(true);

    api.get(`/products/${id}`)
      .then(({ data }) => {
        if (active) setProd(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 404) {
          setIsNotFound(true);
          return;
        }
        setLoadError(getApiErrorMessage(error, 'No se pudo cargar el producto. Inténtalo nuevamente.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const handleDelete = async () => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    setActionError('');
    setIsDeleting(true);
    try {
      await api.delete(`/products/${id}`);
      navigate('/products');
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'No se pudo eliminar el producto. Inténtalo nuevamente.'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <p role="status" className="text-center mt-20">Cargando producto...</p>;
  }

  if (isNotFound) {
    return (
      <main className="mx-auto mt-12 max-w-xl space-y-4 text-center">
        <h1 className="text-2xl font-bold">Producto no encontrado</h1>
        <p className="text-gray-600">El producto ya no está disponible.</p>
        <Link to="/products" className="text-indigo-600 underline">Volver al catálogo</Link>
      </main>
    );
  }

  if (loadError || !prod) {
    return (
      <main className="mx-auto mt-12 max-w-xl space-y-4 text-center">
        <p role="alert" className="text-red-600">
          {loadError || 'No se pudo cargar el producto.'}
        </p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
        >
          Reintentar
        </button>
        <div>
          <Link to="/products" className="text-indigo-600 underline">Volver al catálogo</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto p-6 flex flex-col lg:flex-row gap-8">
      <div className="flex-1">
        <img
          src={prod.imageURL}
          alt={prod.name}
          className="w-full h-auto rounded-lg shadow-lg object-cover"
        />
      </div>
      <div className="flex-1 flex flex-col">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">{prod.name}</h2>
        <p className="text-gray-700 mb-6 flex-1">{prod.description}</p>
        <p className="text-2xl font-semibold text-indigo-600 mb-6">
          ${prod.price.toLocaleString()}
        </p>
        {actionError && <p role="alert" className="mb-4 text-red-600">{actionError}</p>}
        <button
          onClick={() => addToCart(prod)}
          className="px-5 py-3 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700 transition mb-4"
        >
          Añadir al carrito
        </button>

        {user && (
          <div className="flex space-x-4">
            <Link
              to={`/products/${prod._id}/edit`}
              className="flex-1 px-5 py-3 bg-yellow-400 text-white rounded-lg hover:bg-yellow-500 transition text-center"
            >
              Editar
            </Link>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex-1 px-5 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
