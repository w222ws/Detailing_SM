import { useEffect, type CSSProperties } from 'react';

/* Поява блоків при скролі — замість JS-бібліотеки анімацій.

   Розмітка: data-reveal на блоці, затримка — style={revealDelay(120)}.
   Список, що з'являється по черзі: data-reveal="stagger" на контейнері
   й data-reveal-item на дітях. Сам рух — у CSS (index.css, «Поява»):
   лише opacity і transform, тобто на відеокарті, без перерахунку макета.

   Важливо: data-reveal — лише на елементах, що є в HTML з самого початку
   (спостерігач шукає їх один раз). Те, що домальовується пізніше, —
   всередині stagger-контейнера або без data-reveal.

   Один IntersectionObserver на всю сторінку. Блок, що вже був на екрані
   до старту JS, показується одразу, без анімації. Поки JS не завантажився
   (або впав) — нічого не ховається: атрибут data-js на <html> ставимо тут. */
export function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.shown = '';
          io.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );

    const els = document.querySelectorAll<HTMLElement>(
      '[data-reveal]:not([data-shown])',
    );
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.dataset.shown = '';
      else io.observe(el);
    }

    document.documentElement.dataset.js = '';
    return () => io.disconnect();
  }, []);
}

export const revealDelay = (ms: number) =>
  ({ '--d': `${ms}ms` }) as CSSProperties;
