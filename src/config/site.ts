/* Дані, що не залежать від мови. Тексти — у src/i18n. */

export const SITE_URL = 'https://sm-detailing.com.ua';

/** Аналітика. Порожній рядок — сервіс вимкнено.
 *  ga4: «G-XXXXXXXXXX» (GA4 → Адміністратор → Потоки даних)
 *  clarity: ID проєкту (clarity.microsoft.com → Settings → Overview) */
export const ANALYTICS = { ga4: '', clarity: '' } as const;

/** Відео на першому екрані головної (MP4). Порожньо — лише фото.
 *  Файли — у public/video/, тут шлях від кореня сайту.
 *  mobile — 4:5 (телефон, вирізано з горизонтального), desktop — 16:9.
 *  Фото до старту відео: src/assets/hero-bg.avif (4:5) і
 *  src/assets/hero-bg-wide.avif (горизонтальне) — перші кадри роликів.
 *  Як зняти й стиснути — README, «Відео на головній». */
export const HERO_VIDEO = {
  mobile: '/video/hero-mobile.mp4',
  desktop: '/video/hero-desktop.mp4',
} as const;

export const brand = {
  name: 'Detailing SM',
  short: 'SM',
  /** Рік заснування — для «© 2019–2026» */
  since: 2019,
} as const;

export const hours = { opens: '09:00', closes: '19:00' } as const;

const PHONE_E164 = '+380973624845';

export const phone = {
  e164: PHONE_E164,
  display: '+38 (097) 362-48-45',
  href: `tel:${PHONE_E164}`,
} as const;

export type MessengerId = 'telegram' | 'instagram' | 'whatsapp';

export interface Messenger {
  id: MessengerId;
  /** Назва сервісу — не перекладається */
  name: string;
  href: string;
}

export const INSTAGRAM_URL = 'https://www.instagram.com/detailing_s.m';

export const messengers: Messenger[] = [
  { id: 'telegram', name: 'Telegram', href: `https://t.me/${PHONE_E164}` },
  { id: 'instagram', name: 'Instagram', href: INSTAGRAM_URL },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    href: `https://wa.me/${PHONE_E164.slice(1)}`,
  },
];

/** Якорі секцій головної — у порядку меню. Підписи — у словнику (nav). */
export const NAV_SECTIONS = ['services', 'works', 'reviews', 'faq'] as const;
export type NavSection = (typeof NAV_SECTIONS)[number];

export const developer = {
  name: 'Tarasov Kyrylo',
  href: 'https://t.me/off044',
} as const;
