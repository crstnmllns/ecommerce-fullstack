import { useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';

const PENDING_ORDER_KEY = 'pendingOrderId';

export default function Success() {
  const location = useLocation();
  const { clearCart } = useContext(CartContext);
  const [view, setView] = useState({ state: 'loading' });

  useEffect(() => {
    const orderId = new URLSearchParams(location.search).get('orderId')
      || sessionStorage.getItem(PENDING_ORDER_KEY);

    if (!orderId) {
      setView({
        state: 'error',
        message: 'No se encontró el pedido asociado a esta devolución.'
      });
      return;
    }

    let cancelled = false;
    let timeoutId;
    let attempts = 0;

    const checkStatus = async () => {
      try {
        const { data } = await api.get(`/payments/orders/${orderId}/status`);
        if (cancelled) return;

        if (data.status === 'paid') {
          setView({ state: 'paid', inventoryStatus: data.inventoryStatus });
          clearCart();
          sessionStorage.removeItem(PENDING_ORDER_KEY);
          return;
        }

        if (data.status === 'failed' || data.status === 'expired') {
          setView({ state: 'failed' });
          return;
        }

        if (data.status === 'pending') {
          setView({ state: 'pending' });
          attempts += 1;
          if (attempts < 30) {
            timeoutId = setTimeout(checkStatus, 2000);
          }
          return;
        }

        setView({
          state: 'error',
          message: 'El estado del pedido no se pudo interpretar.'
        });
      } catch {
        if (!cancelled) {
          setView({
            state: 'error',
            message: 'No se pudo consultar el estado del pedido.'
          });
        }
      }
    };

    checkStatus();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [location.search, clearCart]);

  if (view.state === 'loading') {
    return <p className="text-center mt-12">Consultando el estado del pago...</p>;
  }

  if (view.state === 'pending') {
    return (
      <div className="max-w-lg mx-auto mt-12 p-6 bg-yellow-100 text-yellow-900 rounded">
        <h1 className="text-2xl font-bold mb-4">Pago pendiente</h1>
        <p>Stripe todavía está confirmando el pago. Esta página seguirá comprobando el estado.</p>
      </div>
    );
  }

  if (view.state === 'paid') {
    return (
      <div className="max-w-lg mx-auto mt-12 p-6 bg-green-100 text-green-900 rounded">
        <h1 className="text-2xl font-bold mb-4">Pago confirmado</h1>
        {view.inventoryStatus === 'conflict' ? (
          <p>El pago fue confirmado, pero el pedido requiere revisión de inventario.</p>
        ) : (
          <p>Tu pago fue confirmado correctamente.</p>
        )}
      </div>
    );
  }

  if (view.state === 'failed') {
    return (
      <div className="max-w-lg mx-auto mt-12 p-6 bg-red-100 text-red-900 rounded">
        <h1 className="text-2xl font-bold mb-4">Pago no confirmado</h1>
        <p>El pago falló o expiró. Puedes volver al carrito e intentarlo nuevamente.</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto mt-12 p-6 bg-red-100 text-red-900 rounded">
      <h1 className="text-2xl font-bold mb-4">No se pudo verificar el pago</h1>
      <p>{view.message}</p>
    </div>
  );
}
