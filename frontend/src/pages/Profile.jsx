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
        <p className="ui-eyebrow mb-3">Mi cuenta</p>
        <h1 className="ui-page-heading">Perfil</h1>
        <Card className="mt-7 rounded-[1.75rem] border-sand-200 p-2 shadow-store sm:p-4">
          <CardContent className="space-y-5 p-6">
            <div className="flex items-center gap-4 border-b border-sand-100 pb-5">
              <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-100 font-display text-xl font-extrabold text-accent-700">
                {user.name?.trim()?.charAt(0)?.toUpperCase() || 'U'}
              </span>
              <div>
                <p className="ui-eyebrow">Nombre</p>
                <p className="mt-1 font-display text-xl font-bold text-graphite-900">{user.name}</p>
              </div>
            </div>
            <div>
              <p className="ui-eyebrow">Email</p>
              <p className="mt-1 font-display text-xl font-bold text-graphite-900">{user.email}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}