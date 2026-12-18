import { Link } from 'react-router-dom';
import SectionHeading from '../components/SectionHeading';

export default function Home() {
  return (
    <main className="flex-1">
      <section className="ui-container flex min-h-[calc(100vh-4rem)] items-center py-12 sm:py-16">
      <div className="relative mx-auto w-full overflow-hidden rounded-[2rem] border border-brand-100 bg-white px-6 py-16 shadow-float sm:px-10 lg:px-16">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-100/70 blur-3xl"
        />
        <div className="relative">
          <SectionHeading
            align="center"
            eyebrow="Compra fácil y segura"
            title="Bienvenido a Mi Tienda"
            description="Explora una selección de productos y disfruta de una experiencia de compra clara, rápida y segura."
          />
          <div className="mt-8 flex justify-center">
            <Link to="/products" className="ui-button-primary">
              Ver productos
            </Link>
          </div>
        </div>
      </div>
      </section>
    </main>
  );
}
