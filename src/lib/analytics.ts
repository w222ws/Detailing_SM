/* Аналітика: GA4 + Microsoft Clarity. Лише в браузері, у продакшені.
   Скрипти вантажаться після першої взаємодії (або через 4 с), щоб не
   гальмувати перший екран і Core Web Vitals.
   Порожній ID — відповідний сервіс не підключається.

   Події (GA4): click_phone, click_telegram, click_whatsapp, click_instagram
   — одним обробником на документі, тож нові кнопки рахуються самі. */

import { ANALYTICS } from '../config/site';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

const EVENTS: Array<[test: (href: string) => boolean, name: string]> = [
  [(h) => h.startsWith('tel:'), 'click_phone'],
  [(h) => h.includes('t.me/'), 'click_telegram'],
  [(h) => h.includes('wa.me/'), 'click_whatsapp'],
  [(h) => h.includes('instagram.com/'), 'click_instagram'],
];

function addScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function loadScripts() {
  const { ga4, clarity } = ANALYTICS;

  if (ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4);
    addScript(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
  }

  if (clarity) addScript(`https://www.clarity.ms/tag/${clarity}`);
}

function trackClicks() {
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element).closest?.('a');
      const href = a?.getAttribute('href');
      if (!href) return;
      const hit = EVENTS.find(([test]) => test(href));
      if (!hit) return;
      const [, name] = hit;
      window.gtag?.('event', name, {
        page_path: location.pathname,
        link_url: href,
      });
      window.clarity?.('event', name);
    },
    true,
  );
}

export function initAnalytics() {
  if (!import.meta.env.PROD || (!ANALYTICS.ga4 && !ANALYTICS.clarity)) return;

  trackClicks();

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    loadScripts();
  };
  for (const ev of ['pointerdown', 'keydown', 'scroll', 'touchstart']) {
    window.addEventListener(ev, start, { once: true, passive: true });
  }
  window.setTimeout(start, 4000);
}
