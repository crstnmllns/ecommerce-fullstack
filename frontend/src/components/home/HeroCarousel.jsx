import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const slides = [
  {
    eyebrow: 'Colección tecnología',
    title: 'Pantallas que convierten cada noche en cine',
    description: 'Televisores seleccionados por contraste, color y tamaño para que encuentres el equipo correcto sin comparar decenas de opciones.',
    ctaLabel: 'Explorar televisores',
    category: 'Televisores',
    tag: 'Immersive view',
    image: '/images/televisor.svg',
    imageAlt: 'Ilustración de un televisor',
    visualClass: 'bg-gradient-to-br from-sand-100 via-sand-50 to-accent-100'
  },
  {
    eyebrow: 'Colección sonido',
    title: 'Sonido premium para espacios reales',
    description: 'Parlantes portátiles y de escritorio con presencia, claridad y diseño para acompañarte en casa o en movimiento.',
    ctaLabel: 'Descubrir parlantes',
    category: 'Parlantes',
    tag: 'Studio sound',
    image: '/images/parlante.svg',
    imageAlt: 'Ilustración de un parlante portátil',
    visualClass: 'bg-gradient-to-br from-accent-100 via-sand-50 to-sand-200'
  },
  {
    eyebrow: 'Colección estilo',
    title: 'Zapatillas para moverte con confianza',
    description: 'Siluetas versátiles, comodidad real y acabados que funcionan tanto para el día a día como para entrenar.',
    ctaLabel: 'Ver zapatillas',
    category: 'Zapatillas',
    tag: 'Everyday motion',
    image: '/images/zapatillas.svg',
    imageAlt: 'Ilustración de zapatillas deportivas',
    visualClass: 'bg-gradient-to-br from-sand-200 via-sand-100 to-accent-100'
  }
];

const ArrowIcon = ({ direction }) => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
    style={{ transform: direction === 'right' ? 'rotate(180deg)' : 'none' }}
  >
    <path d="m14 6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function HeroCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const touchStart = useRef(null);
  const slide = slides[active];
  const isPaused = paused || interactionPaused;

  useEffect(() => {
    if (isPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const showNext = () => setActive((current) => (current + 1) % slides.length);
  const showPrevious = () => setActive((current) => (current - 1 + slides.length) % slides.length);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showNext();
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showPrevious();
    }
  };

  const handleTabKeyDown = (event) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (active + 1) % slides.length;
    else if (event.key === 'ArrowLeft') nextIndex = (active - 1 + slides.length) % slides.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = slides.length - 1;
    else return;

    event.preventDefault();
    event.stopPropagation();
    setActive(nextIndex);
    document.getElementById(`hero-tab-${nextIndex}`)?.focus();
  };

  const handleTouchEnd = (event) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 50) {
      if (distance < 0) showNext();
      else showPrevious();
    }
    touchStart.current = null;
  };

  return (
    <section
      id="inicio"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Destacados de Mi Tienda"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setInteractionPaused(true)}
      onMouseLeave={() => setInteractionPaused(false)}
      onFocusCapture={() => setInteractionPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteractionPaused(false);
      }}
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={handleTouchEnd}
      className="ui-store-section scroll-mt-28 bg-canvas focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2"
    >
      <div className="ui-container">
        <div className="ui-store-card overflow-hidden border-0 shadow-store">
          <div
            id="hero-slide-panel"
            role="tabpanel"
            aria-label={`Destacado ${active + 1} de ${slides.length}`}
            aria-labelledby={`hero-tab-${active}`}
            aria-live={isPaused ? 'polite' : 'off'}
            className="grid lg:grid-cols-[1.05fr_0.95fr]"
          >
            <div className="relative z-10 px-6 py-12 sm:px-10 lg:px-16 lg:py-20">
              <p className="ui-eyebrow">{slide.eyebrow}</p>
              <h1 className="ui-page-heading mt-4 max-w-xl lg:text-5xl">{slide.title}</h1>
              <p className="ui-muted-text mt-5 max-w-lg">{slide.description}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to={`/products?category=${encodeURIComponent(slide.category)}`}
                  className="ui-button-accent"
                >
                  {slide.ctaLabel}
                </Link>
                <Link to="/products" className="ui-button-ink">Ver todo</Link>
              </div>
            </div>

            <div className={`relative min-h-[22rem] overflow-hidden sm:min-h-[30rem] ${slide.visualClass}`}>
              <div aria-hidden="true" className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white/60 blur-3xl" />
              <div aria-hidden="true" className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-accent-300/40 blur-3xl" />
              <img
                key={slide.image}
                src={slide.image}
                alt={slide.imageAlt}
                className="relative mx-auto h-full w-full max-w-lg object-contain p-8 drop-shadow-2xl transition duration-700 sm:p-12"
              />
              <span className="absolute bottom-6 left-6 rounded-full border border-white/70 bg-white/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-graphite-700 backdrop-blur">
                {slide.tag}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-graphite-500">
            {String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </p>
          <div
            role="tablist"
            aria-label="Seleccionar destacado"
            aria-orientation="horizontal"
            onKeyDown={handleTabKeyDown}
            className="flex items-center gap-2"
          >
            {slides.map((item, index) => (
              <button
                key={item.tag}
                id={`hero-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-controls="hero-slide-panel"
                aria-label={`Ir al destacado ${index + 1}: ${item.eyebrow}`}
                tabIndex={active === index ? 0 : -1}
                onClick={() => setActive(index)}
                className={`h-2.5 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2 ${
                  active === index ? 'w-10 bg-accent-600' : 'w-2.5 bg-sand-300 hover:bg-accent-300'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaused((current) => !current)}
              aria-pressed={paused}
              className="min-h-11 rounded-full border border-sand-200 bg-white px-4 text-xs font-bold text-graphite-700 hover:border-accent-300 hover:text-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500"
            >
              {paused ? 'Reanudar' : 'Pausar'}
            </button>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Destacado anterior"
              className="grid h-11 w-11 place-items-center rounded-full border border-sand-200 bg-white text-graphite-700 hover:border-accent-300 hover:text-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500"
            >
              <ArrowIcon direction="left" />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Destacado siguiente"
              className="grid h-11 w-11 place-items-center rounded-full border border-sand-200 bg-white text-graphite-700 hover:border-accent-300 hover:text-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500"
            >
              <ArrowIcon direction="right" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
