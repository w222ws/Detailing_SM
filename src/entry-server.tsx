/* Збірка статичних сторінок: scripts/prerender.mjs викликає render() для
   кожного маршруту з STATIC_PAGES і вставляє результат у dist/index.html. */

import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import type { Route } from './lib/routes';
import { renderHead } from './seo/head';

export { STATIC_PAGES } from './lib/routes';
export { renderSitemap, ogCards } from './seo/head';

export function render(route: Route) {
  return {
    head: renderHead(route),
    html: renderToString(
      <StrictMode>
        <App route={route} />
      </StrictMode>,
    ),
  };
}
