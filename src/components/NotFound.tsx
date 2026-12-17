import { PhoneCallIcon } from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { brand, phone } from '../config/site';
import { pathFor } from '../lib/routes';
import logoImg from '../assets/logo.avif';

/** dist/404.html — Netlify віддає її на будь-яку неіснуючу адресу. */
function NotFound() {
  const { lang, t } = useI18n();

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg-main px-6 py-16 text-center">
      <div
        aria-hidden
        className="bg-honeycomb pointer-events-none absolute inset-0"
      />
      <div className="relative flex max-w-md flex-col items-center">
        <img
          src={logoImg}
          alt={brand.name}
          width={480}
          height={223}
          className="w-32"
        />
        <p className="section-index mt-6 text-[clamp(6rem,30vw,10rem)]">404</p>
        <h1 className="mt-2 font-display text-4xl text-text-main uppercase">
          {t.notFound.title}
        </h1>
        <p className="mt-4 text-text-muted">{t.notFound.text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={pathFor(lang)} className="btn-primary">
            {t.common.toHome}
          </a>
          <a href={phone.href} className="btn-ghost">
            <PhoneCallIcon aria-hidden weight="bold" className="size-5" />
            {phone.display}
          </a>
        </div>
      </div>
    </main>
  );
}

export default NotFound;
