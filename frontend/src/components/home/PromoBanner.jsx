import { Link } from 'react-router-dom';

export default function PromoBanner() {
  return (
    <section aria-label="Colección del mes" className="ui-store-section bg-canvas">
      <div className="ui-container">
        <div className="relative overflow-hidden rounded-[2rem] bg-graphite-900 px-6 py-12 shadow-store sm:px-10 lg:px-16 lg:py-16">
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent-600/25 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-sand-100/10 blur-3xl" />

          <div className="relative grid gap-10 lg:grid-cols-[1fr_0.8fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent-300">Colección del mes</p>
              <h2 className="mt-4 max-w-xl text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                Calidad que se nota antes de abrir la caja
              </h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-sand-100/75">
                Cada producto de nuestra selección pasa por una curaduría simple: buen diseño, rendimiento real y una experiencia de compra sin ruido.
              </p>
              <Link to="/products" className="ui-button-accent mt-8">Descubrir la colección</Link>
            </div>

            <div className="relative mx-auto flex h-64 w-full max-w-md items-center justify-center">
              <div aria-hidden="true" className="absolute h-56 w-56 rounded-full bg-accent-600/30 blur-2xl" />
              <div className="relative grid h-48 w-48 place-items-center rounded-full border border-accent-300/50 bg-accent-600 shadow-glow">
                <span className="text-5xl font-black text-white">MT</span>
                <span className="absolute -bottom-9 text-[11px] font-bold uppercase tracking-[0.25em] text-sand-100">
                  Edición premium
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
