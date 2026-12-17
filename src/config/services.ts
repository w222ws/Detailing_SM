/* Послуги й ціни. Тексти — у словнику: t.services.items[id] (рядок у прайсі)
   і t.servicePages[id] (окрема сторінка послуги).

   Порядок — від дешевшої до дорожчої (гривневі ціни поставлені за курсом
   на око). Так само вони йдуть у прайсі на головній.

   ФОТО ПОСЛУГИ — один файл на послугу: src/assets/services/<id>.avif
   (wash, interior, polish, technical, ceramic, graphene, ppf, antichrome).
   Просто заміни файл з тією ж назвою. Найкраще — 1200×900 (4:3). */

import { groupThousands } from '../lib/utils';

export type ServiceId =
  | 'wash'
  | 'technical'
  | 'polish'
  | 'interior'
  | 'graphene'
  | 'ceramic'
  | 'ppf'
  | 'antichrome';

export interface Service {
  id: ServiceId;
  /** Адреса сторінки: /<slug>/ і /ru/<slug>/ */
  slug: string;
  /** null — ціна індивідуальна */
  price: { from: number; currency: 'UAH' | 'USD' } | null;
  /** Головна послуга студії — виділена картка в прайсі */
  featured?: boolean;
}

export const services: Service[] = [
  { id: 'wash', slug: 'myika', price: { from: 1300, currency: 'UAH' } },
  {
    id: 'interior',
    slug: 'khimchystka',
    price: { from: 8000, currency: 'UAH' },
  },
  { id: 'polish', slug: 'poliruvannia', price: { from: 200, currency: 'USD' } },
  {
    id: 'technical',
    slug: 'tekhnichnyi-detailing',
    price: { from: 300, currency: 'USD' },
  },
  { id: 'ceramic', slug: 'keramika', price: { from: 300, currency: 'USD' } },
  { id: 'graphene', slug: 'hrafen', price: { from: 300, currency: 'USD' } },
  {
    id: 'ppf',
    slug: 'plivka-ppf',
    price: { from: 350, currency: 'USD' },
    featured: true,
  },
  { id: 'antichrome', slug: 'antykhrom', price: null },
];

export const serviceById = (id: ServiceId) =>
  services.find((s) => s.id === id)!;

export function formatPrice({ price }: Service): string | null {
  if (!price) return null;
  return price.currency === 'USD'
    ? `$${price.from}`
    : `${groupThousands(price.from)}\u00a0₴`;
}

const photos = import.meta.glob<string>('../assets/services/*.avif', {
  eager: true,
  import: 'default',
});

/** Фото послуги: src/assets/services/<id>.avif (або undefined, якщо файлу нема). */
export const servicePhoto = (id: ServiceId): string | undefined =>
  photos[`../assets/services/${id}.avif`];
