import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowUpRightIcon,
  ClockIcon,
  MapPinIcon,
  PhoneCallIcon,
} from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { brand, developer, messengers, phone } from '../config/site';
import { services } from '../config/services';
import { locations } from '../config/locations';
import { useMediaQuery } from '../lib/hooks';
import { pathFor, servicePath } from '../lib/routes';
import { revealDelay } from '../lib/reveal';
import { cx } from '../lib/utils';
import MessengerIcon from './ui/MessengerIcon';
import { MESSENGER_BTN } from './ui/styles';
import logoImg from '../assets/logo.avif';

const LABEL =
  'font-mono text-[0.65rem] font-bold tracking-widest text-text-dim uppercase sm:text-xs';
const LINK =
  'inline-flex min-h-9 items-center text-sm text-text-muted transition-colors duration-200 hover:text-accent-yellow';

/** Десктоп з мишею: дзвонити нічим — клік по номеру копіює його. */
const DESKTOP_MQ = '(min-width: 64rem) and (hover: hover) and (pointer: fine)';

/* Фінал кожної сторінки: заклик записатися (телефон + месенджери), далі
   підвал — про студію, усі послуги (посилання на їхні сторінки) і студії
   з маршрутом. Сюди ж веде головна кнопка Hero й «Питання». */
function Contact({
  showServices = true,
}: {
  /** false — на сторінці послуги: список послуг уже є вище, не дублюємо */
  showServices?: boolean;
}) {
  const { lang, t } = useI18n();
  const desktop = useMediaQuery(DESKTOP_MQ);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const [title, accent] = t.contact.heading;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onPhoneClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!desktop || !navigator.clipboard) return;
    e.preventDefault();
    navigator.clipboard.writeText(phone.e164).then(
      () => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 2200);
      },
      () => {
        window.location.href = phone.href;
      },
    );
  };

  return (
    <section
      id="contacts"
      aria-labelledby="contacts-title"
      className="relative border-t border-border-subtle bg-bg-elevated text-text-main"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-accent-yellow/60 to-transparent"
      />

      <div className="container-site">
        <div className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-16 lg:py-24">
          <div data-reveal>
            <h2
              id="contacts-title"
              className="font-display text-5xl text-text-main uppercase sm:text-6xl lg:text-7xl"
            >
              {title} <span className="text-accent-yellow">{accent}</span>
            </h2>
            <p className="mt-5 max-w-md text-base text-text-muted">
              {t.contact.text}
            </p>
          </div>

          <div data-reveal style={revealDelay(120)}>
            <a
              href={phone.href}
              onClick={onPhoneClick}
              className="clip-cut-sm flex items-center justify-between gap-4 bg-accent-yellow px-5 py-4 text-bg-main transition-colors duration-200 hover:bg-accent-hot sm:px-7 sm:py-5"
            >
              <span>
                <span
                  aria-live="polite"
                  className="block font-mono text-[0.65rem] font-bold tracking-widest uppercase opacity-70"
                >
                  {copied ? t.contact.copied : t.common.call}
                </span>
                <span className="mt-1 block font-display text-[1.9rem] leading-none font-black whitespace-nowrap tabular-nums sm:text-4xl">
                  {phone.display}
                </span>
              </span>
              <PhoneCallIcon
                aria-hidden
                weight="fill"
                className="size-7 shrink-0"
              />
            </a>

            <p className={`${LABEL} mt-6`}>{t.contact.orWrite}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {messengers.map(({ id, name, href }) => (
                <a
                  key={id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.messengers[id]}
                  className={MESSENGER_BTN}
                >
                  <MessengerIcon
                    id={id}
                    className="size-[1.15rem] shrink-0 text-accent-yellow"
                  />
                  {name}
                </a>
              ))}
            </div>
          </div>
        </div>

        <footer
          className={cx(
            'grid gap-10 border-t border-border-subtle py-10 sm:grid-cols-2 lg:gap-16',
            showServices && 'lg:grid-cols-[1.1fr_1fr_1fr]',
          )}
        >
          <div className={cx(showServices && 'sm:col-span-2 lg:col-span-1')}>
            <a href={pathFor(lang)} aria-label={t.header.homeLabel(brand.name)}>
              <img
                src={logoImg}
                alt={brand.name}
                width={480}
                height={223}
                loading="lazy"
                className="w-24 object-contain lg:w-28"
              />
            </a>
            <p className="mt-4 max-w-xs text-sm text-text-muted">
              {t.contact.tagline}
            </p>
            <p className="mt-3 flex items-center gap-2 text-sm text-text-dim">
              <ClockIcon
                aria-hidden
                weight="bold"
                className="size-4 shrink-0"
              />
              {t.workHours}
            </p>
          </div>

          {showServices && (
            <nav aria-label={t.contact.servicesLabel}>
              <p className={LABEL}>{t.contact.servicesLabel}</p>
              <ul className="mt-3 space-y-1">
                {services.map((s) => (
                  <li key={s.id}>
                    <a href={servicePath(lang, s.id)} className={LINK}>
                      {t.services.items[s.id].title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div>
            <p className={LABEL}>{t.contact.studiosLabel}</p>
            <ul className="mt-3 space-y-4">
              {locations.map((loc) => (
                <li key={loc.id}>
                  <a
                    href={loc.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2.5 text-sm text-text-main transition-colors hover:text-accent-yellow"
                  >
                    <MapPinIcon
                      aria-hidden
                      weight="bold"
                      className="mt-0.5 size-4 shrink-0 text-accent-yellow"
                    />
                    {t.cityPrefix} {t.city}, {t.locations[loc.id].street}
                  </a>
                  <a
                    href={loc.routeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 ml-6.5 inline-flex min-h-9 items-center gap-1 font-ui text-xs text-accent-yellow transition-colors hover:text-accent-hot"
                  >
                    {t.common.route}
                    <ArrowUpRightIcon
                      aria-hidden
                      weight="bold"
                      className="size-3.5"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </footer>

        <div className="flex flex-col gap-1.5 border-t border-border-subtle py-4 font-mono text-[0.65rem] tracking-widest text-text-dim uppercase sm:flex-row sm:items-center sm:justify-between">
          {/* Рік у HTML — з моменту збірки; після Нового року клієнт підставить
              актуальний, тож розбіжність тут очікувана */}
          <p suppressHydrationWarning>
            © {brand.since}–{new Date().getFullYear()} {brand.name}.{' '}
            {t.contact.rights}
          </p>
          <p>
            {t.contact.developer}{' '}
            <a
              href={developer.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-text-muted transition-colors duration-200 hover:text-accent-yellow"
            >
              {developer.name}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

export default Contact;
