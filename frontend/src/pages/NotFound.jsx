import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="mx-auto mt-12 max-w-xl space-y-4 text-center">
      <p className="text-lg font-semibold text-indigo-600">404</p>
      <h1 className="text-3xl font-bold">Página no encontrada</h1>
      <p className="text-gray-600">La dirección que buscas no existe o fue movida.</p>
      <Link to="/" className="inline-block text-indigo-600 hover:text-indigo-700 underline">
        Volver al inicio
      </Link>
    </main>
  );
}
