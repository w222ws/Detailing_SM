import { useEffect, useRef, useState } from 'react';
import { CaretRightIcon, PhoneCallIcon, PlusIcon } from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import {
  formatPrice,
  serviceById,
  servicePhoto,
  services,
  type Service,
} from '../config/services';
import { messengers, phone } from '../config/site';
import { pathFor, servicePath } from '../lib/routes';
import { useRoute } from '../lib/route-context';
import { useReveal } from '../lib/reveal';
import { cx } from '../lib/utils';
import Header from './Header';
import Contact from './Contact';
import MessengerIcon from './ui/MessengerIcon';

/* Сторінка однієї послуги (/<slug>/). Логіка читання, а не прайсу:
   фото → назва → розповідь, що це й навіщо, потім ціна разом з кнопками
   запису, питання й дрібні посилання на інші послуги.
   На десктопі картка ціни їде праворуч поруч з текстом, на телефоні після
   першого екрана знизу з'являється панель запису.
   Тексти — t.servicePages[id], фото — assets/services/<id>.avif. */

const H2 =
  'font-display text-[2rem] leading-[0.95] text-text-main uppercase sm:text-4xl';

/** Кнопки звернення в картці ціни: номер + три месенджери з підписом. */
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

/** Ціна без страху: сума «від», спокійне пояснення, що точну ціну
 *  називаємо після безкоштовного огляду, і одразу — як зв'язатися. Рамка — шар на 1px з-під картки
 *  (жовтий угорі, гасне донизу), тож обвід іде й по зрізаних кутах. */
function PriceCard({ service }: { service: Service }) {
  const { t } = useI18n();
  const sp = t.servicePage;
  const price = formatPrice(service);

  return (
    <div className="clip-cut bg-linear-to-b from-accent-yellow/70 via-border-strong to-border-subtle p-px">
      <div className="clip-cut bg-bg-card px-5 pt-6 pb-5 sm:px-7 sm:pt-7 sm:pb-7">
        <p className="font-mono text-[0.68rem] font-bold tracking-widest text-text-dim uppercase">
          {sp.price}
        </p>
        {price ? (
          <p className="mt-3 flex items-baseline gap-2">
            <span className="text-base text-text-muted">{t.services.from}</span>
            <span className="font-display text-6xl leading-none font-black text-accent-yellow tabular-nums">
              {price}
            </span>
          </p>
        ) : (
          <p className="mt-3 font-display text-4xl leading-none font-black text-accent-yellow uppercase">
            {t.services.individual}
          </p>
        )}
        <p className="mt-4 text-[0.95rem] leading-relaxed text-text-main">
          {sp.priceNote}
        </p>
        <p className="mt-5 border-t border-border-subtle pt-5 text-sm text-text-muted">
          {sp.photoHint}
        </p>
        <div className="mt-3">
          <BookButtons />
        </div>
      </div>
    </div>
  );
}

/** Панель запису внизу екрана (телефон): з'являється, коли перший екран
 *  прокручено, і ховається, поки видно картку ціни або контакти —
 *  щоб кнопки не дублювались. */
function BookBar({ show }: { show: boolean }) {
  const { t } = useI18n();
  return (
    <div
      inert={!show}
      className={cx(
        'fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-border-subtle bg-bg-main/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm transition-transform duration-300 ease-out lg:hidden',
        show ? 'translate-y-0' : 'translate-y-full',
      )}
    >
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
            className="grid size-12 shrink-0 place-items-center border border-border-strong text-accent-yellow"
          >
            <MessengerIcon id={id} weight="regular" className="size-5" />
          </a>
        ))}
    </div>
  );
}

function useBookBar() {
  const heroRef = useRef<HTMLDivElement>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    const price = priceRef.current;
    const contacts = document.getElementById('contacts');
    if (!hero || !price || !contacts) return;

    const onScreen = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        // перший екран ще попереду (нижче) — теж «на місці»
        onScreen.set(
          e.target,
          e.isIntersecting ||
            (e.target === hero && e.boundingClientRect.top > 0),
        );
      }
      setShow(
        !onScreen.get(hero) && !onScreen.get(price) && !onScreen.get(contacts),
      );
    });
    onScreen.set(hero, true);
    io.observe(hero);
    io.observe(price);
    io.observe(contacts);
    return () => io.disconnect();
  }, []);

  return { heroRef, priceRef, show };
}

function ServicePage() {
  useReveal();
  const route = useRoute();
  const { lang, t } = useI18n();
  const { heroRef, priceRef, show } = useBookBar();
  if (route.page !== 'service') return null;

  const service = serviceById(route.service);
  const page = t.servicePages[service.id];
  const { title } = t.services.items[service.id];
  const photo = servicePhoto(service.id);
  const sp = t.servicePage;

  const crumbs = [
    { href: pathFor(lang), label: sp.home },
    { href: `${pathFor(lang)}#services`, label: sp.services },
  ];
  const others = services.filter((s) => s.id !== service.id);

  return (
    <div className="relative min-h-screen bg-bg-main font-sans text-text-main">
      <Header />
      <main>
        {/* ===== Перший екран: фото → назва → вступ ===== */}
        <section className="pt-20 lg:pt-32">
          <nav aria-label={sp.breadcrumb} className="container-site">
            <ol className="flex flex-wrap items-center gap-x-1.5 font-mono text-[0.68rem] font-bold tracking-widest text-text-dim uppercase">
              {crumbs.map((c) => (
                <li key={c.href} className="inline-flex items-center gap-1.5">
                  <a
                    href={c.href}
                    className="inline-flex min-h-11 items-center transition-colors hover:text-accent-yellow"
                  >
                    {c.label}
                  </a>
                  <CaretRightIcon
                    aria-hidden
                    weight="bold"
                    className="size-3"
                  />
                </li>
              ))}
              <li aria-current="page" className="text-text-muted">
                {title}
              </li>
            </ol>
          </nav>

          <div
            ref={heroRef}
            className="lg:container-site lg:mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-center lg:gap-16"
          >
            {photo && (
              <div className="load-in relative aspect-[4/3] overflow-hidden bg-bg-elevated lg:order-last lg:clip-cut">
                <img
                  src={photo}
                  alt={page.h1}
                  width={1200}
                  height={900}
                  fetchPriority="high"
                  className="absolute inset-0 size-full object-cover"
                />
              </div>
            )}

            <div
              style={{ animationDelay: '0.1s' }}
              className="load-in container-site mt-6 lg:mt-0 lg:px-0"
            >
              <h1 className="font-display text-[2.6rem] leading-[0.92] text-text-main uppercase sm:text-6xl lg:text-[4.25rem]">
                {page.h1}
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-text-main">
                {page.lead}
              </p>
            </div>
          </div>
        </section>

        {/* ===== Розповідь → ціна → питання.
            Телефон — одним потоком; десктоп — ціна праворуч і їде з текстом ===== */}
        <div className="container-site mt-6 grid gap-14 sm:gap-16 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-x-16 xl:gap-x-24">
          <section className="lg:col-start-1">
            <h2 className={cx(H2, 'sr-only lg:not-sr-only lg:mb-5 lg:block')}>
              {sp.aboutTitle}
            </h2>
            <div className="max-w-2xl space-y-4">
              {page.about.map((p) => (
                <p
                  key={p}
                  className="text-base leading-relaxed text-text-muted"
                >
                  {p}
                </p>
              ))}
            </div>
          </section>

          <div
            id="price"
            ref={priceRef}
            className="scroll-mt-24 lg:sticky lg:top-32 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
          >
            <PriceCard service={service} />
          </div>

          <section data-reveal className="lg:col-start-1">
            <h2 className={H2}>{sp.faqTitle}</h2>
            <div className="mt-6 divide-y divide-border-subtle border-y border-border-subtle">
              {page.faq.map(({ q, a }) => (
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
        </div>

        {/* ===== Інші послуги: дрібні акуратні посилання (у підвалі цієї
            сторінки список послуг вимкнено, щоб не двоїлось) ===== */}
        <nav
          aria-label={sp.otherTitle}
          className="container-site mt-16 mb-16 sm:mt-24 sm:mb-24"
        >
          <p className="font-mono text-[0.68rem] font-bold tracking-widest text-text-dim uppercase">
            {sp.otherTitle}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
            {others.map((s) => (
              <li key={s.id}>
                <a
                  href={servicePath(lang, s.id)}
                  className="inline-flex min-h-10 items-center text-sm text-text-muted transition-colors hover:text-accent-yellow"
                >
                  {t.services.items[s.id].title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <Contact showServices={false} />
      </main>
      <BookBar show={show} />
    </div>
  );
}

export default ServicePage;
