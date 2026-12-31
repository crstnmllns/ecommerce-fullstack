import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import StatusState from '../components/StatusState';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';

export default function Profile() {
  const { user, isLoading, updateProfile, changePassword } = useContext(AuthContext);
  const [name, setName] = useState(user?.name || '');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
  }, [user?.name]);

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

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileMessage('');
    setProfileError('');
    setIsSavingProfile(true);
    try {
      await updateProfile(name);
      setProfileMessage('Nombre actualizado correctamente.');
    } catch (error) {
      setProfileError(getApiErrorMessage(error, 'No se pudo actualizar el perfil. Inténtalo nuevamente.'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    if (newPassword.length < 8) {
      setPasswordError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage('Contraseña actualizada. Las demás sesiones se cerraron.');
    } catch (error) {
      setPasswordError(getApiErrorMessage(error, 'No se pudo cambiar la contraseña. Inténtalo nuevamente.'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <main className="ui-container flex-1 py-10 sm:py-14">
      <div className="max-w-3xl">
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

        <Card className="mt-6 rounded-[1.75rem] border-sand-200 p-2 shadow-store sm:p-4">
          <CardContent className="p-6">
            <h2 className="font-display text-xl font-bold text-graphite-900">Datos personales</h2>
            <form onSubmit={handleProfileSubmit} aria-busy={isSavingProfile} className="mt-5 space-y-4">
              {profileError && <p role="alert" className="ui-alert-error">{profileError}</p>}
              {profileMessage && <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">{profileMessage}</p>}
              <div className="space-y-2">
                <Label htmlFor="profile-name">Nombre</Label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </div>
              <Button type="submit" disabled={isSavingProfile || !name.trim()}>
                {isSavingProfile ? 'Guardando...' : 'Guardar nombre'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="mt-6 rounded-[1.75rem] border-sand-200 p-2 shadow-store sm:p-4">
          <CardContent className="p-6">
            <h2 className="font-display text-xl font-bold text-graphite-900">Cambiar contraseña</h2>
            <p className="mt-1 text-sm text-graphite-500">Al cambiarla se cerrarán las sesiones abiertas en otros dispositivos.</p>
            <form onSubmit={handlePasswordSubmit} aria-busy={isChangingPassword} className="mt-5 space-y-4">
              {passwordError && <p role="alert" className="ui-alert-error">{passwordError}</p>}
              {passwordMessage && <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">{passwordMessage}</p>}
              <div className="space-y-2">
                <Label htmlFor="profile-current-password">Contraseña actual</Label>
                <Input
                  id="profile-current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-new-password">Nueva contraseña</Label>
                  <Input
                    id="profile-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-confirm-password">Confirmar contraseña</Label>
                  <Input
                    id="profile-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              </div>
              <Button type="submit" disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}>
                {isChangingPassword ? 'Actualizando...' : 'Cambiar contraseña'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
