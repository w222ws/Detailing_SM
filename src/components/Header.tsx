import { useState, useEffect, useRef, useCallback } from 'react';
import { ClockIcon, MapPinIcon, PhoneCallIcon } from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { brand, messengers, NAV_SECTIONS, phone } from '../config/site';
import { locations } from '../config/locations';
import { pathFor } from '../lib/routes';
import { useRoute } from '../lib/route-context';
import { cx, pad2 } from '../lib/utils';
import LangSwitch from './ui/LangSwitch';
import MessengerIcon from './ui/MessengerIcon';
import logoImg from '../assets/logo.avif';

/** Контурна іконка: жовтий обвід, заливається на hover/active. */
const RING_ICON =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-control border border-accent-yellow/45 text-accent-yellow transition-[background-color,border-color,color,scale] duration-200 hover:bg-accent-yellow hover:text-bg-main hover:border-accent-yellow active:scale-90';

/** Риска бургера (дві штуки, анімуються translate/rotate/scale). */
const BURGER_LINE =
  'absolute top-1/2 left-1/2 -mt-px -ml-2.5 h-0.5 w-5 rounded-full bg-current transition-[translate,rotate,scale] duration-300 ease-out';

/** Блик по лаку. motion-reduce:hidden — інакше застигне на кнопці. */
const SWEEP =
  'pointer-events-none absolute inset-y-0 left-0 w-[40%] animate-sweep bg-linear-to-r from-transparent via-white/50 to-transparent motion-reduce:hidden';

function Header() {
  const { lang, t } = useI18n();
  const isHome = useRoute().page === 'home';
  /* На головній — якір на цій же сторінці, на інших — перехід на головну */
  const sectionHref = (id: string) => `${isHome ? '' : pathFor(lang)}#${id}`;
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBookOpen, setIsBookOpen] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const bookBtnRef = useRef<HTMLButtonElement>(null);

  const closeAll = useCallback(() => {
    setIsMenuOpen(false);
    setIsBookOpen(false);
  }, []);

  /* Скрол: стежимо за сентинелом угорі — дешевше за scroll-листенер. */
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      setIsScrolled(!entry.isIntersecting),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Поки відкрите мобільне меню — сторінка не скролиться. */
  useEffect(() => {
    if (!isMenuOpen) return;
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = '';
    };
  }, [isMenuOpen]);

  /* Escape закриває все; клік повз «віяло» каналів — закриває його. */
  useEffect(() => {
    if (!isMenuOpen && !isBookOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isBookOpen) bookBtnRef.current?.focus();
      closeAll();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (isBookOpen && !bookRef.current?.contains(e.target as Node)) {
        setIsBookOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isMenuOpen, isBookOpen, closeAll]);

  /* Вікно виросло до десктопа з відкритим мобільним меню — закриваємо. */
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => e.matches && closeAll();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [closeAll]);

  /* На головній лого плавно повертає нагору, деінде — звичайне посилання */
  const onLogoClick = (e: React.MouseEvent) => {
    closeAll();
    if (!isHome) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 h-6 w-px"
      />

      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 lg:px-6 lg:pt-4">
        <div className="relative z-10 mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 pr-3 pl-4 lg:h-24 lg:pr-3 lg:pl-5">
          {/* Тло панелі: «скло» зі зрізаним кутом — той самий силуэт, що в
              кнопок і карток. З'являється при скролі або відкритому меню. */}
          <div
            aria-hidden
            className={cx(
              'clip-cut absolute inset-0 -z-10 border border-border-subtle bg-bg-card/90 shadow-card backdrop-blur-md transition-[opacity,translate] duration-300 ease-out',
              isScrolled || isMenuOpen
                ? 'translate-y-0 opacity-100'
                : '-translate-y-1 opacity-0',
            )}
          />

          <a
            href={pathFor(lang)}
            onClick={onLogoClick}
            aria-label={t.header.homeLabel(brand.name)}
            className="relative block h-10 w-20 shrink-0 lg:size-20"
          >
            <img
              src={logoImg}
              alt={brand.name}
              width={480}
              height={223}
              decoding="async"
              className="size-full object-contain object-left lg:object-center"
            />
          </a>

          <nav
            aria-label={t.header.mainNav}
            className="hidden items-center gap-8 lg:flex"
          >
            {NAV_SECTIONS.map((id) => (
              <a
                key={id}
                href={sectionHref(id)}
                className="link-underline py-2 text-sm font-medium text-text-muted transition-colors duration-200 hover:text-text-main"
              >
                {t.nav[id]}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 lg:gap-4">
            <div className="hidden lg:block">
              <LangSwitch />
            </div>

            {/* Телефон: дзвінок */}
            <a
              href={phone.href}
              aria-label={t.header.call(phone.display)}
              className="grid size-10 place-items-center rounded-control bg-accent-yellow text-bg-main transition-transform duration-150 active:scale-90 lg:hidden"
            >
              <PhoneCallIcon
                aria-hidden
                size={18}
                weight="fill"
                className="animate-call-shake motion-reduce:animate-none"
              />
            </a>

            {/* Десктоп: «Записатися» розкриває віяло месенджерів */}
            <div ref={bookRef} className="hidden items-center lg:flex">
              <div
                className={cx(
                  'grid overflow-hidden transition-[grid-template-columns] duration-300 ease-out',
                  isBookOpen ? 'grid-cols-[1fr]' : 'grid-cols-[0fr]',
                )}
              >
                <div
                  inert={!isBookOpen}
                  className="flex min-w-0 items-center gap-1.5 overflow-hidden pr-2"
                >
                  {messengers.map(({ id, href }, i) => (
                    <a
                      key={id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.messengers[id]}
                      title={t.messengers[id]}
                      style={{
                        transitionDelay: isBookOpen ? `${i * 55}ms` : '0ms',
                      }}
                      className={cx(
                        RING_ICON,
                        'transition-[opacity,translate] duration-250 ease-out',
                        isBookOpen
                          ? 'translate-x-0 opacity-100'
                          : 'translate-x-2 opacity-0',
                      )}
                    >
                      <MessengerIcon id={id} size={18} weight="light" />
                    </a>
                  ))}
                </div>
              </div>

              <button
                ref={bookBtnRef}
                type="button"
                onClick={() => setIsBookOpen((v) => !v)}
                aria-expanded={isBookOpen}
                className="btn-primary relative h-11 overflow-hidden px-6 text-base"
              >
                <span aria-hidden className={SWEEP} />
                <span className="relative">{t.header.book}</span>
              </button>
            </div>

            {/* Телефон: бургер — дві риски, нижня коротша й зсунута вправо;
                відкрите меню — складаються в хрестик */}
            <button
              type="button"
              onClick={() => setIsMenuOpen((v) => !v)}
              aria-label={isMenuOpen ? t.header.closeMenu : t.header.openMenu}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
              className={cx(
                'relative size-10 rounded-control bg-white/[0.07] transition-[background-color,scale,color] duration-150 active:scale-90 active:bg-white/[0.12] lg:hidden',
                isMenuOpen ? 'text-accent-yellow' : 'text-text-main',
              )}
            >
              <span
                aria-hidden
                className={cx(
                  BURGER_LINE,
                  isMenuOpen
                    ? 'translate-y-0 rotate-45'
                    : '-translate-y-[3.5px]',
                )}
              />
              <span
                aria-hidden
                className={cx(
                  BURGER_LINE,
                  isMenuOpen
                    ? 'translate-0 -rotate-45 scale-x-100'
                    : 'translate-x-[3px] translate-y-[3.5px] scale-x-[0.6]',
                )}
              />
            </button>
          </div>
        </div>

        {/* Мобільне меню на весь екран, під панеллю шапки.
            Розділи великими літерами → унизу запис: телефон, месенджери,
            студії, години й мова.
            inert — закрите меню недосяжне ні для Tab, ні для скрінрідера. */}
        <div
          id="mobile-menu"
          inert={!isMenuOpen}
          className={cx(
            'no-scrollbar fixed inset-0 -z-10 flex flex-col overflow-y-auto overscroll-contain bg-bg-main px-5 pt-24 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-[opacity,visibility] duration-300 ease-out lg:hidden',
            isMenuOpen ? 'visible opacity-100' : 'invisible opacity-0',
          )}
        >
          <nav aria-label={t.header.mobileNav}>
            <ul className="border-t border-border-subtle">
              {NAV_SECTIONS.map((id, i) => (
                <li key={id} className="border-b border-border-subtle">
                  <a
                    href={sectionHref(id)}
                    onClick={closeAll}
                    style={{
                      transitionDelay: isMenuOpen ? `${40 + i * 45}ms` : '0ms',
                    }}
                    className={cx(
                      'flex items-baseline gap-4 py-3.5 font-display text-[2.6rem] leading-none text-text-main uppercase transition-[opacity,translate,color] duration-400 ease-out active:text-accent-yellow',
                      isMenuOpen
                        ? 'translate-y-0 opacity-100'
                        : 'translate-y-3 opacity-0',
                    )}
                  >
                    <span className="w-6 font-mono text-xs font-bold text-accent-yellow">
                      {pad2(i + 1)}
                    </span>
                    {t.nav[id]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Запис — притиснутий до низу екрана */}
          <div
            style={{ transitionDelay: isMenuOpen ? '220ms' : '0ms' }}
            className={cx(
              'mt-auto pt-8 transition-opacity duration-400',
              isMenuOpen ? 'opacity-100' : 'opacity-0',
            )}
          >
            <a
              href={phone.href}
              onClick={closeAll}
              aria-label={t.header.call(phone.display)}
              className="btn-primary relative h-13 w-full overflow-hidden py-0 text-lg tabular-nums"
            >
              <span aria-hidden className={SWEEP} />
              <span className="relative">{phone.display}</span>
            </a>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {messengers.map(({ id, name, href }) => (
                <a
                  key={id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeAll}
                  aria-label={t.messengers[id]}
                  className="flex h-13 items-center justify-center gap-2 border border-border-strong font-ui text-[0.65rem] text-text-main transition-[background-color,border-color] duration-200 active:bg-accent-yellow/10"
                >
                  <MessengerIcon
                    id={id}
                    size={18}
                    weight="regular"
                    className="text-accent-yellow"
                  />
                  {name}
                </a>
              ))}
            </div>

            <ul className="mt-4 border-t border-border-subtle pt-2">
              {locations.map((loc) => (
                <li key={loc.id}>
                  <a
                    href={loc.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={closeAll}
                    className="flex min-h-11 items-center gap-2.5 text-sm text-text-main transition-colors active:text-accent-yellow"
                  >
                    <MapPinIcon
                      aria-hidden
                      weight="fill"
                      className="size-4 shrink-0 text-accent-yellow"
                    />
                    {t.locations[loc.id].street}
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-2 flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
              <p className="flex items-center gap-2 text-xs text-text-muted">
                <ClockIcon
                  aria-hidden
                  weight="bold"
                  className="size-4 text-accent-yellow"
                />
                {t.workHours}
              </p>
              <LangSwitch />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

export default Header;
