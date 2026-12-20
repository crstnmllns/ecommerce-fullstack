import { Link, NavLink, Outlet } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import StatusState from '../components/StatusState';
import { Button } from '../components/ui/Button';

const navItems = [
  { to: '/admin', label: 'Resumen', end: true },
  { to: '/admin/orders', label: 'Órdenes' },
  { to: '/admin/customers', label: 'Clientes' },
  { to: '/admin/products', label: 'Productos' },
  { to: '/admin/payments', label: 'Pagos' },
  { to: '/admin/reports', label: 'Reportes' }
];

export default function AdminLayout() {
  const { user, isLoading, logout } = useContext(AuthContext);

  if (isLoading) {
    return <StatusState eyebrow="Administración" title="Verificando permisos..." />;
  }
  if (!user) {
    return (
      <StatusState
        eyebrow="Administración"
        title="Inicia sesión"
        description="Debes autenticarte con una cuenta administradora."
        actionLabel="Iniciar sesión"
        actionTo="/login"
      />
    );
  }
  if (user.role !== 'admin') {
    return (
      <StatusState
        eyebrow="Administración"
        title="Acceso denegado"
        description="Esta sección requiere permisos de administrador."
        tone="danger"
        actionLabel="Ir a la tienda"
        actionTo="/"
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-ink-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white p-5 lg:block">
        <Link to="/admin" className="block text-xl font-black tracking-tight text-brand-700">
          Mi Tienda Admin
        </Link>
        <nav className="mt-8 space-y-1" aria-label="Navegación administrativa">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-slate-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-5 left-5 right-5">
          <p className="mb-3 truncate text-sm font-semibold">{user.name}</p>
          <Button variant="secondary" className="w-full" onClick={logout}>
            Cerrar sesión
          </Button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center justify-between">
            <Link to="/admin" className="font-black text-brand-700 lg:hidden">Admin</Link>
            <nav className="flex gap-1 overflow-x-auto lg:hidden" aria-label="Navegación administrativa móvil">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-700'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <Link to="/" className="hidden text-sm font-semibold text-ink-500 hover:text-brand-700 sm:block">
              Ver tienda
            </Link>
            <Button variant="ghost" className="lg:hidden" onClick={logout}>
              Salir
            </Button>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
