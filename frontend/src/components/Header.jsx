import { Link, NavLink } from 'react-router-dom';
import { useContext, useRef, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';

const SparkIcon = ({ className = 'h-4 w-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M12 2.5 14 9l6.5 2-6.5 2-2 6.5-2-6.5L3.5 11 10 9l2-6.5Z" strokeLinejoin="round" />
  </svg>
);

const SearchIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" strokeLinecap="round" />
  </svg>
);

const BagIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M5 8h14l-1 12H6L5 8Z" strokeLinejoin="round" />
    <path d="M9 9V6a3 3 0 0 1 6 0v3" strokeLinecap="round" />
  </svg>
);

const MenuIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
  </svg>
);

const CloseIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
  </svg>
);

const navigation = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/#colecciones', label: 'Colecciones', anchor: true },
  { to: '/products', label: 'Productos' },
  { to: '/#beneficios', label: 'Beneficios', anchor: true }
];

export default function Header() {
  const { user, logout, retryAuth, isLoading, authError } = useContext(AuthContext);
  const { itemCount } = useContext(CartContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const cartCount = Number(itemCount) || 0;
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';
  const closeMenu = () => setMenuOpen(false);

  const handleMenuKeyDown = (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      menuButtonRef.current?.focus();
    }
  };

  const navClasses = ({ isActive }, isMobile = false) => [
    isMobile ? 'block rounded-xl px-4 py-3 text-base font-semibold' : 'rounded-full px-4 py-2 text-sm font-semibold',
    isActive ? 'bg-sand-100 text-accent-700' : 'text-graphite-700 hover:bg-sand-50 hover:text-accent-700',
    'focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2'
  ].join(' ');

  const renderAuthActions = (isMobile = false) => {
    if (isLoading) {
      return <span role="status" className="text-sm text-graphite-500">Verificando sesión...</span>;
    }

    if (authError) {
      if (isMobile) return null;
      return (
        <div className="flex max-w-md flex-wrap items-center justify-end gap-2">
          <span role="alert" className="text-xs font-semibold text-red-700">{authError}</span>
          <button type="button" onClick={retryAuth} className="ui-button-secondary min-h-9 px-3 text-xs">
            Reintentar
          </button>
          <button type="button" onClick={logout} className="ui-button-ink min-h-9 px-3 text-xs">
            Cerrar sesión
          </button>
        </div>
      );
    }

    if (user) {
      return (
        <div className={isMobile ? 'flex flex-col gap-3' : 'flex items-center gap-2'}>
          <span className="hidden text-sm text-graphite-500 xl:inline">
            Hola, <strong className="font-bold text-graphite-900">{user.name}</strong>
          </span>
          <Link
            to="/profile"
            onClick={closeMenu}
            aria-label="Mi perfil"
            className="grid h-9 w-9 place-items-center rounded-full bg-sand-100 text-sm font-black text-accent-700 hover:ring-2 hover:ring-accent-300 focus:outline-none focus:ring-2 focus:ring-accent-500"
          >
            {initial}
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin" onClick={closeMenu} className={isMobile ? 'ui-button-ink w-full' : 'ui-button-ink min-h-10 px-4'}>
              Admin
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              closeMenu();
            }}
            className={isMobile ? 'ui-button-ink w-full' : 'ui-button-ink min-h-10 px-4'}
          >
            Salir
          </button>
        </div>
      );
    }

    return (
      <div className={isMobile ? 'flex flex-col gap-3' : 'flex items-center gap-2'}>
        <Link
          to="/login"
          onClick={closeMenu}
          className={isMobile
            ? 'flex min-h-11 items-center justify-center rounded-lg border border-sand-200 px-5 text-sm font-bold text-graphite-900'
            : 'hidden min-h-10 items-center justify-center rounded-lg px-4 text-sm font-bold text-graphite-700 hover:text-accent-700 sm:inline-flex'}
        >
          Ingresar
        </Link>
        <Link to="/signup" onClick={closeMenu} className={isMobile ? 'ui-button-accent w-full' : 'ui-button-accent min-h-10 px-4'}>
          Crear cuenta
        </Link>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-50" onKeyDown={handleMenuKeyDown}>
      <div className="bg-graphite-900 text-sand-100">
        <div className="ui-container flex h-8 items-center justify-center gap-2 text-center text-[10px] font-bold uppercase tracking-[0.18em] sm:text-[11px]">
          <SparkIcon className="h-3.5 w-3.5 shrink-0 text-accent-300" />
          <span>Envío protegido · Paga con Stripe · Selección premium</span>
        </div>
      </div>

      <div className="border-b border-sand-200 bg-canvas/95 backdrop-blur">
        <div className="ui-container flex min-h-[4.5rem] items-center justify-between gap-3">
          <Link to="/" onClick={closeMenu} className="group flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-600 text-sm font-black text-white shadow-glow transition-transform group-hover:-rotate-3">
              MT
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-lg font-black tracking-tight text-graphite-900">Mi Tienda</span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-accent-600">Selección premium</span>
            </span>
          </Link>

          <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
            {navigation.map((item) => item.anchor ? (
              <Link key={item.label} to={item.to} onClick={closeMenu} className={navClasses({ isActive: false })}>
                {item.label}
              </Link>
            ) : (
              <NavLink key={item.label} to={item.to} end={item.end} className={(state) => navClasses(state)}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/products#catalog-search"
              onClick={closeMenu}
              aria-label="Buscar en el catálogo"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-sand-200 bg-white text-graphite-700 hover:border-accent-300 hover:text-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500 sm:inline-flex"
            >
              <SearchIcon />
            </Link>
            <Link
              to="/checkout"
              onClick={closeMenu}
              aria-label={`Carrito con ${cartCount} ${cartCount === 1 ? 'producto' : 'productos'}`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand-200 bg-white text-graphite-700 hover:border-accent-300 hover:text-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500"
            >
              <BagIcon />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent-600 px-1 text-[10px] font-black text-white shadow-sm">
                  {cartCount}
                </span>
              )}
            </Link>
            <div className="hidden md:block">{renderAuthActions()}</div>
            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-sand-200 bg-white px-3 text-sm font-bold text-graphite-900 hover:border-accent-300 hover:text-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500 lg:hidden"
              aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={() => setMenuOpen((isOpen) => !isOpen)}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
              <span className="hidden sm:inline">{menuOpen ? 'Cerrar' : 'Menú'}</span>
            </button>
          </div>
        </div>

        {authError && (
          <div className="border-b border-sand-200 bg-red-50 md:hidden">
            <div className="ui-container flex flex-col gap-2 py-3">
              <p role="alert" className="text-sm font-semibold text-red-700">{authError}</p>
              <div className="flex gap-2">
                <button type="button" onClick={retryAuth} className="ui-button-secondary min-h-10 flex-1 px-3 text-sm">
                  Reintentar
                </button>
                <button type="button" onClick={logout} className="ui-button-ink min-h-10 flex-1 px-3 text-sm">
                  Cerrar sesión
                </button>
              </div>
            </div>
          </div>
        )}

        <nav
          id="primary-navigation"
          aria-label="Navegación móvil"
          className={`${menuOpen ? 'block' : 'hidden'} border-t border-sand-200 bg-white shadow-store lg:hidden`}
        >
          <div className="ui-container flex flex-col gap-1 py-4">
            {navigation.map((item) => item.anchor ? (
              <Link key={item.label} to={item.to} onClick={closeMenu} className={navClasses({ isActive: false }, true)}>
                {item.label}
              </Link>
            ) : (
              <NavLink key={item.label} to={item.to} end={item.end} className={(state) => navClasses(state, true)}>
                {item.label}
              </NavLink>
            ))}
            <Link to="/checkout" onClick={closeMenu} className="block rounded-xl px-4 py-3 text-base font-semibold text-graphite-700 hover:bg-sand-50 hover:text-accent-700">
              Carrito ({cartCount})
            </Link>
            <div className="mt-3 border-t border-sand-100 pt-4 md:hidden">{renderAuthActions(true)}</div>
          </div>
        </nav>
      </div>
    </header>
  );
}
