const benefits = [
  {
    icon: 'shield',
    title: 'Pago protegido',
    description: 'Checkout seguro con Stripe en cada compra.'
  },
  {
    icon: 'truck',
    title: 'Envío cuidado',
    description: 'Tu pedido llega bien protegido y a tiempo.'
  },
  {
    icon: 'refresh',
    title: 'Cambios sencillos',
    description: 'Revisa tu compra y gestiona devoluciones sin fricción.'
  },
  {
    icon: 'support',
    title: 'Soporte cercano',
    description: 'Respuestas claras cuando necesitas ayuda.'
  }
];

const ServiceIcon = ({ type }) => {
  const paths = {
    shield: <path d="M12 3 5 6v5c0 4.6 3 8.2 7 10 4-1.8 7-5.4 7-10V6l-7-3Zm-2.5 9 2 2 4-4" strokeLinejoin="round" strokeLinecap="round" />,
    truck: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" strokeLinejoin="round" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
    refresh: <><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" strokeLinecap="round" strokeLinejoin="round" /></>,
    support: <><path d="M5 13a7 7 0 0 1 14 0v4a3 3 0 0 1-3 3h-2v-6h5M5 13v4a3 3 0 0 0 3 3h2v-6H5" strokeLinecap="round" strokeLinejoin="round" /></>
  };

  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      {paths[type]}
    </svg>
  );
};

export default function TrustStrip() {
  return (
    <section id="beneficios" aria-label="Beneficios de comprar en Mi Tienda" className="scroll-mt-28 border-y border-sand-200 bg-white/70">
      <div className="ui-container grid grid-cols-2 gap-x-6 gap-y-7 py-10 sm:gap-y-8 lg:grid-cols-4">
        {benefits.map((benefit) => (
          <div key={benefit.title} className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-100 text-accent-700">
              <ServiceIcon type={benefit.icon} />
            </span>
            <div>
              <p className="text-sm font-bold text-graphite-900">{benefit.title}</p>
              <p className="mt-1 text-xs leading-5 text-graphite-500">{benefit.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
