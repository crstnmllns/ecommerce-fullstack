import { Link } from 'react-router-dom';

export default function StoreFooter() {
  return (
    <footer className="mt-auto border-t border-graphite-900 bg-graphite-900 text-sand-100">
      <div className="ui-container grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Link to="/" className="inline-flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2 focus:ring-offset-graphite-900">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-600 text-sm font-black text-white shadow-glow">
              MT
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-white">Mi Tienda</span>
          </Link>
          <p className="mt-4 max-w-md text-sm leading-6 text-sand-200/80">
            Productos seleccionados, compra segura y una experiencia diseñada para moverse contigo.
          </p>
        </div>
        <nav aria-label="Navegación de tienda" className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent-300">Tienda</p>
          <Link to="/products" className="block text-sm text-sand-100/80 hover:text-accent-300">Todos los productos</Link>
          <Link to="/checkout" className="block text-sm text-sand-100/80 hover:text-accent-300">Carrito</Link>
        </nav>
        <nav aria-label="Navegación de cuenta" className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent-300">Cuenta</p>
          <Link to="/login" className="block text-sm text-sand-100/80 hover:text-accent-300">Iniciar sesión</Link>
          <Link to="/signup" className="block text-sm text-sand-100/80 hover:text-accent-300">Crear cuenta</Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="ui-container flex flex-col gap-2 py-5 text-xs text-sand-200/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Mi Tienda</p>
          <p>Compra segura con Stripe</p>
        </div>
      </div>
    </footer>
  );
}
