import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type RefObject,
} from 'react';
import { useI18n } from '../i18n';
import {
  certificate,
  CERTIFICATE_SIZE,
  partners,
  type Partner,
  type StickerShape,
  type StickerTone,
} from '../config/partners';
import { revealDelay } from '../lib/reveal';
import { cx } from '../lib/utils';

/* Партнери та сертифікація.
   Фото сертифікатів — чисте, нічим не закрите. Лого партнерів — наліпки,
   що ширяють на тлі розділу: їх можна схопити й кинути — летять з
   інерцією, відбиваються від країв розділу й від фото (фото для них —
   стіна, тож сертифікати завжди читаються).
   Телефон: заголовок → «купка» наліпок → фото. Комп'ютер: зліва текст
   і наліпки, справа фото. Кидати можна по всьому розділу.
   Форма, колір, місце й нахил наліпок — src/config/partners.ts. */

const SHAPE: Record<
  StickerShape,
  { size: string; clip: string; logo: string; style?: CSSProperties }
> = {
  hex: {
    size: 'w-[5.25rem] aspect-[100/115.47] sm:w-28',
    clip: 'clip-hex',
    logo: 'w-[84%]',
  },
  pill: {
    size: 'h-11 w-[7.5rem] sm:h-14 sm:w-40',
    clip: 'rounded-full',
    logo: 'w-[68%]',
  },
  tag: {
    size: 'h-12 w-[7.5rem] sm:h-16 sm:w-40',
    clip: 'clip-cut-sm',
    logo: 'w-[72%]',
  },
  ribbon: {
    size: 'h-10 w-40 sm:h-12 sm:w-52',
    clip: '',
    logo: 'w-[74%]',
    // стрічка з вирізами-«хвостами» на кінцях
    style: {
      clipPath: 'polygon(0 0, 100% 0, 95% 50%, 100% 100%, 0 100%, 5% 50%)',
    },
  },
};

/** Поверхня наліпки й колір лого (лого білі — на світлому їх чорнимо). */
const TONE: Record<StickerTone, { face: string; logo: string }> = {
  yellow: { face: 'bg-accent-yellow', logo: 'brightness-0' },
  dark: { face: 'bg-bg-card', logo: '' },
  light: { face: 'bg-[#f2f2ef]', logo: 'brightness-0' },
};

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Геометрія на момент, коли наліпку взяли — у координатах розділу
    (вони не змінюються, якщо сторінку прокрутили під час польоту). */
interface Geo {
  cx: number; // центр наліпки
  cy: number;
  ox: number; // її зсув у той момент
  oy: number;
  minX: number; // межі для центру — наліпка цілком у розділі
  maxX: number;
  minY: number;
  maxY: number;
  photo: { l: number; r: number; t: number; b: number } | null;
}

/** Куди насправді стане наліпка для бажаного зсуву: не за межі розділу
    й не на фото. hitX/hitY — об що вдарилась (для відскоку). */
function place(g: Geo, ox: number, oy: number) {
  let cx = g.cx + ox - g.ox;
  let cy = g.cy + oy - g.oy;
  let hitX = false;
  let hitY = false;

  const p = g.photo;
  if (p && cx > p.l && cx < p.r && cy > p.t && cy < p.b) {
    // виштовхуємо через найближчу грань фото
    const d = [cx - p.l, p.r - cx, cy - p.t, p.b - cy];
    const k = d.indexOf(Math.min(...d));
    if (k === 0) cx = p.l;
    else if (k === 1) cx = p.r;
    else if (k === 2) cy = p.t;
    else cy = p.b;
    if (k < 2) hitX = true;
    else hitY = true;
  }

  const bx = clamp(cx, g.minX, g.maxX);
  const by = clamp(cy, g.minY, g.maxY);
  if (bx !== cx) hitX = true;
  if (by !== cy) hitY = true;

  return { ox: g.ox + bx - g.cx, oy: g.oy + by - g.cy, hitX, hitY };
}

function Sticker({
  partner,
  index,
  z,
  sectionRef,
  photoRef,
  onLift,
}: {
  partner: Partner;
  index: number;
  z: number;
  sectionRef: RefObject<HTMLElement | null>;
  photoRef: RefObject<HTMLElement | null>;
  onLift: () => void;
}) {
  const { shape, tone, x, y, rotate } = partner.sticker;
  const s = SHAPE[shape];
  const t = TONE[tone];
  const ref = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const offset = useRef({ x: 0, y: 0 });
  const geo = useRef<Geo | null>(null);
  const drag = useRef<{ px: number; py: number } | null>(null);
  const samples = useRef<{ x: number; y: number; t: number }[]>([]);
  const raf = useRef(0);
  const [lifted, setLifted] = useState(false);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** Ставить наліпку; на швидкості трохи нахиляє її за рухом. */
  const set = (ox: number, oy: number, vx = 0) => {
    offset.current = { x: ox, y: oy };
    if (ref.current) ref.current.style.translate = `${ox}px ${oy}px`;
    if (tiltRef.current)
      tiltRef.current.style.rotate = `${rotate + clamp(vx * 14, -22, 22)}deg`;
  };

  const measure = (): Geo | null => {
    const el = ref.current;
    const sec = sectionRef.current;
    if (!el || !sec) return null;
    const S = sec.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const hw = r.width / 2;
    const hh = r.height / 2;
    const P = photoRef.current?.getBoundingClientRect();
    return {
      cx: r.left + hw - S.left,
      cy: r.top + hh - S.top,
      ox: offset.current.x,
      oy: offset.current.y,
      minX: hw,
      maxX: S.width - hw,
      minY: hh,
      maxY: S.height - hh,
      photo: P
        ? {
            l: P.left - S.left - hw * 0.8,
            r: P.right - S.left + hw * 0.8,
            t: P.top - S.top - hh * 0.8,
            b: P.bottom - S.top + hh * 0.8,
          }
        : null,
    };
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const g = measure();
    if (!g) return;
    cancelAnimationFrame(raf.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    geo.current = g;
    drag.current = { px: e.clientX, py: e.clientY };
    samples.current = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
    setLifted(true);
    onLift();
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const g = geo.current;
    if (!d || !g) return;
    const list = samples.current;
    list.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (list.length > 6) list.shift();
    const first = list[0];
    const vx = (e.clientX - first.x) / Math.max(16, e.timeStamp - first.t);
    const r = place(g, g.ox + e.clientX - d.px, g.oy + e.clientY - d.py);
    set(r.ox, r.oy, vx);
  };

  /** Кидок: швидкість останніх ~80 мс руху, далі — тертя й відскоки. */
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const g = geo.current;
    drag.current = null;
    setLifted(false);
    if (!g) return;

    const recent = samples.current.filter((p) => e.timeStamp - p.t < 80);
    const from = recent[0];
    const dt = from ? e.timeStamp - from.t : 0;
    let vx = from && dt > 0 ? (e.clientX - from.x) / dt : 0;
    let vy = from && dt > 0 ? (e.clientY - from.y) / dt : 0;
    const speed = Math.hypot(vx, vy);
    if (speed > 3) {
      vx = (vx / speed) * 3;
      vy = (vy / speed) * 3;
    }
    if (
      speed < 0.15 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      set(offset.current.x, offset.current.y);
      return;
    }

    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(32, now - last);
      last = now;
      const r = place(
        g,
        offset.current.x + vx * dt,
        offset.current.y + vy * dt,
      );
      if (r.hitX) vx *= -0.55;
      if (r.hitY) vy *= -0.55;
      const friction = Math.pow(0.93, dt / 16);
      vx *= friction;
      vy *= friction;
      set(r.ox, r.oy, vx);
      if (Math.hypot(vx, vy) > 0.03) raf.current = requestAnimationFrame(step);
      else set(r.ox, r.oy);
    };
    raf.current = requestAnimationFrame(step);
  };

  return (
    <div
      ref={ref}
      role="img"
      aria-label={partner.name}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ left: `${x}%`, top: `${y}%`, zIndex: lifted ? 50 : z }}
      className="absolute cursor-grab touch-none select-none [transform:translate(-50%,-50%)] active:cursor-grabbing"
    >
      <div
        ref={tiltRef}
        style={{ rotate: `${rotate}deg` }}
        className="transition-[rotate] duration-150 ease-out"
      >
        <div
          style={
            {
              '--fd': `${5.5 + index * 0.9}s`,
              '--fdl': `${-index * 1.7}s`,
            } as CSSProperties
          }
          className={cx(
            'sticker-float transition-[scale,filter] duration-200 ease-out',
            lifted
              ? 'scale-110 drop-shadow-[0_18px_20px_rgb(0_0_0/0.6)]'
              : 'drop-shadow-[0_6px_8px_rgb(0_0_0/0.5)]',
          )}
        >
          {/* білий край — як у вирізаної наліпки */}
          <div
            className={cx('relative bg-white', s.size, s.clip)}
            style={s.style}
          >
            <div
              className={cx(
                'absolute inset-[3px] grid place-items-center sm:inset-1',
                s.clip,
                t.face,
              )}
              style={s.style}
            >
              <img
                src={partner.logo}
                alt=""
                draggable={false}
                loading="lazy"
                decoding="async"
                className={cx(
                  'h-auto max-h-[60%] object-contain',
                  s.logo,
                  t.logo,
                )}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Поза екраном ширяння наліпок на паузі. */
function usePauseOffscreen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) delete el.dataset.paused;
      else el.dataset.paused = '';
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

function Partners() {
  const { t } = useI18n();
  const p = t.partners;
  const [title, accent] = p.heading;
  const sectionRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLElement>(null);
  // порядок накладання: остання взята наліпка — зверху
  const [stack, setStack] = useState(() => partners.map((_, i) => i));
  usePauseOffscreen(sectionRef);

  if (!certificate && partners.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      id="partners"
      className="relative overflow-hidden bg-bg-main py-16 sm:py-20 lg:py-28"
    >
      <div className="container-site grid gap-6 sm:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:items-center lg:gap-16 xl:gap-24">
        <div className="min-w-0">
          <h2
            data-reveal
            className="font-display text-3xl text-text-main uppercase sm:text-4xl lg:text-5xl"
          >
            {title} <span className="text-accent-yellow">{accent}</span>
          </h2>
          <p
            data-reveal
            style={revealDelay(80)}
            className="mt-4 max-w-lg text-sm text-text-muted sm:text-base"
          >
            {p.intro}
          </p>

          {partners.length > 0 && (
            <>
              {/* «купка» наліпок: звідси їх беруть і кидають */}
              <div
                data-reveal
                style={revealDelay(140)}
                className="relative mt-6 h-48 sm:mt-8 sm:h-56 lg:mt-10 lg:h-64"
              >
                {partners.map((partner, i) => (
                  <Sticker
                    key={partner.name}
                    partner={partner}
                    index={i}
                    z={stack.indexOf(i) + 1}
                    sectionRef={sectionRef}
                    photoRef={photoRef}
                    onLift={() =>
                      setStack((s) => [...s.filter((j) => j !== i), i])
                    }
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {certificate && (
          <figure
            ref={photoRef}
            data-reveal
            style={revealDelay(200)}
            className="relative z-10 min-w-0"
          >
            <div className="clip-cut bg-border-strong p-px">
              <img
                src={certificate}
                alt={p.certAlt}
                width={CERTIFICATE_SIZE.width}
                height={CERTIFICATE_SIZE.height}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="clip-cut block h-auto w-full"
              />
            </div>
          </figure>
        )}
      </div>
    </section>
  );
}

export default Partners;
