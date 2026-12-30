import { Link } from 'react-router-dom';

const collections = [
  {
    name: 'Zapatillas',
    description: 'Comodidad para entrenar, caminar y vivir el día.',
    image: '/images/zapatillas.svg',
    tone: 'from-sand-100 to-accent-100'
  },
  {
    name: 'Televisores',
    description: 'Imágenes nítidas para series, cine y juegos.',
    image: '/images/televisor.svg',
    tone: 'from-accent-100 to-sand-200'
  },
  {
    name: 'Parlantes',
    description: 'Sonido claro para casa, escritorio o viaje.',
    image: '/images/parlante.svg',
    tone: 'from-sand-200 to-sand-50'
  }
];

export default function CategoryGrid() {
  return (
    <section id="colecciones" className="ui-store-section scroll-mt-28 bg-canvas">
      <div className="ui-container">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="ui-eyebrow">Compra por colección</p>
            <h2 className="ui-page-heading mt-3 lg:text-5xl">Encuentra tu próxima favorita</h2>
            <p className="ui-muted-text mt-4">
              Tres universos seleccionados para simplificar tu elección.
            </p>
          </div>
          <Link to="/products" className="ui-button-ink self-start sm:self-auto">
            Ver todo el catálogo
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {collections.map((collection, index) => (
            <Link
              key={collection.name}
              to={`/products?category=${encodeURIComponent(collection.name)}`}
              className="ui-store-card group overflow-hidden p-3 transition duration-300 hover:-translate-y-1 hover:border-accent-300 hover:shadow-store focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2"
              aria-label={`Explorar la colección ${collection.name}`}
            >
              <div className={`relative flex h-52 items-center justify-center overflow-hidden rounded-[1.35rem] bg-gradient-to-br ${collection.tone}`}>
                <span className="absolute left-4 top-4 text-xs font-black tracking-[0.2em] text-graphite-500">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <img
                  src={collection.image}
                  alt=""
                  className="h-40 w-40 object-contain drop-shadow-xl transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="px-3 py-5">
                <h3 className="text-lg font-black tracking-tight text-graphite-900">{collection.name}</h3>
                <p className="ui-muted-text mt-2 text-sm leading-6">{collection.description}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-accent-700">
                  Explorar
                  <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M5 12h14m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
