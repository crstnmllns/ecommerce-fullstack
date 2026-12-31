import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartContext, getCartItemLimit } from '../context/CartContext';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import type { CheckoutRequest, CheckoutResponse } from '../types/api';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';

interface CartItem {
  _id: string;
  name: string;
  price: number;
  qty: number;
  stock?: number;
  category?: string;
  imageURL?: string;
  images?: { url?: string; alt?: string }[];
}

interface CartContextValue {
  items: CartItem[];
  total: number;
  updateQuantity: (id: string, quantity: number) => void;
  removeFromCart: (id: string) => void;
  syncError?: string;
}

function CartItemImage({ item }: { item: CartItem }) {
  const [hasError, setHasError] = useState(false);
  const primaryImage = item.images?.find((image) => image?.url) || null;
  const imageUrl = primaryImage?.url || item.imageURL;
  const initial = item.name.trim().charAt(0).toUpperCase() || '?';

  if (!imageUrl || hasError) {
    return (
      <div
        role="img"
        aria-label={`Sin imagen para ${item.name}`}
        className="grid h-20 w-20 place-items-center rounded-xl border border-sand-200 bg-sand-50 font-display text-2xl font-extrabold text-accent-700"
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={primaryImage?.alt?.trim() || item.name}
      loading="lazy"
      onError={() => setHasError(true)}
      className="h-20 w-20 rounded-xl border border-sand-100 object-cover"
    />
  );
}

const getCartStockLabel = (item: CartItem) => {
  const limit = getCartItemLimit(item);
  if (limit < 1) return 'Sin stock disponible';
  if (item.qty >= limit) return `Stock disponible: ${limit} · máximo en carrito`;
  return `Stock disponible: ${limit}`;
};

let stripePromise: Promise<import('@stripe/stripe-js').Stripe | null> | null = null;

const getStripe = () => {
  if (!stripePromise) {
    const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
    stripePromise = publishableKey
      ? import('@stripe/stripe-js')
          .then(({ loadStripe }) => loadStripe(publishableKey))
          .catch((error) => {
            stripePromise = null;
            throw error;
          })
      : Promise.resolve(null);
  }
  return stripePromise;
};

export default function Checkout() {
  const { items, total, updateQuantity, removeFromCart, syncError } = useContext(CartContext) as CartContextValue;
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleCheckout = async () => {
    setError('');
    setIsProcessing(true);
    let orderIdStored = false;

    try {
      const stripe = await getStripe();
      if (!stripe) throw new Error('Stripe no está disponible.');

      const request: CheckoutRequest = {
        items: items.map(item => ({
          productId: item._id,
          quantity: item.qty || 1
        }))
      };
      const { data } = await api.post<CheckoutResponse>(
        '/payments/create-checkout-session',
        request
      );
      sessionStorage.setItem('pendingOrderId', data.orderId);
      orderIdStored = true;

      const { error: redirectError } = await stripe.redirectToCheckout({
        sessionId: data.sessionId
      });
      if (redirectError) {
        sessionStorage.removeItem('pendingOrderId');
        orderIdStored = false;
        setError(redirectError.message || 'No se pudo abrir la página de pago. Inténtalo nuevamente.');
      }
    } catch (requestError) {
      if (orderIdStored) sessionStorage.removeItem('pendingOrderId');
      setError(getApiErrorMessage(requestError, 'No se pudo iniciar el pago. Inténtalo nuevamente.'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main className="ui-container flex-1 py-10 sm:py-14" aria-busy={isProcessing}>
      <div className="mb-8">
        <p className="ui-eyebrow mb-3">Compra segura</p>
        <h1 className="ui-page-heading">Tu carrito</h1>
      </div>
      {error && <p role="alert" className="ui-alert-error mb-5">{error}</p>}
      {syncError && <p role="status" className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">{syncError}</p>}

      {items.length === 0 ? (
        <Card className="mx-auto max-w-xl rounded-[1.75rem] border-sand-200 p-10 text-center shadow-store">
          <p role="status" className="ui-muted-text">Tu carrito está vacío.</p>
          <Link to="/products" className="ui-button-accent mt-6">Ir al catálogo</Link>
        </Card>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Card className="rounded-[1.75rem] border-sand-200 shadow-store">
          <CardContent className="divide-y divide-sand-100 p-0">
          <ul>
            {items.map(i => (
              <li key={i._id} className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
                <div className="flex min-w-0 flex-1 gap-4">
                  <Link
                    to={`/product/${i._id}`}
                    aria-label={`Ver detalle de ${i.name}`}
                    className="shrink-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2"
                  >
                    <CartItemImage item={i} />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      to={`/product/${i._id}`}
                      className="line-clamp-2 font-display text-lg font-bold text-graphite-900 hover:text-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2"
                    >
                      {i.name}
                    </Link>
                    {i.category && (
                      <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-graphite-400">{i.category}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-9 w-9 px-0 py-0"
                        aria-label={`Reducir cantidad de ${i.name}`}
                        onClick={() => updateQuantity(i._id, i.qty - 1)}
                        disabled={i.qty <= 1}
                      >
                        −
                      </Button>
                      <span className="min-w-6 text-center text-sm font-bold text-graphite-900" aria-live="polite">
                        {i.qty}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-9 w-9 px-0 py-0"
                        aria-label={`Aumentar cantidad de ${i.name}`}
                        onClick={() => updateQuantity(i._id, i.qty + 1)}
                        disabled={i.qty >= getCartItemLimit(i)}
                      >
                        +
                      </Button>
                      <span className="text-xs text-graphite-500">{getCartStockLabel(i)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <span className="font-bold text-graphite-900">${(i.price * i.qty).toLocaleString()}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => removeFromCart(i._id)}
                    aria-label={`Quitar ${i.name} del carrito`}
                  >
                    Quitar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          </CardContent>
          </Card>
          <aside className="h-fit rounded-[1.75rem] border border-sand-200 bg-white p-6 shadow-store lg:sticky lg:top-28">
            <p className="ui-eyebrow">Resumen</p>
            <div className="mt-5 flex items-center justify-between border-t border-sand-100 pt-5">
              <span className="font-semibold text-graphite-700">Total</span>
              <span className="font-display text-2xl font-extrabold text-accent-700">${total.toLocaleString()}</span>
            </div>
            <p className="mt-3 text-xs leading-5 text-graphite-500">
              Total referencial. Los precios y el stock se verifican en el servidor al iniciar el pago.
            </p>
          <Button
            type="button"
            onClick={handleCheckout}
            className="mt-6 w-full"
            disabled={isProcessing}
          >
            {isProcessing ? 'Conectando con el pago...' : 'Proceder al pago'}
          </Button>
          </aside>
        </div>
      )}
    </main>
  );
}
