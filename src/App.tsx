import { I18nContext, i18nValues } from './i18n';
import type { Route } from './lib/routes';
import { useReveal } from './lib/reveal';
import { RouteContext } from './lib/route-context';
import Header from './components/Header';
import Hero from './components/Hero';
import Marquee from './components/Marquee';
import Services from './components/Services';
import Works from './components/Works';
import Partners from './components/Partners';
import Reviews from './components/Reviews';
import FAQ from './components/FAQ';
import Contact from './components/Contact';
import ReviewPage from './components/ReviewPage';
import NotFound from './components/NotFound';
import ServicePage from './components/ServicePage';

function HomePage() {
  useReveal();

  return (
    <div className="relative min-h-screen bg-bg-main bg-grain font-sans text-text-main">
      <Header />
      <main>
        <Hero />
        <Marquee />
        <Services />
        <Works />
        <Partners />
        <Reviews />
        <FAQ />
        <Contact />
      </main>
    </div>
  );
}

const PAGES = {
  home: HomePage,
  review: ReviewPage,
  notFound: NotFound,
  service: ServicePage,
};

export default function App({ route }: { route: Route }) {
  const Page = PAGES[route.page];
  return (
    <I18nContext value={i18nValues[route.lang]}>
      <RouteContext value={route}>
        <Page />
      </RouteContext>
    </I18nContext>
  );
}
