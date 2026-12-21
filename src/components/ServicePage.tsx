import { useEffect, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CheckIcon,
  PhoneCallIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import {
  formatPrice,
  serviceById,
  servicePhoto,
  services,
  type Service,
  type ServiceId,
} from '../config/services';
import { messengers, phone } from '../config/site';
import { pathFor, servicePath } from '../lib/routes';
import { useRoute } from '../lib/route-context';
import { revealDelay, useReveal } from '../lib/reveal';
import { cx, pad2 } from '../lib/utils';
import Header from './Header';
import Contact from './Contact';
import MessengerIcon from './ui/MessengerIcon';

/* Сторінка однієї послуги (/<slug>/). Спершу — телефон (390px).

   Перший екран: фото послуги цілим, 16:9 (без розтягування), під ним
   назва, вступ, ціна й кнопки запису. На десктопі текст ліворуч, фото
   праворуч, ціна — в картці, що їде праворуч разом з текстом.

   Далі одним потоком: коли варто → про послугу → (плівка: варіанти) →
   як проходить → (кераміка/графен: порівняння) → питання → інші послуги
   (гортаються пальцем) → контакти.

   Кожен блок — про своє, без повторів: що вже сказано в етапах чи
   порівнянні, не дублюємо в питаннях.

   Тексти — t.servicePages[id], фото — assets/services/<id>.avif. */

const H2 =
  'font-display text-[2rem] leading-[0.95] text-text-main uppercase sm:text-4xl';

const LABEL =
  'font-mono text-[0.65rem] font-bold tracking-widest text-text-dim uppercase';

function PriceValue({ service, size }: { service: Service; size: string }) {
  const { t } = useI18n();
  const price = formatPrice(service);
  return price ? (
    <p className="flex items-baseline gap-1.5">
      <span className="text-sm text-text-muted">{t.services.from}</span>
      <span
        className={cx(
          'font-display leading-none font-black text-accent-yellow tabular-nums',
          size,
        )}
      >
        {price}
      </span>
    </p>
  ) : (
    <p className="font-display text-3xl leading-none font-black text-accent-yellow uppercase">
      {t.services.individual}
    </p>
  );
}

/** Запис на телефоні: дзвінок + Telegram і WhatsApp квадратами.
 *  Instagram сюди не ставимо — туди не пишуть, щоб записатись. */
function QuickBook({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cx('flex gap-2', className)}>
      <a
        href={phone.href}
        aria-label={t.header.call(phone.display)}
        className="btn-primary h-12 grow px-4 py-0 text-base"
      >
        <PhoneCallIcon aria-hidden weight="fill" className="size-[1.1rem]" />
        {t.common.call}
      </a>
      {messengers
        .filter((m) => m.id !== 'instagram')
        .map(({ id, href }) => (
          <a
            key={id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.messengers[id]}
            className="grid size-12 shrink-0 place-items-center border border-border-strong text-accent-yellow transition-colors hover:border-accent-yellow"
          >
            <MessengerIcon id={id} weight="regular" className="size-5" />
          </a>
        ))}
    </div>
  );
}

/** Кнопки в картці ціни (десктоп): номер + три месенджери з підписом. */
function BookButtons() {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <a
        href={phone.href}
        aria-label={t.header.call(phone.display)}
        className="btn-primary h-12 w-full px-4 py-0 text-base tabular-nums"
      >
        <PhoneCallIcon aria-hidden weight="fill" className="size-[1.1rem]" />
        {phone.display}
      </a>
      <div className="grid grid-cols-3 gap-2">
        {messengers.map(({ id, name, href }) => (
          <a
            key={id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.messengers[id]}
            className="flex h-14 flex-col items-center justify-center gap-1 border border-border-strong font-ui text-[0.62rem] text-text-main transition-colors duration-200 hover:border-accent-yellow hover:text-accent-yellow"
          >
            <MessengerIcon
              id={id}
              weight="regular"
              className="size-5 text-accent-yellow"
            />
            {name}
          </a>
        ))}
      </div>
    </div>
  );
}

/** Картка ціни (лише десктоп — праворуч, їде разом з текстом).
 *  Рамка — шар на 1px з-під картки, тож обвід іде й по зрізаних кутах. */
function PriceCard({ service }: { service: Service }) {
  const { t } = useI18n();
  const sp = t.servicePage;

  return (
    <div className="clip-cut bg-linear-to-b from-accent-yellow/70 via-border-strong to-border-subtle p-px">
      <div className="clip-cut bg-bg-card px-7 pt-7 pb-7">
        <p className={LABEL}>{sp.price}</p>
        <div className="mt-3">
          <PriceValue service={service} size="text-6xl" />
        </div>
        <p className="mt-4 text-[0.95rem] leading-relaxed text-text-main">
          {sp.priceNote}
        </p>
        <div className="mt-6 border-t border-border-subtle pt-6">
          <BookButtons />
        </div>
      </div>
    </div>
  );
}

function Breadcrumbs({ title }: { title: string }) {
  const { lang, t } = useI18n();
  const sp = t.servicePage;
  const crumbs = [
    { href: pathFor(lang), label: sp.home },
    { href: `${pathFor(lang)}#services`, label: sp.services },
  ];

  return (
    <nav aria-label={sp.breadcrumb}>
      <ol className="flex flex-wrap items-center gap-x-1.5 font-mono text-[0.65rem] font-bold tracking-widest text-text-dim uppercase">
        {crumbs.map((c) => (
          <li key={c.href} className="inline-flex items-center gap-1.5">
            <a
              href={c.href}
              className="inline-flex min-h-10 items-center transition-colors hover:text-accent-yellow"
            >
              {c.label}
            </a>
            <CaretRightIcon aria-hidden weight="bold" className="size-3" />
          </li>
        ))}
        <li aria-current="page" className="text-text-muted">
          {title}
        </li>
      </ol>
    </nav>
  );
}

/** Перший екран. Телефон: фото на всю ширину під шапкою, далі текст,
 *  ціна й кнопки. Десктоп: текст ліворуч, фото праворуч у рамці зі
 *  зрізаним кутом. */
function Hero({ service }: { service: Service }) {
  const { t } = useI18n();
  const page = t.servicePages[service.id];
  const { title } = t.services.items[service.id];
  const photo = servicePhoto(service.id);
  const sp = t.servicePage;

  return (
    <section className="pt-21 lg:pt-36">
      <div className="lg:container-site lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-14">
        {photo && (
          <div className="load-in relative aspect-video overflow-hidden bg-bg-elevated lg:order-last lg:clip-cut">
            <img
              src={photo}
              alt={page.h1}
              width={1200}
              height={672}
              fetchPriority="high"
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        )}

        <div className="container-site mt-5 lg:mt-0 lg:px-0">
          <div style={{ animationDelay: '0.08s' }} className="load-in">
            <Breadcrumbs title={title} />
            <h1 className="mt-1 font-display text-[2.6rem] leading-[0.9] text-text-main uppercase sm:text-6xl lg:text-[4.25rem]">
              {page.h1}
            </h1>
            <p className="mt-4 max-w-xl text-[1.05rem] leading-relaxed text-text-muted sm:text-lg">
              {page.lead}
            </p>
          </div>

          {/* Ціна й запис одразу — лише телефон (на десктопі картка праворуч) */}
          <div
            style={{ animationDelay: '0.16s' }}
            className="load-in mt-6 border-t border-border-subtle pt-5 lg:hidden"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className={LABEL}>{sp.price}</p>
                <div className="mt-2">
                  <PriceValue service={service} size="text-[2.75rem]" />
                </div>
              </div>
              <p className="max-w-[9.5rem] pb-1 text-right text-xs leading-snug text-text-muted">
                {sp.free}
              </p>
            </div>
            <QuickBook className="mt-4" />
          </div>
        </div>
      </div>
    </section>
  );
}

function WhenList({ items }: { items: string[] }) {
  const { t } = useI18n();
  return (
    <section data-reveal>
      <h2 className={H2}>{t.servicePage.whenTitle}</h2>
      <ul className="mt-6 grid gap-px border border-border-subtle bg-border-subtle sm:grid-cols-2">
        {items.map((item) => (
          <li key={item} className="flex gap-3 bg-bg-main px-4 py-4">
            <CheckIcon
              aria-hidden
              weight="bold"
              className="mt-0.5 size-5 shrink-0 text-accent-yellow"
            />
            <span className="text-[0.95rem] leading-snug text-text-main">
              {item}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function About({ paragraphs }: { paragraphs: string[] }) {
  const { t } = useI18n();
  return (
    <section data-reveal>
      <h2 className={H2}>{t.servicePage.aboutTitle}</h2>
      <div className="mt-5 max-w-2xl space-y-4">
        {paragraphs.map((p) => (
          <p key={p} className="text-base leading-relaxed text-text-muted">
            {p}
          </p>
        ))}
      </div>
    </section>
  );
}

/** Варіанти (плівка): картки з жовтою міткою зліва. */
function Options({ items }: { items: Array<{ title: string; text: string }> }) {
  const { t } = useI18n();
  return (
    <section data-reveal>
      <h2 className={H2}>{t.servicePage.optionsTitle}</h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {items.map((o) => (
          <li
            key={o.title}
            className="relative border border-border-subtle bg-bg-elevated py-4 pr-4 pl-5"
          >
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-0.75 bg-accent-yellow"
            />
            <h3 className="font-display text-2xl leading-none text-text-main uppercase">
              {o.title}
            </h3>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-text-muted">
              {o.text}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Етапи: номер у рамці, між номерами — тонка вертикальна лінія. */
function Steps({ steps }: { steps: Array<{ title: string; text: string }> }) {
  const { t } = useI18n();
  return (
    <section>
      <h2 data-reveal className={H2}>
        {t.servicePage.stepsTitle}
      </h2>
      <ol data-reveal="stagger" className="mt-7">
        {steps.map((step, i) => (
          <li
            key={step.title}
            data-reveal-item
            style={revealDelay(i * 90)}
            className="relative grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 pb-7 last:pb-0"
          >
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className="absolute top-12 bottom-1 left-[1.375rem] w-px bg-border-strong"
              />
            )}
            <span className="grid size-11 place-items-center border border-accent-yellow/50 font-mono text-sm font-bold text-accent-yellow">
              {pad2(i + 1)}
            </span>
            <div className="pt-2">
              <h3 className="font-display text-2xl leading-none text-text-main uppercase">
                {step.title}
              </h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-text-muted">
                {step.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Кераміка vs графен — проста таблиця: назви вгорі, далі рядками
 *  (підпис на всю ширину, під ним два значення — так рядки обох колонок
 *  завжди на одній висоті). Поточне покриття підсвічене, інше —
 *  посилання на свою сторінку. */
function CoatingCompare({ current }: { current: 'ceramic' | 'graphene' }) {
  const { lang, t } = useI18n();
  const c = t.servicePage.compare;
  const cols = ['ceramic', 'graphene'] as const;
  const rows = [
    ...c.rows,
    {
      label: c.price,
      ...Object.fromEntries(
        cols.map((id) => {
          const price = formatPrice(serviceById(id));
          return [
            id,
            price ? `${t.services.from} ${price}` : t.services.individual,
          ];
        }),
      ),
    } as (typeof c.rows)[number],
  ];

  return (
    <section data-reveal>
      <h2 className={H2}>{c.title}</h2>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-text-muted">
        {c.intro}
      </p>

      <div className="mt-6 border border-border-subtle">
        <div className="grid grid-cols-2">
          {cols.map((id, i) => (
            <div
              key={id}
              className={cx(
                'border-t-2 px-4 pt-4 pb-3 sm:px-6',
                id === current
                  ? 'border-t-accent-yellow bg-bg-card'
                  : 'border-t-transparent',
                i > 0 && 'border-l border-l-border-subtle',
              )}
            >
              <h3 className="font-display text-[1.35rem] leading-none text-text-main uppercase sm:text-2xl">
                {t.services.items[id].title}
              </h3>
              {id !== current && (
                <a
                  href={servicePath(lang, id)}
                  className="inline-flex min-h-9 items-center gap-1 font-ui text-xs text-accent-yellow"
                >
                  {t.services.details}
                  <ArrowRightIcon aria-hidden weight="bold" className="size-3" />
                </a>
              )}
            </div>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.label} className="border-t border-border-subtle">
            <p className={cx(LABEL, 'px-4 pt-3 sm:px-6')}>{row.label}</p>
            <div className="grid grid-cols-2">
              {cols.map((id) => (
                <p
                  key={id}
                  className={cx(
                    'px-4 pt-1 pb-3 text-sm leading-snug sm:px-6 sm:text-base',
                    id === current ? 'text-text-main' : 'text-text-muted',
                  )}
                >
                  {row[id]}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-text-muted">{c.hint}</p>
    </section>
  );
}

function Faq({ items }: { items: Array<{ q: string; a: string }> }) {
  const { t } = useI18n();
  return (
    <section data-reveal>
      <h2 className={H2}>{t.servicePage.faqTitle}</h2>
      <div className="mt-6 divide-y divide-border-subtle border-y border-border-subtle">
        {items.map(({ q, a }) => (
          <details key={q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold text-text-main transition-colors hover:text-accent-yellow [&::-webkit-details-marker]:hidden">
              {q}
              <PlusIcon
                aria-hidden
                weight="bold"
                className="size-5 shrink-0 text-accent-yellow transition-transform duration-300 group-open:rotate-45"
              />
            </summary>
            <p className="pb-5 text-sm leading-relaxed text-text-muted sm:text-base">
              {a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Інші послуги — стрічка карток, що гортається пальцем (на десктопі —
 *  ще й стрілками). Картка: фото, назва, ціна. Починаємо з наступної
 *  за прайсом, щоб на кожній сторінці перша картка була інша. */
function OtherServices({ current }: { current: ServiceId }) {
  const { lang, t } = useI18n();
  const sp = t.servicePage;
  const listRef = useRef<HTMLUListElement>(null);

  const at = services.findIndex((s) => s.id === current);
  const others = [...services.slice(at + 1), ...services.slice(0, at)];
  const [active, setActive] = useState(0);

  /* Яка картка зараз перша — для смужки-індикатора під стрічкою */
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // scroll і так приходить не частіше разу на кадр; React не
    // перемальовує, якщо номер не змінився
    const onScroll = () => {
      const card = list.firstElementChild as HTMLElement | null;
      if (!card) return;
      const end = list.scrollLeft >= list.scrollWidth - list.clientWidth - 4;
      setActive(
        end
          ? list.children.length - 1
          : Math.round(list.scrollLeft / (card.offsetWidth + 16)),
      );
    };
    list.addEventListener('scroll', onScroll, { passive: true });
    return () => list.removeEventListener('scroll', onScroll);
  }, []);

  const go = (dir: 1 | -1) => {
    const list = listRef.current;
    const card = list?.firstElementChild as HTMLElement | null | undefined;
    if (!list || !card) return;
    list.scrollBy({ left: dir * (card.offsetWidth + 16), behavior: 'smooth' });
  };

  return (
    <section aria-labelledby="other-title" className="mt-20 sm:mt-28">
      <div className="container-site flex items-end justify-between gap-4">
        <h2 id="other-title" className={H2}>
          {sp.otherTitle}
        </h2>
        <div className="hidden gap-2 sm:flex">
          {(
            [
              [-1, sp.prev, CaretLeftIcon],
              [1, sp.next, CaretRightIcon],
            ] as const
          ).map(([dir, label, Icon]) => (
            <button
              key={dir}
              type="button"
              onClick={() => go(dir)}
              aria-label={label}
              className="grid size-11 place-items-center border border-border-strong text-text-main transition-colors hover:border-accent-yellow hover:text-accent-yellow"
            >
              <Icon aria-hidden weight="bold" className="size-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[84rem]">
        <ul
          ref={listRef}
          className="no-scrollbar mt-6 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overscroll-x-contain px-5 sm:scroll-px-8 sm:px-8 lg:scroll-px-12 lg:px-12"
        >
          {others.map((s) => {
            const photo = servicePhoto(s.id);
            const price = formatPrice(s);
            return (
              <li
                key={s.id}
                className="w-[74%] max-w-[20rem] shrink-0 snap-start snap-always sm:w-[40%] lg:w-74"
              >
                <a href={servicePath(lang, s.id)} className="group block">
                  <div className="clip-cut-sm relative aspect-video overflow-hidden bg-bg-elevated">
                    {photo && (
                      <img
                        src={photo}
                        alt=""
                        width={1200}
                        height={672}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-xl leading-none text-text-main uppercase transition-colors group-hover:text-accent-yellow">
                    {t.services.items[s.id].title}
                  </h3>
                  <p className="mt-1.5 text-sm text-text-muted">
                    {price ? (
                      <>
                        {t.services.from}{' '}
                        <span className="font-semibold text-accent-yellow">
                          {price}
                        </span>
                      </>
                    ) : (
                      t.services.individual
                    )}
                  </p>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Індикатор: де ми в стрічці */}
      <div aria-hidden className="container-site mt-5 flex gap-1.5">
        {others.map((s, i) => (
          <span
            key={s.id}
            className={cx(
              'h-1 transition-[width,background-color] duration-300',
              i === active ? 'w-6 bg-accent-yellow' : 'w-2 bg-border-strong',
            )}
          />
        ))}
      </div>
    </section>
  );
}

function ServicePage() {
  useReveal();
  const route = useRoute();
  const { t } = useI18n();
  if (route.page !== 'service') return null;

  const service = serviceById(route.service);
  const page = t.servicePages[service.id];
  const coating =
    service.id === 'ceramic' || service.id === 'graphene' ? service.id : null;

  return (
    <div className="relative min-h-screen bg-bg-main font-sans text-text-main">
      <Header />
      <main>
        <Hero service={service} />

        <div className="container-site mt-14 grid gap-16 sm:mt-20 sm:gap-20 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-x-16 xl:gap-x-24">
          <div className="space-y-16 sm:space-y-20 lg:col-start-1">
            <WhenList items={page.when} />
            <About paragraphs={page.about} />
            {page.options && <Options items={page.options} />}
            <Steps steps={page.steps} />
            {coating && <CoatingCompare current={coating} />}
            <Faq items={page.faq} />
          </div>

          <aside className="hidden lg:sticky lg:top-32 lg:col-start-2 lg:row-start-1 lg:block lg:self-start">
            <PriceCard service={service} />
          </aside>
        </div>

        <OtherServices current={service.id} />

        <div className="mt-20 sm:mt-28">
          <Contact showServices={false} />
        </div>
      </main>
    </div>
  );
}

export default ServicePage;
