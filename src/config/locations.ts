/* Студії. Адреси (мовні) — у словнику: t.locations[id]. */

export type LocationId = 'bykova' | 'moliera';

export interface Location {
  id: LocationId;
  /** Картка студії в Google Maps (відгуки, фото) */
  mapUrl: string;
  /** Одразу прокладання маршруту в Google Maps */
  routeUrl: string;
  /** Залишити відгук */
  reviewUrl: string;
}

const route = (address: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

export const locations: Location[] = [
  {
    id: 'bykova',
    mapUrl: 'https://share.google/zA935sGCswqAomINV',
    routeUrl: route('вулиця Петра Бикова, 16, Дніпро'),
    reviewUrl: 'https://g.page/r/CV2yqUAJQ90YEAE/review',
  },
  {
    id: 'moliera',
    mapUrl: 'https://share.google/wsravT6X8Zxh237ik',
    routeUrl: route('вулиця Мольєра, 1, Дніпро'),
    reviewUrl: 'https://g.page/r/CUBq-ThwkJYDEAE/review',
  },
];
