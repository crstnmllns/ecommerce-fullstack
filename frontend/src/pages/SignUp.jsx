import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';

export default function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signup } = useContext(AuthContext);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await signup(name, email, password);
      nav('/login');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No se pudo crear la cuenta. Inténtalo nuevamente.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-gray-50 px-4 py-8">
      <form
        onSubmit={submit}
        aria-busy={isSubmitting}
        className="w-full max-w-md space-y-6 rounded-lg bg-white p-6 shadow-lg sm:p-8"
      >
        <h1 className="text-center text-2xl font-bold text-indigo-600">Crear Cuenta</h1>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="space-y-2">
          <label htmlFor="signup-name" className="block font-medium text-gray-700">Nombre completo</label>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
            className="w-full rounded border px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="signup-email" className="block font-medium text-gray-700">Correo electrónico</label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="w-full rounded border px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="signup-password" className="block font-medium text-gray-700">Contraseña</label>
          <input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            className="w-full rounded border px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded bg-indigo-600 py-2 text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Creando cuenta...' : 'Registrarse'}
        </button>
        <p className="text-center text-gray-600">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-indigo-600 hover:underline">
            Inicia sesión
          </Link>
        </p>
      </form>
    </div>
  );
}
