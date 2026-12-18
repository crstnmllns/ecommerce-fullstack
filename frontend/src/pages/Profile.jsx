import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import StatusState from '../components/StatusState';
import { Card, CardContent } from '../components/ui/Card';

export default function Profile() {
  const { user, isLoading } = useContext(AuthContext);
  if (isLoading) {
    return <StatusState eyebrow="Cuenta" title="Verificando sesión..." />;
  }
  if (!user) {
    return (
      <StatusState
        eyebrow="Cuenta"
        title="Acceso no autorizado"
        description="Inicia sesión para consultar los datos de tu perfil."
        actionLabel="Iniciar sesión"
        actionTo="/login"
      />
    );
  }
  return (
    <main className="ui-container flex-1 py-10 sm:py-14">
      <div className="max-w-2xl">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Mi cuenta</p>
        <h1 className="ui-page-heading">Perfil</h1>
        <Card className="mt-7">
          <CardContent className="space-y-5 p-6">
            <div className="border-b border-slate-100 pb-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Nombre</p>
              <p className="mt-2 text-lg font-bold text-ink-900">{user.name}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Email</p>
              <p className="mt-2 text-lg font-bold text-ink-900">{user.email}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}