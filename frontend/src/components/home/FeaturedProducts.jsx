import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { CartContext } from '../../context/CartContext';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import ProductCard from '../ProductCard';

const MAX_PRODUCTS = 4;

export default function FeaturedProducts() {
  const { addToCart } = useContext(CartContext);
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setStatus('loading');
    setError('');

    api.get('/products', { signal: controller.signal })
      .then(({ data }) => {
        if (!active) return;
        const items = Array.isArray(data) ? data : data?.products;
        setProducts(Array.isArray(items) ? items.slice(0, MAX_PRODUCTS) : []);
        setStatus('ready');
      })
      .catch((requestError) => {
        if (!active || requestError?.code === 'ERR_CANCELED') return;
        setError(getApiErrorMessage(requestError, 'No se pudo cargar la selección destacada.'));
        setStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  return (
    <section aria-label="Productos destacados" className="ui-store-section bg-white">
      <div className="ui-container">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="ui-eyebrow">Selección de la casa</p>
            <h2 className="ui-page-heading mt-3 lg:text-5xl">Destacados para empezar</h2>
            <p className="ui-muted-text mt-4">
              Productos reales del catálogo, elegidos para mostrar lo mejor de la tienda.
            </p>
          </div>
          <Link to="/products" className="ui-button-ink self-start sm:self-auto">
            Ver todos los productos
          </Link>
        </div>

        <div className="mt-10">
          {status === 'loading' && (
            <div role="status" aria-label="Cargando productos destacados" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: MAX_PRODUCTS }).map((_, index) => (
                <div key={index} className="h-[26rem] animate-pulse rounded-[1.5rem] bg-sand-100" />
              ))}
            </div>
          )}

          {status === 'error' && (
            <div role="alert" className="ui-store-card mx-auto max-w-xl p-8 text-center">
              <p className="font-bold text-graphite-900">{error}</p>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="ui-button-accent mt-6">
                Reintentar
              </button>
            </div>
          )}

          {status === 'ready' && products.length === 0 && (
            <div role="status" className="ui-store-card mx-auto max-w-xl p-8 text-center">
              <p className="ui-muted-text">Todavía no hay productos destacados disponibles.</p>
              <Link to="/products" className="ui-button-accent mt-6">Ver catálogo</Link>
            </div>
          )}

          {status === 'ready' && products.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} onAdd={addToCart} canManage={false} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
