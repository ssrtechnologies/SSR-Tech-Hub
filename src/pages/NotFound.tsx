import { Button } from '../components/common/Button';
import { usePageMeta } from '../hooks/usePageMeta';

export function NotFound() {
  usePageMeta({
    title: 'Page Not Found | SSR Tech Hub',
    description: 'The requested page could not be found on SSR Tech Hub.',
  });

  return (
    <section className="py-24 sm:py-32 bg-white">
      <div className="max-w-lg mx-auto px-5 text-center">
        <p className="font-mono text-sm font-semibold text-[#04798C]">404</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#0F273B]">
          Page not found
        </h1>
        <p className="mt-3 text-[15px] text-[#56687A] leading-relaxed">
          The page you are looking for may have moved or does not exist. Explore our catalog or
          return to the homepage.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          <Button to="/" variant="primary" size="lg">
            Return Home
          </Button>
          <Button to="/programs" variant="outline" size="lg">
            Explore Programs
          </Button>
        </div>
      </div>
    </section>
  );
}
