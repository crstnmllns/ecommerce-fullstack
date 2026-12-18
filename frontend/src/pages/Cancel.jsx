import StatusState from '../components/StatusState';

export default function Cancel() {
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
