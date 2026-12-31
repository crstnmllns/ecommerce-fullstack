import { useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import StatusState from '../components/StatusState';

const PENDING_ORDER_KEY = 'pendingOrderId';

export default function Success() {
  const location = useLocation();
  const { clearCart } = useContext(CartContext);
  const [view, setView] = useState({ state: 'loading' });

  useEffect(() => {
    const urlOrderId = new URLSearchParams(location.search).get('orderId');
    const pendingOrderId = sessionStorage.getItem(PENDING_ORDER_KEY);

    if (!pendingOrderId) {
      setView({
        state: 'error',
        message: 'No se encontró un pedido asociado a esta sesión.'
      });
      return undefined;
    }

    if (urlOrderId && urlOrderId !== pendingOrderId) {
      setView({
        state: 'error',
        message: 'El pedido indicado no corresponde a esta sesión.'
      });
      return undefined;
    }

    const orderId = encodeURIComponent(pendingOrderId);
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
          sessionStorage.removeItem(PENDING_ORDER_KEY);
          setView({ state: 'failed' });
          return;
        }

        if (data.status === 'pending') {
          attempts += 1;
          const exhausted = attempts >= 30;
          setView({ state: 'pending', exhausted });
          if (!exhausted) {
            timeoutId = setTimeout(checkStatus, 2000);
          }
          return;
        }

        sessionStorage.removeItem(PENDING_ORDER_KEY);
        setView({
          state: 'error',
          message: 'El estado del pedido no se pudo interpretar.'
        });
      } catch (error) {
        if (!cancelled) {
          if (error.response?.status === 404) sessionStorage.removeItem(PENDING_ORDER_KEY);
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
    return (
      <StatusState
        eyebrow="Pago"
        title="Consultando el estado"
        description="Estamos verificando la confirmación de tu pago."
      />
    );
  }

  if (view.state === 'pending') {
    return (
      <StatusState
        eyebrow="Pago"
        title="Pago pendiente"
        description={view.exhausted
          ? 'Stripe todavía no confirma el pago tras 60 segundos de comprobación. Si ya pagaste, vuelve a cargar esta página en unos minutos.'
          : 'Stripe todavía está confirmando el pago. Esta página comprobará el estado durante un máximo de 60 segundos.'}
        tone="warning"
        actionLabel="Volver al carrito"
        actionTo="/checkout"
      />
    );
  }

  if (view.state === 'paid') {
    return (
      <StatusState
        eyebrow="Pago confirmado"
        title="Compra completada"
        description={view.inventoryStatus === 'conflict'
          ? 'El pago fue confirmado, pero el pedido requiere revisión de inventario.'
          : 'Tu pago fue confirmado correctamente.'}
        tone="success"
        actionLabel="Seguir comprando"
        actionTo="/products"
      >
        {view.inventoryStatus === 'conflict' ? (
          <p className="mt-5 text-sm font-semibold text-amber-800">Contacto operativo pendiente</p>
        ) : null}
      </StatusState>
    );
  }

  if (view.state === 'failed') {
    return (
      <StatusState
        eyebrow="Pago"
        title="Pago no confirmado"
        description="El pago falló o expiró. Puedes volver al carrito e intentarlo nuevamente."
        tone="danger"
        actionLabel="Volver al carrito"
        actionTo="/checkout"
      />
    );
  }

  return (
    <StatusState
      eyebrow="Pago"
      title="No se pudo verificar el pago"
      description={view.message}
      tone="danger"
      actionLabel="Volver al carrito"
      actionTo="/checkout"
    />
  );
}
