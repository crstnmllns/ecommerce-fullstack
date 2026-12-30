import { useEffect } from 'react';
import StatusState from '../components/StatusState';

const PENDING_ORDER_KEY = 'pendingOrderId';

export default function Cancel() {
  useEffect(() => {
    sessionStorage.removeItem(PENDING_ORDER_KEY);
  }, []);

  return (
    <StatusState
      eyebrow="Pago"
      title="Pago cancelado"
      description="El pago fue cancelado o no pudo completarse. Puedes volver al carrito e intentarlo nuevamente."
      tone="danger"
      actionLabel="Volver al carrito"
      actionTo="/checkout"
    />
  );
}
