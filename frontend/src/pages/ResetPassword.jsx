import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';

const TOKEN_PATTERN = /^[a-f\d]{64}$/i;

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/password-reset/confirm', { token, newPassword: password });
      setMessage(data?.message || 'Contraseña actualizada. Inicia sesión nuevamente.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No se pudo restablecer la contraseña. El enlace puede haber expirado.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="ui-container flex min-h-[80vh] items-center justify-center py-12">
      <Card className="w-full max-w-lg rounded-[1.75rem] border-sand-200 p-4 shadow-store sm:p-8">
        <CardHeader>
          <p className="ui-eyebrow text-center">Mi Tienda</p>
          <h1 className="mt-2 text-center font-display text-3xl font-extrabold tracking-tight text-graphite-900">Restablecer Contraseña</h1>
        </CardHeader>
        <CardContent>
          {!TOKEN_PATTERN.test(token) ? (
            <div className="space-y-5">
              <p role="alert" className="ui-alert-error">
                El enlace de recuperación no es válido o está incompleto.
              </p>
              <Link to="/forgot-password" className="block text-center text-sm font-semibold text-accent-700 hover:underline">
                Solicitar un nuevo enlace
              </Link>
            </div>
          ) : message ? (
            <div className="space-y-5">
              <p role="status" className="ui-alert-success">{message}</p>
              <Link to="/login" className="block text-center text-sm font-semibold text-accent-700 hover:underline">
                Ir a iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} aria-busy={isSubmitting} className="space-y-5">
              {error && <p role="alert" className="ui-alert-error">{error}</p>}
              <div className="space-y-2">
                <Label htmlFor="reset-password">Nueva contraseña</Label>
                <Input
                  id="reset-password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-confirm-password">Confirmar contraseña</Label>
                <Input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <p className="text-xs text-graphite-500">La contraseña debe tener entre 8 y 72 caracteres.</p>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Actualizando...' : 'Guardar nueva contraseña'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
