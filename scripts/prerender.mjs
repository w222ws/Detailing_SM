// scripts/prerender.mjs
// -----------------------------------------------------------------------------
// Запускається автоматично після `vite build` (через "postbuild" у package.json).
//
// ЩО РОБИТЬ: піднімає локальний сервер з папки dist/, відкриває сайт у
// headless-браузері, чекає доки React домалює контент, і зберігає готовий
// HTML назад у dist/index.html.
//
// НАВІЩО: боти, які не виконують JavaScript (GPTBot, ClaudeBot, PerplexityBot
// та багато інших) бачать тільки те, що є в HTML. Без пререндеру вони бачать
// порожній <div id="root"></div>. Після пререндеру — весь контент сайту.
//
// ДЛЯ ВІДВІДУВАЧІВ нічого не змінюється: прелоадер зберігається і перекриває
// момент, коли React перемальовує сторінку. Анімації працюють як раніше.
// -----------------------------------------------------------------------------

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import handler from 'serve-handler';

const DIST = path.resolve('./dist');
const PORT = 4173;

// Маршрути для пререндеру. Зараз лендинг один.
// Додаси сторінки /ppf, /keramika — просто допиши їх сюди.
const ROUTES = ['/'];

const INDEX = path.join(DIST, 'index.html');

if (!fs.existsSync(INDEX)) {
  console.error(
    '[prerender] dist/index.html не знайдено. Спочатку `vite build`.',
  );
  process.exit(1);
}

// Зберігаємо оригінальну розмітку прелоадера — повернемо її у фінальний HTML.
// Вирізаємо блок з підрахунком вкладеності <div>, щоб не обрізати його посередині.
function extractDivBlock(html, startMarker) {
  const start = html.indexOf(startMarker);
  if (start === -1) return null;

  const tagRe = /<(\/?)div\b[^>]*?(\/?)>/gi;
  tagRe.lastIndex = start;

  let depth = 0;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    const isClosing = m[1] === '/';
    const isSelfClosing = m[2] === '/';
    if (isSelfClosing) continue;
    depth += isClosing ? -1 : 1;
    if (depth === 0) return html.slice(start, m.index + m[0].length);
  }
  return null;
}

const originalHtml = fs.readFileSync(INDEX, 'utf8');
const PRELOADER_HTML = extractDivBlock(originalHtml, '<div id="preloader"');
if (!PRELOADER_HTML) {
  console.warn(
    '[prerender] попередження: блок #preloader не знайдено в index.html',
  );
} else if (!PRELOADER_HTML.includes('pl-ring')) {
  console.warn('[prerender] попередження: блок #preloader виглядає неповним');
}

// --- Браузер: пробуємо puppeteer, якщо немає — playwright ---------------------
async function launchBrowser() {
  const args = ['--no-sandbox', '--disable-setuid-sandbox'];
  try {
    const { default: puppeteer } = await import('puppeteer');
    console.log('[prerender] браузер: puppeteer');
    return await puppeteer.launch({ args });
  } catch {
    try {
      const { chromium } = await import('playwright');
      console.log('[prerender] браузер: playwright');
      return await chromium.launch({ args });
    } catch {
      console.error(
        '\n[prerender] Не знайдено ні puppeteer, ні playwright.\n' +
          '            Встанови командою:  npm install -D puppeteer\n',
      );
      process.exit(1);
    }
  }
}

// --- Локальний сервер для dist/ ----------------------------------------------
const server = http.createServer((req, res) =>
  handler(req, res, {
    public: DIST,
    cleanUrls: false,
    rewrites: [{ source: '**', destination: '/index.html' }],
  }),
);

await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(PORT, resolve);
});
console.log(`[prerender] сервер dist/ на http://localhost:${PORT}`);

const browser = await launchBrowser();
let failed = false;

try {
  for (const route of ROUTES) {
    const page = await browser.newPage();

    // viewport: у playwright і puppeteer різні назви методу
    if (typeof page.setViewportSize === 'function') {
      await page.setViewportSize({ width: 1366, height: 900 });
    } else {
      await page.setViewport({ width: 1366, height: 900 });
    }

    const url = `http://localhost:${PORT}${route}`;
    console.log(`[prerender] → ${url}`);

    // puppeteer: 'networkidle0', playwright: 'networkidle'
    await page
      .goto(url, { waitUntil: 'networkidle0', timeout: 60000 })
      .catch(() =>
        page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }),
      );

    // Чекаємо, доки React домалює контент усередині #root
    await page
      .waitForFunction(
        () => {
          const root = document.getElementById('root');
          return root && root.innerHTML.trim().length > 2000;
        },
        { timeout: 30000 },
      )
      .catch(() =>
        console.warn('[prerender] попередження: #root заповнився не повністю'),
      );

    // Даємо шрифтам і анімаціям осісти
    await new Promise((r) => setTimeout(r, 1500));

    let html = await page.content();

    // --- Повертаємо прелоадер у вихідний стан --------------------------------
    // Він потрібен, щоб перекрити момент, коли React перемальовує #root.
    // Без нього відвідувач побачить коротке мерехтіння.
    if (/<html[^>]*\sclass="/.test(html)) {
      html = html.replace(/<html([^>]*?)\sclass="([^"]*)"/, (m, attrs, cls) =>
        cls.split(/\s+/).includes('is-loading')
          ? m
          : `<html${attrs} class="${`${cls} is-loading`.trim()}"`,
      );
    } else {
      html = html.replace(/<html([^>]*?)>/, '<html$1 class="is-loading">');
    }

    if (PRELOADER_HTML) {
      if (html.includes('id="preloader"')) {
        // прелоадер лишився, але міг отримати клас is-done — знімаємо його
        html = html.replace(
          /(<div id="preloader"[^>]*class=")([^"]*?)is-done\s*/,
          '$1$2',
        );
      } else {
        // прелоадер видалив інлайн-скрипт — вставляємо назад перед #root
        html = html.replace(
          /<div id="root">/,
          `${PRELOADER_HTML}\n    <div id="root">`,
        );
      }
    }

    // --- Перевірки -----------------------------------------------------------
    const sizeKb = Buffer.byteLength(html, 'utf8') / 1024;
    const openDivs = (html.match(/<div\b[^>]*>/gi) || []).length;
    const closeDivs = (html.match(/<\/div>/gi) || []).length;

    const checks = [
      ['контент у #root', /<div id="root">\s*<\w/.test(html)],
      [
        'прелоадер повний',
        /id="preloader"/.test(html) && html.includes('pl-ring'),
      ],
      ['клас is-loading', /<html[^>]*is-loading/.test(html)],
      ['телефон у HTML', html.includes('362-48-45')],
      [`баланс <div> (${openDivs}/${closeDivs})`, openDivs === closeDivs],
    ];
    for (const [label, ok] of checks) {
      console.log(`[prerender]   ${ok ? '✓' : '✗'} ${label}`);
      if (!ok) failed = true;
    }

    const outPath =
      route === '/'
        ? INDEX
        : path.join(DIST, route.replace(/^\//, ''), 'index.html');

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf8');
    console.log(
      `[prerender] ✓ ${path.relative(process.cwd(), outPath)} — ${sizeKb.toFixed(1)} KB`,
    );

    await page.close();
  }
} catch (err) {
  console.error('[prerender] помилка:', err.message);
  failed = true;
} finally {
  await browser.close();
  server.close();
}

if (failed) {
  console.error(
    '\n[prerender] ЗАВЕРШЕНО З ПОМИЛКАМИ — перевір dist/index.html\n',
  );
  process.exit(1);
}
console.log('[prerender] готово ✓');
