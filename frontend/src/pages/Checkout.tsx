import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { loadStripe } from '@stripe/stripe-js';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import type { CheckoutRequest, CheckoutResponse } from '../types/api';

interface CartItem {
  _id: string;
  name: string;
  price: number;
  qty: number;
}

interface CartContextValue {
  items: CartItem[];
  total: number;
  removeFromCart: (id: string) => void;
}

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey
  ? loadStripe(publishableKey)
  : Promise.resolve(null);

export default function Checkout() {
  const { items, total, removeFromCart } = useContext(CartContext) as CartContextValue;
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleCheckout = async () => {
    setError('');
    setIsProcessing(true);
    let orderIdStored = false;

    try {
      const stripe = await stripePromise;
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
    <main className="max-w-lg mx-auto mt-12 space-y-6" aria-busy={isProcessing}>
      <h1 className="text-2xl font-bold text-center text-indigo-600">Checkout</h1>
      {error && <p role="alert" className="text-center text-red-600">{error}</p>}

      {items.length === 0 ? (
        <div className="space-y-4 text-center">
          <p role="status" className="text-gray-600">Tu carrito está vacío.</p>
          <Link to="/products" className="text-indigo-600 underline">Ir al catálogo</Link>
        </div>
      ) : (
        <>
          <ul className="space-y-4">
            {items.map(i => (
              <li key={i._id} className="flex items-center justify-between">
                <div>
                  <span className="font-medium">{i.name}</span> x{i.qty}
                </div>
                <div className="flex items-center space-x-4">
                  <span>${(i.price * i.qty).toLocaleString()}</span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(i._id)}
                    className="text-red-500 hover:text-red-700 transition"
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
            <li className="flex justify-between font-semibold pt-4 border-t">
              <span>Total:</span>
              <span>${total.toLocaleString()}</span>
            </li>
          </ul>

          <button
            type="button"
            onClick={handleCheckout}
            className="w-full py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isProcessing}
          >
            {isProcessing ? 'Conectando con el pago...' : 'Proceder al pago'}
          </button>
        </>
      )}
    </main>
  );
}
