import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/password-reset/request', { email });
      setMessage(data?.message || 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No se pudo solicitar la recuperación. Inténtalo nuevamente.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="ui-container flex min-h-[80vh] items-center justify-center py-12">
      <Card className="w-full max-w-lg rounded-[1.75rem] border-sand-200 p-4 shadow-store sm:p-8">
        <CardHeader>
          <p className="ui-eyebrow text-center">Mi Tienda</p>
          <h1 className="mt-2 text-center font-display text-3xl font-extrabold tracking-tight text-graphite-900">Recuperar Contraseña</h1>
        </CardHeader>
        <CardContent>
          {message ? (
            <div className="space-y-5">
              <p role="status" className="ui-alert-success">{message}</p>
              <p className="text-center text-sm text-graphite-600">
                Revisa tu bandeja de entrada y sigue el enlace enviado. Si no lo encuentras, revisa tu carpeta de spam.
              </p>
              <Link to="/login" className="block text-center text-sm font-semibold text-accent-700 hover:underline">
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} aria-busy={isSubmitting} className="space-y-5">
              {error && <p role="alert" className="ui-alert-error">{error}</p>}
              <p className="text-center text-sm text-graphite-600">
                Ingresa el correo de tu cuenta y te enviaremos un enlace para restablecer tu contraseña.
              </p>
              <div className="space-y-2">
                <Label htmlFor="forgot-email">Correo electrónico</Label>
                <Input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Enviando...' : 'Enviar enlace'}
              </Button>
              <p className="text-center text-graphite-500">
                <Link to="/login" className="text-accent-700 hover:underline">
                  Volver a iniciar sesión
                </Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
