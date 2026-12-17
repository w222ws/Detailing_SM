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
