import { Link } from 'react-router-dom';

export default function StoreFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="ui-container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Link to="/" className="text-xl font-black uppercase tracking-tight text-ink-900">
            Mi Tienda
          </Link>
          <p className="mt-3 max-w-md text-sm leading-6 text-ink-500">
            Productos seleccionados, compra segura y una experiencia diseñada para moverse contigo.
          </p>
        </div>
        <nav aria-label="Navegación de tienda" className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink-900">Tienda</p>
          <Link to="/products" className="block text-sm text-ink-500 hover:text-brand-700">Todos los productos</Link>
          <Link to="/checkout" className="block text-sm text-ink-500 hover:text-brand-700">Carrito</Link>
        </nav>
        <nav aria-label="Navegación de cuenta" className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink-900">Cuenta</p>
          <Link to="/login" className="block text-sm text-ink-500 hover:text-brand-700">Iniciar sesión</Link>
          <Link to="/signup" className="block text-sm text-ink-500 hover:text-brand-700">Crear cuenta</Link>
        </nav>
      </div>
      <div className="border-t border-slate-100">
        <div className="ui-container flex flex-col gap-2 py-5 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Mi Tienda</p>
          <p>Compra segura con Stripe</p>
        </div>
      </div>
    </footer>
  );
}
