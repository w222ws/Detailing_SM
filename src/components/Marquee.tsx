import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n';
import { cx } from '../lib/utils';

/* Два рядки, що їдуть назустріч. Базовий рух — CSS-анімація transform
   (.marquee-track у index.css), тобто на відеокарті. Скрол у будь-який
   бік лише розганяє стрічку, рядки трохи нахиляються. Напрямок НЕ
   міняємо: розворот (від'ємний playbackRate) давав ривки на телефоні.

   Чому не лагає: анімуються лише ДВА елементи (рядки цілком, не кожне
   слово); JS працює тільки поки стрічка розганяється після скролу
   (rAF сам зупиняється, коли розгін згас), а поза екраном анімація
   на паузі (data-paused) і скрол ігнорується. */

/* Телефон: ~42px — щоб стрічку було видно й можна прочитати на ходу */
const WORD =
  'text-[2.6rem] leading-none font-black uppercase sm:text-5xl md:text-6xl lg:text-8xl';
const GAP = 'gap-7 pr-7 sm:gap-10 sm:pr-10 lg:gap-16 lg:pr-16';

function Line({
  items,
  reverse,
  className,
}: {
  items: string[];
  reverse?: boolean;
  className: string;
}) {
  return (
    <div
      className={cx(
        'inline-flex',
        reverse ? 'marquee-track-reverse' : 'marquee-track',
      )}
    >
      {/* Вміст двічі: зсув на -50% дає безшовний цикл */}
      {[0, 1].map((copy) => (
        <div
          key={copy}
          aria-hidden={copy === 1 || undefined}
          className={cx('flex shrink-0 items-center', GAP)}
        >
          {items.map((item) => (
            <span key={item} className={cx(WORD, className)}>
              {item}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function useScrollDrive() {
  const sectionRef = useRef<HTMLElement>(null);
  const skewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    let visible = false;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) delete el.dataset.paused;
      else el.dataset.paused = '';
    });
    io.observe(el);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return () => io.disconnect();

    const anims = el
      .getAnimations({ subtree: true })
      .filter((a) => a instanceof CSSAnimation);

    let boost = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let raf = 0;

    const apply = () => {
      // updatePlaybackRate — без ривка: швидкість міняється синхронно
      // з відеокартою, а не «перескоком» позиції
      for (const a of anims) a.updatePlaybackRate(1 + boost);
      if (skewRef.current)
        skewRef.current.style.transform = `skewX(${(-Math.min(boost, 4) * 2.5).toFixed(2)}deg)`;
    };

    const tick = () => {
      boost *= 0.93;
      if (boost < 0.01) boost = 0;
      apply();
      raf = boost > 0 ? requestAnimationFrame(tick) : 0;
    };

    const onScroll = () => {
      const now = performance.now();
      const dy = window.scrollY - lastY;
      const dt = Math.max(16, now - lastT);
      lastY = window.scrollY;
      lastT = now;
      if (!visible || dy === 0) return;
      boost = Math.min(4, Math.max(boost, (Math.abs(dy) / dt) * 2.2));
      if (!raf) raf = requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return { sectionRef, skewRef };
}

function Marquee() {
  const { t } = useI18n();
  const { sectionRef, skewRef } = useScrollDrive();

  return (
    <section
      ref={sectionRef}
      className="relative z-20 w-full overflow-hidden bg-bg-main bg-grain py-8 font-display tracking-tight whitespace-nowrap select-none sm:py-10 lg:py-12 lg:tracking-tighter"
    >
      <div ref={skewRef} className="will-change-transform">
        <div className="-skew-y-1 lg:-skew-y-2">
          <Line items={t.marquee.lineOne} className="text-text-dim" />
        </div>
        <div className="relative mt-2 skew-y-1 sm:mt-3 lg:mt-4 lg:skew-y-2">
          <Line
            items={t.marquee.lineTwo}
            reverse
            className="text-stroke-neon"
          />
        </div>
      </div>

      {/* Краї розчиняються в тлі */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-bg-main),transparent_18%,transparent_82%,var(--color-bg-main))]"
      />
    </section>
  );
}

export default Marquee;
