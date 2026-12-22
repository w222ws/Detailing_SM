// Статична генерація сторінок після `vite build`.
//
// 1. `vite build` збирає клієнт у dist/ (dist/index.html — шаблон).
// 2. `vite build --ssr` збирає src/entry-server.tsx у .ssr/.
// 3. Цей скрипт рендерить кожен маршрут із STATIC_PAGES у готовий HTML
//    (контент + <head> з meta, hreflang, JSON-LD) і пише sitemap.xml.
//
// Пошуковики й боти без JS отримують повну сторінку, а браузер
// підхоплює її через hydrateRoot без перемальовування.

import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = path.resolve('dist');
const SSR_DIR = path.resolve('.ssr');

const template = await fs.readFile(path.join(DIST, 'index.html'), 'utf8');
const { render, renderSitemap, ogCards, STATIC_PAGES } = await import(
  pathToFileURL(path.join(SSR_DIR, 'entry-server.js')).href
);

const fill = (html, marker, value) => {
  if (!html.includes(marker)) throw new Error(`шаблон без ${marker}`);
  return html.replace(marker, () => value);
};

for (const { route, file } of STATIC_PAGES) {
  const { head, html } = render(route);

  let page = fill(template, '<html lang="uk">', `<html lang="${route.lang}">`);
  page = fill(page, '<!--app-head-->', head);
  page = fill(
    page,
    '<div id="root"><!--app-html--></div>',
    `<div id="root" data-lang="${route.lang}" data-page="${route.page}"${route.service ? ` data-service="${route.service}"` : ''}>${html}</div>`,
  );

  const out = path.join(DIST, file);
  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(out, page);
  console.log(`[prerender] ${file} — ${(page.length / 1024).toFixed(1)} KB`);
}

const today = new Date().toISOString().slice(0, 10);
await fs.writeFile(path.join(DIST, 'sitemap.xml'), renderSitemap(today));
console.log('[prerender] sitemap.xml');

// дані для картинок-прев'ю: їх малює `npm run og` (scripts/og.mjs)
await fs.mkdir('node_modules/.cache', { recursive: true });
await fs.writeFile(
  'node_modules/.cache/og-cards.json',
  JSON.stringify(ogCards(), null, 2),
);

await fs.rm(SSR_DIR, { recursive: true, force: true });
