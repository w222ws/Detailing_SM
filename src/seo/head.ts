/* <head> для кожної сторінки й sitemap.xml. Виконується лише під час збірки
   (entry-server) — у клієнтський бандл не потрапляє. */

import { dictionaries } from '../i18n';
import {
  DEFAULT_LANG,
  INDEXED_ROUTES,
  LANGS,
  pathFor,
  routePath,
  servicePath,
  type Lang,
  type Route,
} from '../lib/routes';
import { SITE_URL, brand, hours, messengers, phone } from '../config/site';
import { locations } from '../config/locations';
import {
  formatPrice,
  serviceById,
  servicePhoto,
  services,
  type ServiceId,
} from '../config/services';
import { compare, gallery } from '../config/works';

const HREFLANG: Record<Lang, string> = { uk: 'uk-UA', ru: 'ru-UA' };
const OG_LOCALE: Record<Lang, string> = { uk: 'uk_UA', ru: 'ru_UA' };
/** Ключ картинки-прев'ю: головна — home, послуга — її id.
 *  Файли public/og/<ключ>-<мова>.jpg генерує `npm run og`. */
const ogKey = (route: Route) =>
  route.page === 'service' ? route.service : 'home';
const ogImage = (route: Route) =>
  url(`/og/${ogKey(route)}-${route.lang}.jpg`);
const homeImage = (lang: Lang) => ogImage({ lang, page: 'home' });

const url = (path: string) => `${SITE_URL}${path}`;

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const meta = (attr: 'name' | 'property', key: string, content: string) =>
  `<meta ${attr}="${key}" content="${esc(content)}" />`;

/** JSON усередині <script>: «</» не має закрити тег */
const jsonLd = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

function schema(lang: Lang) {
  const t = dictionaries[lang];
  const home = url(pathFor(lang));
  const orgId = `${SITE_URL}/#org`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: t.meta.siteName,
        alternateName: [
          brand.name,
          'SM Detailing',
          ...LANGS.map((l) => dictionaries[l].meta.siteName),
        ].filter((n, i, all) => n !== t.meta.siteName && all.indexOf(n) === i),
        url: url('/'),
        logo: url('/logo.png'),
        image: homeImage(lang),
        telephone: phone.e164,
        sameAs: messengers.map((m) => m.href),
      },
      {
        '@type': 'WebSite',
        '@id': `${home}#website`,
        url: home,
        name: t.meta.siteName,
        inLanguage: HREFLANG[lang],
        publisher: { '@id': orgId },
      },
      ...locations.map((loc) => ({
        '@type': 'AutoRepair',
        '@id': `${SITE_URL}/#studio-${loc.id}`,
        name: t.schema.studioName(t.locations[loc.id].street),
        description: t.schema.description,
        url: `${home}#contacts`,
        hasMap: loc.mapUrl,
        image: homeImage(lang),
        telephone: phone.e164,
        priceRange: '₴₴₴',
        currenciesAccepted: 'UAH, USD',
        paymentAccepted: t.schema.payment,
        parentOrganization: { '@id': orgId },
        address: {
          '@type': 'PostalAddress',
          streetAddress: t.locations[loc.id].street,
          addressLocality: t.city,
          addressRegion: t.schema.region,
          addressCountry: 'UA',
        },
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ],
          opens: hours.opens,
          closes: hours.closes,
        },
        areaServed: { '@type': 'City', name: t.city },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: t.schema.catalog,
          itemListElement: services.map((s) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: t.services.items[s.id].title,
              description: t.services.items[s.id].summary,
              url: url(servicePath(lang, s.id)),
            },
            ...(s.price && {
              priceSpecification: {
                '@type': 'PriceSpecification',
                minPrice: s.price.from,
                priceCurrency: s.price.currency,
              },
            }),
          })),
        },
      })),
      {
        '@type': 'FAQPage',
        '@id': `${home}#faq`,
        inLanguage: HREFLANG[lang],
        mainEntity: t.faq.items.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };
}

function serviceSchema(lang: Lang, id: ServiceId) {
  const t = dictionaries[lang];
  const service = serviceById(id);
  const page = t.servicePages[id];
  const name = t.services.items[id].title;
  const home = url(pathFor(lang));
  const self = url(servicePath(lang, id));
  const orgId = `${SITE_URL}/#org`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: t.meta.siteName,
        url: url('/'),
        logo: url('/logo.png'),
        telephone: phone.e164,
      },
      {
        '@type': 'Service',
        '@id': `${self}#service`,
        name,
        serviceType: name,
        description: page.lead,
        url: self,
        ...(servicePhoto(id) && { image: url(servicePhoto(id)!) }),
        inLanguage: HREFLANG[lang],
        provider: { '@id': orgId },
        areaServed: { '@type': 'City', name: t.city },
        ...(service.price && {
          offers: {
            '@type': 'Offer',
            priceSpecification: {
              '@type': 'PriceSpecification',
              minPrice: service.price.from,
              priceCurrency: service.price.currency,
            },
          },
        }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          [t.servicePage.home, home],
          [t.servicePage.services, `${home}#services`],
          [name, self],
        ].map(([itemName, item], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: itemName,
          item,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${self}#faq`,
        inLanguage: HREFLANG[lang],
        mainEntity: page.faq.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };
}

/** Тексти head для індексованої сторінки. */
function seoFor(route: Route) {
  const t = dictionaries[route.lang];
  if (route.page === 'service') {
    const page = t.servicePages[route.service];
    const price = formatPrice(serviceById(route.service));
    const title = price
      ? `${page.h1} — ${t.services.from} ${price} | ${t.meta.siteName}`
      : `${page.h1} | ${t.meta.siteName}`;
    return {
      title,
      description: page.lead,
      ogTitle: page.h1,
      ogDescription: page.lead,
      ogImageAlt: page.h1,
      ogType: 'article',
      schema: serviceSchema(route.lang, route.service),
    };
  }
  const m = t.meta.home;
  return {
    title: m.title,
    description: m.description,
    ogTitle: m.ogTitle,
    ogDescription: m.ogDescription,
    ogImageAlt: m.ogImageAlt,
    ogType: 'website',
    schema: schema(route.lang),
  };
}

export function renderHead(route: Route): string {
  const { lang } = route;
  const t = dictionaries[lang];

  if (route.page === 'review' || route.page === 'notFound') {
    return [
      `<title>${esc(t.meta[route.page].title)}</title>`,
      meta('name', 'robots', 'noindex, follow'),
    ].join('\n    ');
  }

  const m = seoFor(route);
  const canonical = url(routePath(route));

  return [
    `<title>${esc(m.title)}</title>`,
    meta('name', 'description', m.description),
    meta(
      'name',
      'robots',
      'index, follow, max-image-preview:large, max-snippet:-1',
    ),
    `<link rel="canonical" href="${canonical}" />`,
    ...LANGS.map(
      (l) =>
        `<link rel="alternate" hreflang="${HREFLANG[l]}" href="${url(routePath(route, l))}" />`,
    ),
    `<link rel="alternate" hreflang="x-default" href="${url(routePath(route, DEFAULT_LANG))}" />`,
    meta('property', 'og:type', m.ogType),
    meta('property', 'og:site_name', t.meta.siteName),
    meta('property', 'og:locale', OG_LOCALE[lang]),
    ...LANGS.filter((l) => l !== lang).map((l) =>
      meta('property', 'og:locale:alternate', OG_LOCALE[l]),
    ),
    meta('property', 'og:url', canonical),
    meta('property', 'og:title', m.ogTitle),
    meta('property', 'og:description', m.ogDescription),
    meta('property', 'og:image', ogImage(route)),
    meta('property', 'og:image:type', 'image/jpeg'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', m.ogImageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', m.ogTitle),
    meta('name', 'twitter:description', m.ogDescription),
    meta('name', 'twitter:image', ogImage(route)),
    meta('name', 'geo.region', 'UA-12'),
    meta('name', 'geo.placename', t.city),
    jsonLd(m.schema),
  ].join('\n    ');
}

/** Фото, що є на сторінці, — для Google Картинок (image-sitemap) */
function pageImages(route: Route): string[] {
  if (route.page === 'service') {
    const photo = servicePhoto(route.service);
    return photo ? [photo] : [];
  }
  return [...(compare ? [compare.after, compare.before] : []), ...gallery];
}

/** Лише індексовані сторінки (головні й послуги) — з hreflang на кожну мову
 *  і фото сторінки. */
export function renderSitemap(lastmod: string): string {
  const entries = INDEXED_ROUTES.map((route) => {
    const alternates = LANGS.map(
      (l) =>
        `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${url(routePath(route, l))}"/>`,
    ).join('\n');
    const images = pageImages(route)
      .map((src) => `\n    <image:image><image:loc>${url(src)}</image:loc></image:image>`)
      .join('');
    return `  <url>
    <loc>${url(routePath(route))}</loc>
    <lastmod>${lastmod}</lastmod>
${alternates}${images}
  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries}
</urlset>
`;
}

/** Дані для картинок-прев'ю (scripts/og.mjs): тексти беремо з тих самих
 *  словників, що й сайт, — після зміни ціни чи назви досить
 *  `npm run build && npm run og`. */
export function ogCards() {
  return INDEXED_ROUTES.map((route) => {
    const t = dictionaries[route.lang];
    const base = {
      file: `${ogKey(route)}-${route.lang}`,
      photo: ogKey(route),
      phone: phone.display,
      site: SITE_URL.replace(/^https?:\/\//, ''),
    };
    if (route.page !== 'service')
      return {
        ...base,
        eyebrow: `${t.city} · ${t.workHours}`,
        title: t.hero.headline,
        price: null,
        // лише перелік послуг: години вже є в eyebrow
        sub: t.hero.description.split('. ')[0] + '.',
      };
    const item = t.services.items[route.service];
    const words = item.title.split(' ');
    const price = formatPrice(serviceById(route.service));
    return {
      ...base,
      eyebrow: `${t.city} · ${t.workHours}`,
      title:
        words.length > 1
          ? [
              { text: words.slice(0, -1).join(' '), accent: false },
              { text: words.at(-1)!, accent: true },
            ]
          : [{ text: item.title, accent: false }],
      price: price ? `${t.services.from} ${price}` : t.services.individual,
      sub: item.summary,
    };
  });
}
