import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import HeroCarousel from '../components/home/HeroCarousel';
import TrustStrip from '../components/home/TrustStrip';
import CategoryGrid from '../components/home/CategoryGrid';
import FeaturedProducts from '../components/home/FeaturedProducts';
import PromoBanner from '../components/home/PromoBanner';
import AccountCta from '../components/home/AccountCta';

export default function Home() {
  const { hash, key, pathname } = useLocation();

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!hash) {
      if (pathname === '/') {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      return undefined;
    }

    const target = document.getElementById(hash.slice(1));
    if (!target) return undefined;

    const frame = window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [hash, key, pathname]);

  return (
    <main className="flex-1">
      <HeroCarousel />
      <TrustStrip />
      <CategoryGrid />
      <FeaturedProducts />
      <PromoBanner />
      <AccountCta />
    </main>
  );
}
