// npm run og — картинки бренду в public/:
//   • og/<сторінка>-<мова>.jpg — прев'ю посилання в Telegram, Viber,
//     WhatsApp, Facebook, Google (1200×630): фото + назва + ціна + телефон;
//   • favicon.svg / favicon.ico (16+32+48) — іконка вкладки й Google;
//   • apple-touch-icon.png, icon-192/512.png, icon-maskable-512.png —
//     іконка на головному екрані телефона (site.webmanifest).
//
// Тексти й ціни беруться з тих самих словників, що й сайт (їх пише
// prerender у node_modules/.cache/og-cards.json), тому порядок такий:
//   npm run build && npm run og
//
// Малює звичайний Chrome без вікна (через DevTools-протокол, без
// залежностей). Шлях до Chrome — сам або зі змінної CHROME_PATH.

import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve('.');
const PUBLIC = path.join(ROOT, 'public');
const CACHE = path.join(ROOT, 'node_modules/.cache/og');
const CARDS = path.join(ROOT, 'node_modules/.cache/og-cards.json');

const BG = '#07070a';
const ACCENT = '#fff500';
const TEXT = '#f4f5f8';

const fileUrl = (p) => pathToFileURL(path.join(ROOT, p)).href;
const MARK = 'scripts/brand/sm-mark.svg'; // знак SM (вектор), 1240×820
const LOGO = 'src/assets/logo.avif'; // SM + DETAILING, як у шапці
const PHOTO = (key) =>
  key === 'home' ? 'scripts/brand/og-home.jpg' : `src/assets/services/${key}.avif`;

/* ---------- Chrome через DevTools-протокол ---------- */

function findChrome() {
  const list = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(os.homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  const found = list.find((p) => existsSync(p));
  if (!found) throw new Error('Chrome не знайдено — вкажіть CHROME_PATH');
  return found;
}

async function launch() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'og-chrome-'));
  const proc = spawn(findChrome(), [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    '--allow-file-access-from-files',
    'about:blank',
  ]);
  const wsUrl = await new Promise((resolve, reject) => {
    proc.stderr.on('data', (d) => {
      const m = String(d).match(/ws:\/\/\S+/);
      if (m) resolve(m[0]);
    });
    proc.on('exit', () => reject(new Error('Chrome не запустився')));
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    const p = m.id && pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.error) p.reject(new Error(m.error.message));
    else p.resolve(m.result);
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page('Page.enable');

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /** HTML → картинка: чекаємо шрифти, картинки й підгонку тексту (__ready) */
  async function shot(html, { width, height, format = 'png', quality }) {
    await fs.mkdir(CACHE, { recursive: true });
    const file = path.join(CACHE, 'page.html');
    await fs.writeFile(file, html);
    await page('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await page('Emulation.setDefaultBackgroundColorOverride', {
      color: { r: 0, g: 0, b: 0, a: 0 },
    });
    await page('Page.navigate', { url: `${pathToFileURL(file).href}?${seq}` });
    for (let i = 0; i < 200; i++) {
      await sleep(50);
      const { result } = await page('Runtime.evaluate', {
        expression: 'window.__ready === true',
        returnByValue: true,
      });
      if (result.value) break;
      if (i === 199) throw new Error('сторінка не дочекалась шрифтів/картинок');
    }
    const { data } = await page('Page.captureScreenshot', {
      format,
      ...(quality && { quality }),
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    return Buffer.from(data, 'base64');
  }

  return {
    shot,
    close: async () => {
      ws.close();
      proc.kill();
      await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
    },
  };
}

/* ---------- шаблони ---------- */

/** Ті самі шрифти, що й на сайті (src/fonts.css → public/fonts) */
const FONTS = `<style>${(
  await fs.readFile(path.join(ROOT, 'src/fonts.css'), 'utf8')
).replaceAll("url('/fonts/", `url('${pathToFileURL(path.join(PUBLIC, 'fonts')).href}/`)}</style>`;

/** Чекаємо шрифти й картинки, потім підганяємо заголовок, потім __ready */
const READY = `<script>
addEventListener('load', async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  const h = document.querySelector('h1'), c = document.querySelector('.c');
  if (h) {
    let fs = parseFloat(getComputedStyle(h).fontSize);
    while (fs > 56 && (h.scrollWidth > h.clientWidth || c.scrollHeight > c.clientHeight)) {
      fs -= 2; h.style.fontSize = fs + 'px';
    }
  }
  window.__ready = true;
});
</script>`;

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function cardHtml(card) {
  const title = card.title
    .map((l) => `<span class="${l.accent ? 'a' : ''}">${esc(l.text)}</span>`)
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1200px;height:630px;overflow:hidden;background:${BG}}
.photo{position:absolute;top:0;right:0;width:760px;height:630px;object-fit:cover}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,${BG} 0%,${BG} 38%,rgba(7,7,10,.82) 50%,rgba(7,7,10,.25) 70%,rgba(7,7,10,0) 85%)}
.shade2{position:absolute;inset:0;background:linear-gradient(0deg,rgba(7,7,10,.55) 0%,rgba(7,7,10,0) 35%)}
.bar{position:absolute;left:0;top:0;bottom:0;width:10px;background:${ACCENT}}
.c{position:absolute;left:72px;top:52px;bottom:52px;width:620px;display:flex;flex-direction:column}
.logo{height:64px;width:auto;align-self:flex-start}
.mid{margin:auto 0;padding:20px 0}
.eyebrow{font:500 19px 'JetBrains Mono',monospace;color:${ACCENT};text-transform:uppercase;letter-spacing:.06em}
h1{font-family:'Sofia Sans Extra Condensed',sans-serif;font-weight:900;font-size:112px;line-height:.9;text-transform:uppercase;color:${TEXT};margin-top:14px;width:620px}
h1 span{display:block;white-space:nowrap}
h1 .a{color:${ACCENT}}
.price{font:900 60px/1 'Sofia Sans Extra Condensed',sans-serif;color:${ACCENT};margin-top:18px;text-transform:lowercase}
.sub{font:400 24px/1.38 'Onest',sans-serif;color:rgba(244,245,248,.8);margin-top:16px;max-width:540px}
.foot{display:flex;align-items:baseline;gap:22px;margin-top:8px}
.phone{font:600 28px 'Onest',sans-serif;color:${TEXT}}
.site{font:500 18px 'JetBrains Mono',monospace;color:rgba(244,245,248,.5)}
</style></head><body>
<img class="photo" src="${fileUrl(PHOTO(card.photo))}">
<div class="shade"></div><div class="shade2"></div><div class="bar"></div>
<div class="c">
  <img class="logo" src="${fileUrl(LOGO)}">
  <div class="mid">
    <div class="eyebrow">${esc(card.eyebrow)}</div>
    <h1>${title}</h1>
    ${card.price ? `<div class="price">${esc(card.price)}</div>` : ''}
    <div class="sub">${esc(card.sub)}</div>
  </div>
  <div class="foot"><span class="phone">${esc(card.phone)}</span><span class="site">${esc(card.site)}</span></div>
</div>
${READY}</body></html>`;
}

/** Іконка: знак SM на чорному. round — заокруглений квадрат (вкладка,
 *  Google), інакше — на весь квадрат (iOS/Android самі обріжуть). */
function iconHtml(size, { round, scale }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0}html,body{width:${size}px;height:${size}px;background:transparent;overflow:hidden}
.b{width:${size}px;height:${size}px;background:${BG};border-radius:${round ? '22%' : '0'};display:grid;place-items:center}
img{width:${scale * 100}%;height:auto}
</style></head><body><div class="b"><img src="${fileUrl(MARK)}"></div>
<script>addEventListener('load',async()=>{await Promise.all([...document.images].map(i=>i.decode()));window.__ready=true})</script>
</body></html>`;
}

/** ICO з PNG усередині (так уміють усі сучасні браузери) */
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, data }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o);
    head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8);
    head.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.data)]);
}

/* ---------- збірка ---------- */

if (!existsSync(CARDS)) {
  console.error('Немає даних для прев\'ю — спершу npm run build');
  process.exit(1);
}
const cards = JSON.parse(await fs.readFile(CARDS, 'utf8'));
const chrome = await launch();

try {
  await fs.mkdir(path.join(PUBLIC, 'og'), { recursive: true });
  for (const card of cards) {
    const jpg = await chrome.shot(cardHtml(card), {
      width: 1200,
      height: 630,
      format: 'jpeg',
      quality: 76,
    });
    await fs.writeFile(path.join(PUBLIC, 'og', `${card.file}.jpg`), jpg);
    console.log(`[og] og/${card.file}.jpg — ${(jpg.length / 1024).toFixed(0)} KB`);
  }

  const icon = (size, opts) =>
    chrome.shot(iconHtml(size, opts), { width: size, height: size });
  const round = { round: true, scale: 0.78 };
  const out = {
    'icon-192.png': await icon(192, round),
    'icon-512.png': await icon(512, round),
    'apple-touch-icon.png': await icon(180, { round: false, scale: 0.66 }),
    'icon-maskable-512.png': await icon(512, { round: false, scale: 0.56 }),
  };
  const icoParts = [];
  for (const size of [16, 32, 48])
    icoParts.push({ size, data: await icon(size, round) });
  out['favicon.ico'] = ico(icoParts);
  for (const [name, data] of Object.entries(out)) {
    await fs.writeFile(path.join(PUBLIC, name), data);
    console.log(`[og] ${name}`);
  }

  // SVG-іконка вкладки: той самий заокруглений квадрат і векторний знак
  const svg = await fs.readFile(path.join(ROOT, MARK), 'utf8');
  const d = svg.match(/ d="([^"]+)"/)[1];
  const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const k = (64 * 0.78) / vw;
  const tx = ((64 - vw * k) / 2 - vx * k).toFixed(2);
  const ty = ((64 - vh * k) / 2 - vy * k).toFixed(2);
  await fs.writeFile(
    path.join(PUBLIC, 'favicon.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${BG}"/><path fill="${ACCENT}" fill-rule="evenodd" transform="translate(${tx} ${ty}) scale(${k.toFixed(5)})" d="${d}"/></svg>\n`,
  );
  console.log('[og] favicon.svg');
} finally {
  await chrome.close();
}
