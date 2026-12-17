import { ArrowUpRightIcon } from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { formatPrice, services, type Service } from '../config/services';
import { servicePath } from '../lib/routes';
import { revealDelay } from '../lib/reveal';
import { pad2 } from '../lib/utils';
import SectionHeading from './ui/SectionHeading';

/* Прайс: від дешевшої послуги до дорожчої (порядок — у config/services.ts).
   Кожен рядок — посилання на окрему сторінку послуги. */

function Price({ service, size }: { service: Service; size: string }) {
  const { t } = useI18n();
  const price = formatPrice(service);

  return (
    <p className="shrink-0 whitespace-nowrap">
      {price ? (
        <>
          <span className="mr-1 text-sm text-text-dim">{t.services.from}</span>
          <span className={`font-display font-bold text-accent-yellow ${size}`}>
            {price}
          </span>
        </>
      ) : (
        <span className="text-sm text-text-muted">{t.services.individual}</span>
      )}
    </p>
  );
}

function Details() {
  const { t } = useI18n();
  return (
    <span className="mt-3 inline-flex items-center gap-1.5 font-ui text-xs text-accent-yellow">
      {t.services.details}
      <ArrowUpRightIcon
        aria-hidden
        weight="bold"
        className="size-3.5 transition-transform duration-300 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5"
      />
    </span>
  );
}

function ServiceRow({ service, index }: { service: Service; index: number }) {
  const { lang, t } = useI18n();
  const { title, summary } = t.services.items[service.id];
  const href = servicePath(lang, service.id);

  if (service.featured) {
    return (
      <li data-reveal style={revealDelay(index * 50)}>
        <a
          href={href}
          className="group/row clip-cut-sm relative block overflow-hidden border border-accent-yellow/35 bg-bg-elevated p-5 pt-8 transition-colors duration-300 hover:border-accent-yellow/70 sm:p-7 sm:pt-9"
        >
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-0.75 bg-accent-yellow"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-accent-yellow/8"
          />
          <span
            style={{
              clipPath:
                'polygon(0.75rem 0, 100% 0, 100% 100%, 0 100%, 0 0.75rem)',
            }}
            className="absolute top-0 right-3 bg-accent-yellow px-4 py-2 font-mono text-[0.68rem] font-bold tracking-widest text-bg-main uppercase"
          >
            {t.services.popular}
          </span>

          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0 flex-1">
              <h3 className="flex items-baseline gap-3 font-display text-2xl text-text-main uppercase sm:text-3xl lg:text-4xl">
                <span className="font-mono text-xs font-bold text-accent-yellow sm:text-sm">
                  {pad2(index + 1)}
                </span>
                {title}
              </h3>
              <p className="mt-2 max-w-xl text-sm text-text-muted sm:text-base">
                {summary}
              </p>
              <Details />
            </div>
            <Price service={service} size="text-3xl sm:text-4xl" />
          </div>
        </a>
      </li>
    );
  }

  return (
    <li data-reveal style={revealDelay(index * 50)}>
      <a href={href} className="group/row block">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="flex items-baseline gap-3 font-display text-xl text-text-main uppercase transition-colors group-hover/row:text-accent-yellow sm:text-2xl lg:text-3xl">
            <span className="font-mono text-xs font-bold text-text-dim transition-colors group-hover/row:text-accent-yellow sm:text-sm">
              {pad2(index + 1)}
            </span>
            {title}
          </h3>
          <Price service={service} size="text-xl sm:text-2xl" />
        </div>
        <div className="pl-7 sm:pl-9">
          <p className="mt-1.5 max-w-md text-sm text-text-muted sm:text-base">
            {summary}
          </p>
          <Details />
        </div>
      </a>
    </li>
  );
}

function Services() {
  const { t } = useI18n();
  const [first, second, accent] = t.services.heading;

  return (
    <section
      id="services"
      className="relative overflow-hidden bg-bg-main py-16 sm:py-20 lg:py-28"
    >
      <div className="container-site relative">
        <SectionHeading
          title={`${first} ${second}`}
          accent={accent}
          intro={t.services.intro}
        />

        <ul className="mt-12 flex flex-col gap-9 sm:mt-16 sm:gap-10">
          {services.map((service, index) => (
            <ServiceRow key={service.id} service={service} index={index} />
          ))}
        </ul>

        <p className="mt-10 max-w-xl text-sm text-text-dim sm:mt-12">
          {t.services.disclaimer}
        </p>
      </div>
    </section>
  );
}

export default Services;
