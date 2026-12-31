import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import StatusState from '../components/StatusState';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';

const orderStatusLabels = {
  pending: 'Pendiente',
  paid: 'Pagado',
  failed: 'Fallido',
  expired: 'Expirado'
};

const orderStatusClasses = {
  pending: 'bg-amber-50 text-amber-800',
  paid: 'bg-green-50 text-green-800',
  failed: 'bg-red-50 text-red-800',
  expired: 'bg-sand-100 text-graphite-600'
};

const formatOrderDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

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
  const [orders, setOrders] = useState([]);
  const [ordersPagination, setOrdersPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersAttempt, setOrdersAttempt] = useState(0);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
  }, [user?.name]);

  useEffect(() => {
    if (isLoading || !user) {
      setOrders([]);
      setOrdersPagination({ page: 1, pages: 1, total: 0 });
      setOrdersError('');
      setOrdersLoading(false);
      return undefined;
    }

    let active = true;
    setOrdersLoading(true);
    setOrdersError('');
    api.get('/orders', { params: { page: ordersPage, limit: 5 } })
      .then(({ data }) => {
        if (!active) return;
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setOrdersPagination({
          page: data.pagination?.page || ordersPage,
          pages: data.pagination?.pages || 1,
          total: data.pagination?.total || 0
        });
      })
      .catch((error) => {
        if (!active) return;
        setOrdersError(getApiErrorMessage(error, 'No se pudo cargar el historial de pedidos. Inténtalo nuevamente.'));
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, isLoading, ordersPage, ordersAttempt]);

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
            <h2 className="font-display text-xl font-bold text-graphite-900">Mis pedidos</h2>
            <p className="mt-1 text-sm text-graphite-500">Consulta el estado y detalle de tus compras anteriores.</p>
            <div className="mt-5" aria-busy={ordersLoading}>
              {ordersLoading && <p role="status" className="text-sm text-graphite-500">Cargando pedidos...</p>}
              {!ordersLoading && ordersError && (
                <div role="alert" className="ui-alert-error flex flex-wrap items-center justify-between gap-3">
                  <span>{ordersError}</span>
                  <Button type="button" variant="outline" className="min-h-9" onClick={() => setOrdersAttempt((attempt) => attempt + 1)}>
                    Reintentar
                  </Button>
                </div>
              )}
              {!ordersLoading && !ordersError && orders.length === 0 && (
                <div role="status" className="rounded-xl border border-dashed border-sand-200 bg-sand-50/50 px-5 py-8 text-center">
                  <p className="text-sm font-semibold text-graphite-600">Aún no tienes pedidos.</p>
                  <Link to="/products" className="ui-button-accent mt-4">Ir al catálogo</Link>
                </div>
              )}
              {!ordersLoading && !ordersError && orders.length > 0 && (
                <>
                  <ul className="space-y-3">
                    {orders.map((order) => (
                      <li key={order._id} className="rounded-xl border border-sand-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-sm font-bold text-graphite-900">
                              Pedido #{String(order._id).slice(-8).toUpperCase()}
                            </p>
                            <p className="mt-1 text-xs text-graphite-500">{formatOrderDate(order.createdAt)}</p>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${orderStatusClasses[order.status] || 'bg-sand-100 text-graphite-600'}`}>
                            {orderStatusLabels[order.status] || order.status}
                          </span>
                        </div>
                        <ul className="mt-3 space-y-1 text-sm text-graphite-600">
                          {(order.items || []).map((item, index) => (
                            <li key={`${item.productId}-${index}`} className="flex justify-between gap-3">
                              <span>{item.quantity} × {item.name}</span>
                              <span className="shrink-0 font-semibold text-graphite-800">${Number(item.subtotal || 0).toLocaleString('es-CL')}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3 flex items-center justify-between border-t border-sand-100 pt-3">
                          <span className="text-sm font-semibold text-graphite-700">Total</span>
                          <span className="font-display text-lg font-extrabold text-accent-700">${Number(order.totalAmount || 0).toLocaleString('es-CL')}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {ordersPagination.pages > 1 && (
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-9"
                        onClick={() => setOrdersPage((page) => Math.max(1, page - 1))}
                        disabled={ordersPagination.page <= 1}
                      >
                        Anterior
                      </Button>
                      <span className="text-xs font-semibold text-graphite-500">
                        Página {ordersPagination.page} de {ordersPagination.pages}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-9"
                        onClick={() => setOrdersPage((page) => Math.min(ordersPagination.pages, page + 1))}
                        disabled={ordersPagination.page >= ordersPagination.pages}
                      >
                        Siguiente
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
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
