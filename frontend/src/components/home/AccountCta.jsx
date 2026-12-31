import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

export default function AccountCta() {
  const { user } = useContext(AuthContext);

  return (
    <section aria-label="Tu cuenta" className="ui-store-section bg-white">
      <div className="ui-container">
        <div className="ui-store-card relative overflow-hidden border-0 bg-gradient-to-br from-sand-100 via-white to-accent-100 px-6 py-12 text-center shadow-store sm:px-10">
          <div aria-hidden="true" className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent-300/30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-sand-300/40 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <p className="ui-eyebrow">Mi Tienda Club</p>
            <h2 className="ui-page-heading mt-3 lg:text-5xl">
              {user ? 'Tu espacio, siempre a mano' : 'Crea tu cuenta y compra más rápido'}
            </h2>
            <p className="ui-muted-text mx-auto mt-4 max-w-xl">
              {user
                ? 'Revisa tus datos y continúa explorando una selección pensada para ti.'
                : 'Guarda tus datos, accede a tus compras y agiliza cada checkout.'}
            </p>
            <Link to={user ? '/profile' : '/signup'} className="ui-button-accent mt-8">
              {user ? 'Ir a mi cuenta' : 'Crear cuenta gratis'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
