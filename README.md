# Detailing SM — сайт студії

Лендинг sm-detailing.com.ua. React 19 + Vite + Tailwind 4, статична генерація, хостинг Netlify.

## Команди

```sh
npm run dev        # локально, http://localhost:5173 (і /ru/)
npm run build      # продакшн-збірка в dist/ з пререндером усіх сторінок
npm run preview    # перегляд dist/
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm run format     # Prettier
```

## Як влаштовано

- **Мови.** Українська — основна (`/`), російська — `/ru/`. Усі тексти лежать у
  `src/i18n/uk.ts` і `src/i18n/ru.ts`. Тип словника береться з `uk.ts`, тому
  пропущений у `ru.ts` ключ — помилка компіляції. У компонентах:
  `const { t } = useI18n()`.
- **Дані без мови** (телефон, месенджери, ціни, адреси на картах) — `src/config/`.
- **Сторінки** — `src/lib/routes.ts`: головна `/`, сторінка кожної послуги
  `/<slug>/` (slug — у `src/config/services.ts`), `/review/` (QR для відгуків),
  те саме з `/ru/`, і `404.html`.
- **Сторінки послуг** — тексти в `src/i18n/service-pages.uk.ts` /
  `service-pages.ru.ts`, фото — один файл на послугу `src/assets/services/<id>.avif`
  (wash, interior, polish, technical, ceramic, graphene, ppf, antichrome;
  1200×900). Просто замініть файл з тією ж назвою.
- **Пререндер.** `npm run build` збирає клієнт, потім SSR-бандл
  (`src/entry-server.tsx`), і `scripts/prerender.mjs` пише готовий HTML кожної
  сторінки та `sitemap.xml`. Браузер підхоплює HTML через `hydrateRoot`.
- **SEO** — `src/seo/head.ts`: title, description, canonical, hreflang,
  Open Graph і JSON-LD (організація, обидві студії, послуги з цінами, FAQ;
  на сторінках послуг — Service, BreadcrumbList і FAQ)
  генеруються зі словників, тож розмітка завжди збігається з текстом на сторінці.
- **Фото робіт** — просто покласти файл у `src/assets/works/`. Пара з `before`
  і `after` у назві йде в повзунок ДО/ПІСЛЯ.

## Додати нову мову

1. `src/i18n/<lang>.ts` за зразком `ru.ts`, підключити в `src/i18n/index.ts`.
2. Додати код у `LANGS` (`src/lib/routes.ts`) і в `HREFLANG` / `OG_LOCALE`
   (`src/seo/head.ts`), назву мови — у `langSwitch.name` словника,
   тексти сторінок послуг — `src/i18n/service-pages.<lang>.ts`.

## Відео на головній

Перший екран головної — відео по колу без звуку (`public/video/`),
до його старту показується перший кадр (`src/assets/hero-bg*.avif`).

- **Комп'ютер** — `hero-desktop.mp4`, 16:9 на весь екран (~2,5 МБ).
- **Телефон** — `hero-mobile.mp4`, 4:5 зверху екрана, під ним текст
  (~1,1 МБ). Вирізаний з того ж горизонтального ролика: для кожного
  кадру окремо — там, де дія.

Шляхи — у `HERO_VIDEO` (`src/config/site.ts`); порожньо — лише фото.

Ролик: 10–12 с, плавний рух, без тексту й логотипів у кадрі. Стиснення
(ffmpeg): H.264, `-an -crf 24..26 -preset veryslow -pix_fmt yuv420p
-movflags +faststart`; для телефона перед цим `crop=576:720:X:0`
(X — де в кадрі головне). Вихідники — у `video-src/` (не в git).

Відео вмикається після завантаження сторінки (на швидкість і SEO не
впливає), не вантажиться в режимі економії трафіку й при вимкнених
анімаціях і стає на паузу, коли екран прокрутили.

## Прев'ю посилань та іконки

`npm run build && npm run og` — перемальовує картинки в `public/`:

- `og/<сторінка>-<мова>.jpg` — прев'ю, коли посилання кидають у Telegram,
  Viber, WhatsApp, Facebook: фото послуги, назва, ціна, телефон. Своє для
  кожної сторінки й мови; тексти й ціни — з тих самих словників, що й сайт.
- `favicon.ico` / `favicon.svg` — вкладка браузера й пошук Google;
  `apple-touch-icon.png`, `icon-*.png` + `site.webmanifest` — іконка на
  головному екрані телефона.

Запускати після зміни цін, назв послуг чи фото. Потрібен встановлений
Chrome (або шлях у `CHROME_PATH`). Джерела — `scripts/brand/`: знак SM
(вектор) і кадр для прев'ю головної.

Перевірити прев'ю після деплою: Telegram — бот @WebpageBot (оновлює кеш),
Facebook/WhatsApp — developers.facebook.com/tools/debug.

