import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { HERO_VIDEO } from '../config/site';
import { servicePhoto } from '../config/services';
import { cx } from '../lib/utils';
import heroPhoto from '../assets/hero-bg.avif';

/* Перший екран головної — фото або відео на весь екран, текст і кнопки
   запису внизу ліворуч, над затемненням. Кнопки видно одразу.

   Кадр різний для телефона й комп'ютера: на телефоні 4:5
   (hero-bg.avif / HERO_VIDEO.mobile), на комп'ютері горизонтальний
   (hero-bg-wide.avif / HERO_VIDEO.desktop). Фото — перші кадри
   роликів, тож відео проявляється без стрибка картинки.

   Відео підтягуємо лише після завантаження сторінки: спершу фото
   (воно ж — головна картинка екрана для Google, LCP), потім ролик
   плавно проявляється поверх. Не вантажимо його в режимі економії
   трафіку й при вимкнених анімаціях; поза екраном — пауза.

   Анімація тексту — на CSS (load-in): з'являється одразу з HTML. */

const wideFiles = import.meta.glob<string>('../assets/hero-bg-wide.avif', {
  eager: true,
  import: 'default',
});
const heroWide = Object.values(wideFiles)[0] ?? servicePhoto('ppf');

const DESKTOP_MQ = '(min-width: 64rem)';

function useHeroVideo() {
  const [src, setSrc] = useState('');
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const pick = () =>
      window.matchMedia(DESKTOP_MQ).matches
        ? HERO_VIDEO.desktop
        : HERO_VIDEO.mobile;
    if (!pick()) return;
    const conn = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (conn?.saveData) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const start = () => setSrc(pick());
    if (document.readyState === 'complete') {
      const id = window.setTimeout(start, 300);
      return () => window.clearTimeout(id);
    }
    window.addEventListener('load', start, { once: true });
    return () => window.removeEventListener('load', start);
  }, []);

  /* Поза екраном — пауза: не гріємо телефон і не їмо батарею */
  useEffect(() => {
    const video = videoRef.current;
    if (!src || !video) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, [src]);

  return { src, playing, setPlaying, videoRef };
}

function HeroMedia({ alt }: { alt: string }) {
  const { src, playing, setPlaying, videoRef } = useHeroVideo();

  return (
    <>
      <picture>
        {heroWide && <source media={DESKTOP_MQ} srcSet={heroWide} />}
        <img
          src={heroPhoto}
          alt={alt}
          width={576}
          height={720}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
        />
      </picture>
      {src && (
        <video
          ref={videoRef}
          src={src}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          onPlaying={() => setPlaying(true)}
          className={cx(
            'absolute inset-0 size-full object-cover transition-opacity duration-700',
            playing ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
    </>
  );
}

function Hero() {
  const { t } = useI18n();

  return (
    <section
      id="hero"
      className="relative isolate flex min-h-[100svh] w-full flex-col justify-end overflow-hidden pt-28 pb-10 lg:pb-20"
    >
      {/* без анімації появи: це головна картинка екрана (LCP).
          Телефон: кадр 4:5 зверху, що зникає в чорне, текст — під ним
          (горизонтальне відео на весь вузький екран — надто близько).
          Комп'ютер: на весь екран. */}
      <div className="absolute inset-x-0 top-0 -z-10 aspect-[4/5] lg:inset-0 lg:aspect-auto">
        <HeroMedia alt={t.hero.photoAlt} />
        {/* зверху — під шапку; знизу — під текст; на десктопі ще й зліва */}
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-b from-bg-main/70 via-transparent via-25% to-transparent"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-bg-main via-bg-main/60 via-25% to-transparent to-60% lg:from-5% lg:via-bg-main/40 lg:via-30% lg:to-60%"
        />
        <div
          aria-hidden
          className="absolute inset-0 hidden bg-linear-to-r from-bg-main/90 via-bg-main/50 via-40% to-transparent to-75% lg:block"
        />
      </div>

      <div className="container-site w-full">
        <div className="max-w-3xl">
          <h1 className="font-display text-[3.4rem] leading-[0.92] text-text-main uppercase sm:text-7xl md:text-8xl lg:text-[6.5rem]">
            {t.hero.headline.map((line, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <span
                  style={{ animationDelay: `${0.1 + i * 0.14}s` }}
                  className={cx(
                    'load-in block [--in-y:110%]',
                    line.accent && 'text-accent-yellow',
                  )}
                >
                  {line.text}
                </span>
              </span>
            ))}
          </h1>

          <p
            style={{ animationDelay: '0.4s' }}
            className="load-in mt-4 max-w-md text-base leading-relaxed text-text-main/85 sm:text-lg lg:mt-6"
          >
            {t.hero.description}
          </p>

          <div
            style={{ animationDelay: '0.55s' }}
            className="load-in mt-6 flex gap-3 sm:gap-4 lg:mt-8"
          >
            <a
              href="#contacts"
              className="btn-primary shine flex-1 px-4 text-base sm:flex-none sm:px-[1.9rem] sm:text-[1.15rem]"
            >
              {t.hero.primaryCta}
            </a>
            <a
              href="#works"
              className="btn-ghost flex-1 bg-bg-main/40 px-4 text-base backdrop-blur-sm sm:flex-none sm:px-[1.9rem] sm:text-[1.15rem]"
            >
              {t.hero.secondaryCta}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
