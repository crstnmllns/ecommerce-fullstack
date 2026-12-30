import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';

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
    <div className="ui-container flex min-h-[80vh] items-center justify-center py-12">
      <Card className="w-full max-w-lg rounded-[1.75rem] border-sand-200 p-4 shadow-store sm:p-8">
        <CardHeader>
          <p className="ui-eyebrow text-center">Mi Tienda</p>
          <h1 className="mt-2 text-center font-display text-3xl font-extrabold tracking-tight text-graphite-900">Crear Cuenta</h1>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} aria-busy={isSubmitting} className="space-y-5">
            {error && <p role="alert" className="ui-alert-error">{error}</p>}
            <div className="space-y-2">
              <Label htmlFor="signup-name">Nombre completo</Label>
              <Input
                id="signup-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-email">Correo electrónico</Label>
              <Input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-password">Contraseña</Label>
              <Input
                id="signup-password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creando cuenta...' : 'Registrarse'}
            </Button>
            <p className="text-center text-graphite-500">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="text-accent-700 hover:underline">
                Inicia sesión
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
