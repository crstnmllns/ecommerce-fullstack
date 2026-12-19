import { Link } from 'react-router-dom';
import { useContext, useRef, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';

export default function Header() {
  const { user, logout, isLoading, authError } = useContext(AuthContext);
  const { itemCount } = useContext(CartContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeMenu = () => setMenuOpen(false);

  const handleMenuKeyDown = (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      menuButtonRef.current?.focus();
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
      <div
        className="ui-container relative flex min-h-16 items-center justify-between"
        onKeyDown={handleMenuKeyDown}
      >
        <Link
          to="/"
          onClick={closeMenu}
          className="text-xl font-bold tracking-tight text-brand-700 hover:text-brand-950"
        >
          Mi Tienda
        </Link>

        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex items-center gap-2 rounded-md p-2 text-ink-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 md:hidden"
          aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
        >
          <span>{menuOpen ? 'Cerrar' : 'Menú'}</span>
        </button>

        <nav
          id="primary-navigation"
          aria-label="Navegación principal"
          className={`${menuOpen ? 'flex' : 'hidden'} absolute left-0 right-0 top-full z-50 flex-col gap-3 border-t bg-white p-4 shadow-md md:static md:z-auto md:flex md:w-auto md:flex-row md:items-center md:gap-6 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
        >
          <Link to="/products" onClick={closeMenu} className="text-sm font-semibold text-ink-700 hover:text-brand-700">
            Productos
          </Link>
          <Link to="/checkout" onClick={closeMenu} className="text-sm font-semibold text-ink-700 hover:text-brand-700">
            Carrito ({itemCount})
          </Link>
          {isLoading ? (
            <span role="status" className="text-sm text-ink-500">Verificando sesión...</span>
          ) : authError ? (
            <span role="alert" className="text-sm text-red-600">{authError}</span>
          ) : user ? (
            <>
              <span className="text-sm text-ink-700">Hola, <span className="font-semibold">{user.name}</span></span>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={closeMenu}
                  className="rounded-lg border border-brand-200 px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
                >
                  Admin
                </Link>
              )}
              <button
                onClick={() => {
                  logout();
                  closeMenu();
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-ink-700 hover:border-slate-300 hover:bg-slate-50"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={closeMenu}
                className="ui-button-primary min-h-10 px-4 py-2"
              >
                Login
              </Link>
              <Link
                to="/signup"
                onClick={closeMenu}
                className="ui-button-secondary min-h-10 px-4 py-2"
              >
                Signup
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
