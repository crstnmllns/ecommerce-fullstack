import { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { Button } from '../components/ui/Button';
import StatusState from '../components/StatusState';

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
  const isAdmin = user?.role === 'admin';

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
    return <StatusState eyebrow="Producto" title="Cargando producto..." description="Estamos preparando los detalles." tone="neutral" />;
  }

  if (isNotFound) {
    return (
      <StatusState
        eyebrow="404"
        title="Producto no encontrado"
        description="El producto ya no está disponible."
        actionLabel="Volver al catálogo"
        actionTo="/products"
      />
    );
  }

  if (loadError || !prod) {
    return (
      <StatusState
        eyebrow="Error"
        title="No se pudo cargar"
        description={loadError || 'No se pudo cargar el producto.'}
        tone="danger"
        actionLabel="Reintentar"
        onAction={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  return (
    <main className="ui-container flex-1 py-8 sm:py-12">
      <Link to="/products" className="mb-6 inline-flex text-sm font-bold text-graphite-500 hover:text-accent-700">
        ← Volver al catálogo
      </Link>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)] lg:items-start">
      <div className="ui-store-card overflow-hidden border border-sand-200 bg-sand-100 p-3">
        <img
          src={prod.imageURL}
          alt={prod.name}
          loading="lazy"
          decoding="async"
          className="aspect-[4/5] h-full w-full rounded-[1.25rem] object-cover"
        />
      </div>
      <section className="ui-store-card p-6 sm:p-8 lg:sticky lg:top-28">
        <p className="ui-eyebrow mb-3">Producto</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-graphite-900 sm:text-4xl">{prod.name}</h1>
        {prod.description && <p className="mt-5 leading-7 text-graphite-500">{prod.description}</p>}
        <p className="mt-7 text-3xl font-black tracking-tight text-accent-700">
          ${prod.price.toLocaleString()}
        </p>
        {actionError && <p role="alert" className="ui-alert-error mt-5">{actionError}</p>}
        <Button
          type="button"
          onClick={() => addToCart(prod)}
          className="mt-6 w-full"
          disabled={Number(prod.stock) <= 0}
        >
          {Number(prod.stock) <= 0 ? 'Sin stock' : 'Añadir al carrito'}
        </Button>

        {isAdmin && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Link
              to={`/products/${prod._id}/edit`}
              className="ui-button-secondary"
            >
              Editar
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </div>
        )}
      </section>
      </div>
    </main>
  );
}
