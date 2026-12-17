import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  ArrowUpRightIcon,
  CaretLeftIcon,
  CaretRightIcon,
  XIcon,
  InstagramLogoIcon,
} from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { compare, gallery } from '../config/works';
import { INSTAGRAM_URL } from '../config/site';
import { revealDelay } from '../lib/reveal';
import { useMediaQuery } from '../lib/hooks';
import { cx, pad2 } from '../lib/utils';
import HexOutline from './ui/HexOutline';
import SectionHeading from './ui/SectionHeading';

const TAG =
  'pointer-events-none absolute top-3 bg-bg-main/75 px-2.5 py-1 font-mono text-[0.65rem] font-bold tracking-widest uppercase sm:top-4 sm:text-xs';

function Compare({ before, after }: { before: string; after: string }) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const pos = useRef(50);
  const frame = useRef(0);
  const rect = useRef<DOMRect | null>(null);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /* Позиція живе в ref і пишеться в CSS-змінну раз на кадр — без ререндерів. */
  const setPos = useCallback((v: number) => {
    pos.current = Math.min(100, Math.max(0, v));
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      box.current?.style.setProperty('--pos', `${pos.current}%`);
      thumb.current?.setAttribute(
        'aria-valuenow',
        String(Math.round(pos.current)),
      );
    });
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const path = [50, 21, 79, 50];
    const SEG_MS = 420;

    const sweep = () => {
      const start = performance.now();
      const total = SEG_MS * (path.length - 1);

      const tick = (now: number) => {
        const elapsed = now - start;
        const segIdx = Math.min(path.length - 2, Math.floor(elapsed / SEG_MS));
        const t = Math.min(1, (elapsed - segIdx * SEG_MS) / SEG_MS);
        const eased = 1 - Math.pow(1 - t, 3);

        setPos(path[segIdx] + (path[segIdx + 1] - path[segIdx]) * eased);

        if (elapsed < total) requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        window.setTimeout(sweep, 350);
      },
      { threshold: 0.5 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [setPos]);

  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = rect.current;
    if (r && r.width) setPos(((e.clientX - r.left) / r.width) * 100);
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    rect.current = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    fromPointer(e);
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e);
  };

  const onKey = (e: ReactKeyboardEvent<HTMLSpanElement>) => {
    const step = e.shiftKey ? 10 : 5;

    if (e.key === 'ArrowLeft') setPos(pos.current - step);
    else if (e.key === 'ArrowRight') setPos(pos.current + step);
    else if (e.key === 'Home') setPos(0);
    else if (e.key === 'End') setPos(100);
    else return;

    e.preventDefault();
  };

  return (
    <div
      ref={box}
      onPointerDown={onDown}
      onPointerMove={onMove}
      className="clip-cut relative [--pos:50%] aspect-[4/3] cursor-ew-resize overflow-hidden border border-border-subtle bg-carbon shadow-card select-none [touch-action:pan-y] sm:aspect-[16/10] lg:aspect-[16/9]"
    >
      <img
        src={after}
        alt={t.works.afterAlt}
        draggable={false}
        decoding="async"
        loading="lazy"
        className="pointer-events-none absolute inset-0 size-full object-cover"
      />

      <div
        aria-hidden
        className="cmp-window pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src={before}
          alt={t.works.beforeAlt}
          draggable={false}
          decoding="async"
          loading="lazy"
          className="cmp-window-img absolute inset-0 size-full object-cover"
        />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgb(7_7_10/0.45))]"
      />

      <span className={cx(TAG, 'left-3 text-text-main sm:left-4')}>
        {t.works.before}
      </span>
      <span className={cx(TAG, 'right-3 text-accent-yellow sm:right-4')}>
        {t.works.after}
      </span>

      <div className="cmp-line pointer-events-none absolute inset-0">
        <div className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-accent-yellow shadow-[0_0_12px_rgb(0_0_0/0.6)]">
          <span
            ref={thumb}
            role="slider"
            tabIndex={0}
            aria-label={t.works.compareLabel}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={50}
            onKeyDown={onKey}
            className="clip-cut-sm pointer-events-auto absolute top-1/2 left-1/2 flex h-11 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-0.5 bg-accent-yellow text-bg-main outline-none transition-[scale] duration-200 hover:scale-105 focus-visible:scale-110 sm:h-12 sm:w-16"
          >
            <CaretLeftIcon aria-hidden weight="bold" className="size-4" />
            <CaretRightIcon aria-hidden weight="bold" className="size-4" />
          </span>
        </div>
      </div>
    </div>
  );
}

/** Плиток у ряду сот: 2 / 3 / 5 залежно від ширини. */
function useCols() {
  const lg = useMediaQuery('(min-width: 64rem)');
  const sm = useMediaQuery('(min-width: 40rem)');
  return lg ? 5 : sm ? 3 : 2;
}

function Honeycomb({
  photos,
  onOpen,
}: {
  photos: string[];
  onOpen: (i: number) => void;
}) {
  const { t } = useI18n();
  const n = useCols();

  const rows: Array<{ odd: boolean; cells: Array<number | null> }> = [];

  for (let idx = 0, r = 0; idx < photos.length; r++) {
    const odd = r % 2 === 1;
    const cells: Array<number | null> = [];

    for (let k = 0; k < (odd ? n - 1 : n); k++)
      cells.push(idx < photos.length ? idx++ : null);

    rows.push({ odd, cells });
  }

  return (
    <div
      data-reveal="stagger"
      style={{ '--n': n } as CSSProperties}
      className="hex-comb"
    >
      {rows.map((row, r) => (
        <div key={r} className={cx('hex-row', row.odd && 'hex-row-odd')}>
          {row.cells.map((photo, k) =>
            photo === null ? (
              <span key={`e${k}`} aria-hidden className="hex-cell">
                <HexOutline className="absolute inset-[7%] text-border-subtle/45" />
              </span>
            ) : (
              <div
                key={photos[photo]}
                data-reveal-item
                style={revealDelay((r + k) * 60)}
                className="hex-cell"
              >
                <button
                  type="button"
                  onClick={() => onOpen(photo)}
                  aria-label={t.works.openPhoto(photo + 1)}
                  className="group clip-hex absolute inset-0 bg-border-subtle outline-none transition-colors duration-300 hover:bg-accent-yellow focus-visible:bg-accent-yellow"
                >
                  <span className="clip-hex absolute inset-[3px] overflow-hidden bg-bg-card">
                    <img
                      src={photos[photo]}
                      alt={t.works.photoAlt(photo + 1)}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </span>
                </button>
              </div>
            ),
          )}
        </div>
      ))}
    </div>
  );
}

const ARROW =
  'clip-cut-sm absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center border border-border-strong bg-bg-main/70 text-text-main transition-colors hover:border-accent-yellow hover:text-accent-yellow disabled:pointer-events-none disabled:opacity-30 md:grid';

/** Перегляд фото: кожне — в однаковій рамці (фото вписане цілком, поля
 *  заповнює його ж розмита копія), гортання свайпом, стрілками, клавішами
 *  або стрічкою мініатюр; смужка вгорі показує, де ти в галереї. */
function Lightbox({ start, onClose }: { start: number; onClose: () => void }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(start);
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const last = gallery.length - 1;

  const go = useCallback(
    (i: number) => {
      const s = strip.current;
      if (!s) return;
      s.scrollTo({
        left: Math.min(last, Math.max(0, i)) * s.clientWidth,
        behavior: 'smooth',
      });
    },
    [last],
  );

  useEffect(() => {
    const d = dialog.current;
    const s = strip.current;
    if (!d || !s) return;

    d.showModal();
    s.scrollLeft = start * s.clientWidth;
    document.documentElement.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const cur = Math.round(s.scrollLeft / s.clientWidth);
      go(cur + (e.key === 'ArrowRight' ? 1 : -1));
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [start, go]);

  /* Активна мініатюра завжди в полі зору */
  useEffect(() => {
    const thumb = thumbs.current?.children[index] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [index]);

  const onScroll = () => {
    const s = strip.current;
    if (s) setIndex(Math.round(s.scrollLeft / s.clientWidth));
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={t.works.lightbox}
      className="fixed inset-0 m-0 flex size-full max-h-none max-w-none flex-col bg-bg-main p-0 text-text-main backdrop:bg-transparent"
    >
      <div className="relative flex h-16 shrink-0 items-center justify-between pr-3 pl-5">
        <p className="font-mono text-sm font-bold tracking-widest tabular-nums">
          <span className="text-accent-yellow">{pad2(index + 1)}</span>
          <span className="text-text-dim"> / {pad2(gallery.length)}</span>
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="clip-cut-sm grid size-12 place-items-center bg-accent-yellow text-bg-main transition-transform active:scale-90"
        >
          <XIcon aria-hidden weight="bold" className="size-5" />
        </button>
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-px bg-border-subtle"
        >
          <span
            style={{ width: `${((index + 1) / gallery.length) * 100}%` }}
            className="block h-full bg-accent-yellow transition-[width] duration-300 ease-out"
          />
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={strip}
          onScroll={onScroll}
          className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {gallery.map((src, i) => (
            <div
              key={src}
              onClick={(e) => e.target === e.currentTarget && onClose()}
              className="grid size-full shrink-0 snap-center snap-always place-items-center px-3 py-4 [container-type:size] sm:px-20"
            >
              <div className="clip-cut-sm relative aspect-[4/5] w-[min(100cqw,80cqh)] overflow-hidden bg-bg-elevated sm:aspect-[4/3] sm:w-[min(100cqw,133cqh)]">
                {Math.abs(i - index) <= 1 && (
                  <img
                    aria-hidden
                    src={src}
                    alt=""
                    decoding="async"
                    className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-2xl"
                  />
                )}
                <img
                  src={src}
                  alt={t.works.photoAlt(i + 1)}
                  decoding="async"
                  loading={Math.abs(i - start) <= 1 ? 'eager' : 'lazy'}
                  draggable={false}
                  className="absolute inset-0 size-full object-contain"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label={t.works.prev}
          className={cx(ARROW, 'left-4')}
        >
          <CaretLeftIcon aria-hidden weight="bold" className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === last}
          aria-label={t.works.next}
          className={cx(ARROW, 'right-4')}
        >
          <CaretRightIcon aria-hidden weight="bold" className="size-5" />
        </button>
      </div>

      <div
        ref={thumbs}
        role="group"
        aria-label={t.works.thumbs}
        className="flex shrink-0 gap-2 overflow-x-auto px-5 py-4 [scrollbar-width:none] sm:justify-center [&::-webkit-scrollbar]:hidden"
      >
        {gallery.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => go(i)}
            aria-label={t.works.openPhoto(i + 1)}
            aria-current={i === index || undefined}
            className={cx(
              'relative size-14 shrink-0 overflow-hidden border-2 transition-[opacity,border-color] duration-200 sm:size-16',
              i === index
                ? 'border-accent-yellow opacity-100'
                : 'border-transparent opacity-45 hover:opacity-80',
            )}
          >
            <img
              src={src}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="size-full object-cover"
            />
          </button>
        ))}
      </div>
    </dialog>
  );
}

function Works() {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const [title, accent] = t.works.heading;

  if (!compare && gallery.length === 0) return null;

  return (
    <section
      id="works"
      className="relative overflow-hidden bg-bg-main py-20 sm:py-24 lg:py-32"
    >
      {/* Соти приглушені, як у «Відгуках»: секція висока, тож відблиск
          тла розтягується в світлі плями */}
      <div
        aria-hidden
        className="bg-honeycomb pointer-events-none absolute inset-0 opacity-55"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(var(--color-bg-main),transparent_7rem,transparent_calc(100%-7rem),var(--color-bg-main))]"
      />

      <div className="container-site relative">
        <SectionHeading title={title} accent={accent} intro={t.works.intro} />

        {compare && (
          <div
            data-reveal
            style={revealDelay(150)}
            className="mt-10 lg:mx-auto lg:mt-14 lg:max-w-3xl"
          >
            <Compare before={compare.before} after={compare.after} />
          </div>
        )}

        {gallery.length > 0 && (
          <div className={cx(compare ? 'mt-14 lg:mt-20' : 'mt-10 lg:mt-14')}>
            <Honeycomb photos={gallery} onOpen={setOpen} />
          </div>
        )}

        {/* Заклик в Instagram: по центру, контурна кнопка — помітна, але
            не сперечається з жовтою кнопкою запису */}
        <div
          data-reveal
          className="mt-12 flex flex-col items-center text-center sm:mt-16"
        >
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group clip-cut-sm inline-flex bg-accent-yellow/50 p-px transition-colors duration-300 hover:bg-accent-yellow"
          >
            {/* Рамка — це жовтий шар на 1px з-під темної кнопки: так обвід
                іде й по зрізаних кутах */}
            <span className="clip-cut-sm inline-flex items-center gap-3 bg-bg-main px-6 py-3.5 font-display text-base font-bold tracking-[0.08em] text-text-main uppercase transition-colors duration-300 group-hover:bg-bg-elevated group-hover:text-accent-yellow sm:px-8">
              <InstagramLogoIcon
                aria-hidden
                weight="bold"
                className="size-5 text-accent-yellow"
              />
              {t.works.moreLabel}
              <ArrowUpRightIcon
                aria-hidden
                weight="bold"
                className="size-4 text-accent-yellow transition-[translate] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </span>
          </a>
          <p className="mt-3 font-mono text-xs text-text-dim">
            @{INSTAGRAM_URL.split('/').pop()}
          </p>
        </div>
      </div>

      {open !== null && <Lightbox start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

export default Works;
