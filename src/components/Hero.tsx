import { useI18n } from '../i18n';
import { brand } from '../config/site';
import heroPhoto from '../assets/hero-bg.avif';

/* Анімація появи — на CSS (load-in), а не на JS: перший екран
   проявляється одразу з HTML, не чекаючи завантаження бандла. */

function Hero() {
  const { t } = useI18n();

  return (
    <section
      id="hero"
      className="relative flex min-h-[88vh] w-full items-center overflow-hidden pt-24 pb-16 lg:min-h-[92vh] lg:pt-32 lg:pb-24"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
        <div className="bg-grain absolute inset-0" />
        <div className="bg-honeycomb absolute inset-0" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_30%_50%,rgb(7_7_10/0.85),transparent_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-linear-to-t from-bg-main via-bg-main/70 to-transparent" />
      </div>

      <div className="container-site relative z-10 w-full">
        <div className="flex flex-col gap-10 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="contents text-center lg:col-span-7 lg:block">
            <h1 className="order-1 font-display text-[3.1rem] leading-[0.95] text-text-main uppercase sm:text-7xl md:text-8xl lg:text-[6rem]">
              {t.hero.headline.map((line, i) => (
                <span key={i} className="block overflow-hidden pb-[0.08em]">
                  <span
                    style={{ animationDelay: `${0.05 + i * 0.14}s` }}
                    className={`load-in block [--in-y:110%] ${line.accent ? 'text-accent-yellow' : ''}`}
                  >
                    {line.text}
                  </span>
                </span>
              ))}
            </h1>

            <div className="order-3 mt-6 flex flex-col items-center gap-6 lg:mt-8">
              <p
                style={{ animationDelay: '0.45s' }}
                className="load-in mx-auto max-w-md text-base text-text-muted sm:text-lg"
              >
                {t.hero.description}
              </p>
              <div
                style={{ animationDelay: '0.6s' }}
                className="load-in flex flex-wrap items-center justify-center gap-3 sm:gap-4"
              >
                <a href="#contacts" className="btn-primary shine">
                  {t.hero.primaryCta}
                </a>
                <a href="#works" className="btn-ghost">
                  {t.hero.secondaryCta}
                </a>
              </div>
            </div>
          </div>

          <div className="relative order-2 mx-auto w-full max-w-[19rem] lg:col-span-5 lg:mx-0 lg:ml-auto lg:max-w-sm">
            <span
              aria-hidden
              className="section-index pointer-events-none absolute -top-8 right-4 z-0 select-none"
            >
              {brand.short}
            </span>
            <div
              style={{ animationDelay: '0.1s' }}
              className="load-in relative z-10 [--in-scale:0.94] [--in-y:20px]"
            >
              <div className="shine clip-cut relative aspect-[4/5] w-full overflow-hidden border border-border-subtle bg-carbon">
                <img
                  src={heroPhoto}
                  alt={t.hero.photoAlt}
                  width={960}
                  height={1280}
                  fetchPriority="high"
                  className="absolute inset-0 size-full object-cover"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 border border-accent-yellow/20"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
