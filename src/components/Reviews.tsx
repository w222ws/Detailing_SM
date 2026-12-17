import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  CaretLeftIcon,
  CaretRightIcon,
  MapPinIcon,
  StarIcon,
} from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { reviews, type Review } from '../config/reviews';
import { locations } from '../config/locations';
import { revealDelay } from '../lib/reveal';
import { cx, pad2 } from '../lib/utils';
import SectionHeading from './ui/SectionHeading';

/* Відгуки — стопка карток: тап або свайп відкидає верхню, вона йде
   в кінець. Рух — лише transform верхньої картки (відеокарта).
   Під заголовком — маршрут до студій: прочитав → поїхав. */

const REST = [
  'translate3d(0,0,0) rotate(0deg)',
  'translate3d(0,14px,0) rotate(-3deg) scale(0.955)',
  'translate3d(0,28px,0) rotate(2.5deg) scale(0.91)',
];
const REST_HIDDEN = 'translate3d(0,28px,0) scale(0.91)';

/** Найдовший відгук задає висоту стопки — картки не стрибають. */
const LONGEST = reviews.reduce<Review | undefined>(
  (a, r) => (!a || r.text.length > a.text.length ? r : a),
  undefined,
);

function Card({ review }: { review: Review }) {
  const { t } = useI18n();
  return (
    <figure className="clip-cut flex h-full flex-col border border-border-subtle bg-bg-card p-6 shadow-card sm:p-8">
      <span
        role="img"
        aria-label={t.reviews.rating(review.rating)}
        className="inline-flex gap-0.5"
      >
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon
            key={i}
            aria-hidden
            weight={i < review.rating ? 'fill' : 'regular'}
            className={cx(
              'size-4',
              i < review.rating ? 'text-accent-yellow' : 'text-border-strong',
            )}
          />
        ))}
      </span>
      <blockquote className="mt-5 flex-1 text-base leading-relaxed text-text-main select-none sm:text-lg">
        {review.text}
      </blockquote>
      <figcaption className="mt-7 border-t border-border-subtle pt-4 font-display text-base font-bold tracking-wide text-text-main uppercase sm:text-lg">
        {review.name}
      </figcaption>
    </figure>
  );
}

/** Стрілка під стопкою: рамка — шар на 1px, щоб обвід ішов по зрізаному куту. */
function StackButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group clip-cut-sm inline-flex bg-border-strong p-px transition-colors duration-200 hover:bg-accent-yellow"
    >
      <span className="clip-cut-sm grid size-[2.875rem] place-items-center bg-bg-main text-text-main transition-colors duration-200 group-hover:text-accent-yellow group-active:bg-bg-card">
        {children}
      </span>
    </button>
  );
}

function Reviews() {
  const { t } = useI18n();
  const [order, setOrder] = useState(() => reviews.map((_, i) => i));
  const stack = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    dx: number;
    t: number;
    active: boolean;
  } | null>(null);
  const busy = useRef(false);
  const [title, accent] = t.reviews.heading;

  if (!reviews.length) return null;

  const topCard = () =>
    stack.current?.querySelector<HTMLElement>('[data-pos="0"]') ?? null;

  /** Верхня картка відлітає вбік і йде в кінець стопки. */
  const fly = (dir: 1 | -1) => {
    const card = topCard();
    if (!card || busy.current) return;
    busy.current = true;
    card.style.transition = 'transform 0.3s ease-in';
    card.style.transform = `translate3d(${dir * window.innerWidth}px,0,0) rotate(${dir * 26}deg)`;
    window.setTimeout(() => {
      card.style.transition = 'none';
      setOrder((o) => [...o.slice(1), o[0]]);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          card.style.transition = '';
          busy.current = false;
        }),
      );
    }, 290);
  };

  /** Назад: остання картка повертається нагору стопки. */
  const prev = () => {
    if (busy.current) return;
    setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]);
  };

  const back = () => {
    const card = topCard();
    if (!card) return;
    card.style.transition = '';
    card.style.transform = REST[0];
  };

  const onDown = (e: PointerEvent) => {
    if (busy.current) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      t: Date.now(),
      active: false,
    };
  };

  const onMove = (e: PointerEvent) => {
    const s = drag.current;
    const card = topCard();
    if (!s || !card) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.active) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      s.active = true;
      stack.current?.setPointerCapture(e.pointerId);
      card.style.transition = 'none';
    }
    s.dx = dx;
    card.style.transform = `translate3d(${dx}px,0,0) rotate(${dx / 16}deg)`;
  };

  const onUp = () => {
    const s = drag.current;
    drag.current = null;
    if (!s) return;
    const speed = Math.abs(s.dx) / Math.max(1, Date.now() - s.t);
    if (!s.active) fly(-1);
    else if (Math.abs(s.dx) > 70 || speed > 0.5) fly(s.dx > 0 ? 1 : -1);
    else back();
  };

  const onCancel = () => {
    drag.current = null;
    back();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') fly(1);
    else if (e.key === 'ArrowLeft') prev();
  };

  return (
    <section
      id="reviews"
      className="relative overflow-hidden bg-bg-main py-20 sm:py-24 lg:py-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 select-none"
      >
        {/* Тут секція висока, тож соти й відблиск розтягуються — приглушуємо,
            щоб тло було таким же темним, як в інших секціях */}
        <div className="bg-honeycomb absolute inset-0 opacity-55" />
        <div className="absolute inset-0 bg-[linear-gradient(var(--color-bg-main),transparent_7rem,transparent_calc(100%-7rem),var(--color-bg-main))]" />
      </div>

      <div className="container-site relative grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16 xl:gap-x-24">
        <SectionHeading
          title={title}
          accent={accent}
          intro={t.reviews.intro}
          className="lg:col-start-1 lg:row-start-1"
        />

        <div
          data-reveal
          style={revealDelay(100)}
          className="relative self-center lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <div
            ref={stack}
            role="group"
            aria-roledescription={t.reviews.stackRole}
            aria-label={t.reviews.stackLabel}
            tabIndex={0}
            onKeyDown={onKey}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onCancel}
            className="relative mx-auto w-full max-w-xl cursor-grab select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-yellow active:cursor-grabbing"
          >
            {LONGEST && (
              <div aria-hidden className="invisible pb-8">
                <Card review={LONGEST} />
              </div>
            )}

            {order.map((cardIndex, pos) => (
              <div
                key={cardIndex}
                data-pos={pos}
                aria-hidden={pos !== 0}
                className={cx(
                  'absolute inset-x-0 top-0 bottom-8 transition-transform duration-300 ease-out will-change-transform [touch-action:pan-y]',
                  pos > 2 && 'pointer-events-none opacity-0',
                )}
                style={{
                  transform: REST[pos] ?? REST_HIDDEN,
                  zIndex: reviews.length - pos,
                }}
              >
                <Card review={reviews[cardIndex]} />
              </div>
            ))}
          </div>

          {/* Керування стопкою: лічильник і стрілки — видно, скільки
              відгуків і як гортати */}
          <div className="mx-auto mt-3 flex w-full max-w-xl items-center justify-between gap-4">
            <p
              aria-live="polite"
              className="font-mono text-sm font-bold tracking-widest text-text-dim tabular-nums"
            >
              <span className="text-accent-yellow">{pad2(order[0] + 1)}</span>
              {' / '}
              {pad2(reviews.length)}
            </p>
            <div className="flex gap-2">
              <StackButton label={t.reviews.prev} onClick={prev}>
                <CaretLeftIcon aria-hidden weight="bold" className="size-5" />
              </StackButton>
              <StackButton label={t.reviews.next} onClick={() => fly(1)}>
                <CaretRightIcon aria-hidden weight="bold" className="size-5" />
              </StackButton>
            </div>
          </div>
        </div>

        <div
          data-reveal
          style={revealDelay(160)}
          className="lg:col-start-1 lg:row-start-2 lg:self-end"
        >
          {/* Після відгуків — м'який перехід до візиту: одне речення
              й дві студії з міткою на карті, без окремого заголовка */}
          <p className="border-t border-border-subtle pt-6 text-base leading-relaxed text-text-muted">
            <span className="font-semibold text-text-main">
              {t.reviews.visitTitle}
            </span>{' '}
            {t.reviews.visitText}
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {locations.map((loc) => (
              <li key={loc.id}>
                <a
                  href={loc.routeUrl}
                  aria-label={`${t.common.route}: ${t.locations[loc.id].street}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group clip-cut-sm flex bg-border-strong p-px transition-colors duration-200 hover:bg-accent-yellow"
                >
                  <span className="clip-cut-sm flex h-14 w-full items-center gap-3 bg-bg-main px-4 transition-colors duration-200 group-hover:bg-bg-card">
                    <MapPinIcon
                      aria-hidden
                      weight="fill"
                      className="size-5 shrink-0 text-accent-yellow"
                    />
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold text-text-main transition-colors group-hover:text-accent-yellow">
                        {t.locations[loc.id].street}
                      </span>
                      <span className="font-ui text-[0.6rem] text-text-dim">
                        {t.city} · {t.common.route}
                      </span>
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default Reviews;
