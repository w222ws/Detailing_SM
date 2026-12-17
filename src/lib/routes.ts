/* Маршрути сайту. Українська — основна мова (без префікса), решта — /<lang>/.

   /                       головна
   /<послуга>/             сторінка послуги (slug — у config/services.ts)
   /review/                відгук із QR-коду (noindex)
   те саме з /ru/ спереду  — російською */

import { services, type ServiceId } from '../config/services';

export const LANGS = ['uk', 'ru'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'uk';

export type Route =
  | { lang: Lang; page: 'home' | 'review' | 'notFound' }
  | { lang: Lang; page: 'service'; service: ServiceId };

export type Page = Route['page'];

const prefix = (lang: Lang) => (lang === DEFAULT_LANG ? '/' : `/${lang}/`);

/** pathFor('ru') → '/ru/', pathFor('ru', 'review') → '/ru/review/' */
export function pathFor(lang: Lang, page: 'home' | 'review' = 'home'): string {
  return prefix(lang) + (page === 'review' ? 'review/' : '');
}

const SLUGS = Object.fromEntries(services.map((s) => [s.id, s.slug])) as Record<
  ServiceId,
  string
>;

/** servicePath('uk', 'ppf') → '/plivka-ppf/' */
export const servicePath = (lang: Lang, id: ServiceId) =>
  `${prefix(lang)}${SLUGS[id]}/`;

/** Адреса того самого маршруту іншою мовою (перемикач мов, hreflang). */
export function routePath(route: Route, lang: Lang = route.lang): string {
  if (route.page === 'service') return servicePath(lang, route.service);
  return pathFor(lang, route.page === 'review' ? 'review' : 'home');
}

const isLang = (value: string): value is Lang =>
  (LANGS as readonly string[]).includes(value);

export function parsePath(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean);
  const lang =
    parts[0] && isLang(parts[0]) ? (parts.shift() as Lang) : DEFAULT_LANG;
  const rest = parts.join('/');

  if (rest === '') return { lang, page: 'home' };
  if (rest === 'review') return { lang, page: 'review' };
  const service = services.find((s) => s.slug === rest);
  if (service) return { lang, page: 'service', service: service.id };
  return { lang, page: 'notFound' };
}

/** Маршрут із data-атрибутів #root (їх пише пререндер). */
export function routeFromDataset(d: DOMStringMap): Route | null {
  const { lang, page, service } = d;
  if (!lang || !isLang(lang) || !page) return null;
  if (page === 'service') {
    return service ? { lang, page, service: service as ServiceId } : null;
  }
  return { lang, page: page as 'home' | 'review' | 'notFound' };
}

/** Сторінки, які шукач має індексувати: головні й послуги. */
export const INDEXED_ROUTES: Route[] = LANGS.flatMap((lang): Route[] => [
  { lang, page: 'home' },
  ...services.map((s): Route => ({ lang, page: 'service', service: s.id })),
]);

/** Що пререндериться під час збірки і куди пишеться. */
export const STATIC_PAGES: Array<{ route: Route; file: string }> = [
  ...INDEXED_ROUTES,
  ...LANGS.map((lang): Route => ({ lang, page: 'review' })),
]
  .map((route) => ({ route, file: `${routePath(route).slice(1)}index.html` }))
  .concat({
    route: { lang: DEFAULT_LANG, page: 'notFound' },
    file: '404.html',
  });
