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
          className="inline-flex items-center gap-2 rounded-md p-2 text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 md:hidden"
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
          <Link to="/products" onClick={closeMenu} className="text-gray-700 hover:text-indigo-600">
            Productos
          </Link>
          <Link to="/checkout" onClick={closeMenu} className="text-gray-700 hover:text-indigo-600">
            Carrito ({itemCount})
          </Link>
          {isLoading ? (
            <span role="status" className="text-gray-500">Verificando sesión...</span>
          ) : authError ? (
            <span role="alert" className="text-sm text-red-600">{authError}</span>
          ) : user ? (
            <>
              <span className="text-gray-700">Hola, <span className="font-medium">{user.name}</span></span>
              <button
                onClick={() => {
                  logout();
                  closeMenu();
                }}
                className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={closeMenu}
                className="px-3 py-1 bg-indigo-500 text-white rounded hover:bg-indigo-600 transition"
              >
                Login
              </Link>
              <Link
                to="/signup"
                onClick={closeMenu}
                className="px-3 py-1 border border-indigo-500 text-indigo-500 rounded hover:bg-indigo-50 transition"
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
