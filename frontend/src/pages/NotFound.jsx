import StatusState from '../components/StatusState';

export default function NotFound() {
  return (
    <StatusState
      eyebrow="404"
      title="Página no encontrada"
      description="La dirección que buscas no existe o fue movida."
      actionLabel="Volver al inicio"
      actionTo="/"
    />
  );
}
