import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { parsePath, routeFromDataset } from './lib/routes';
import { initAnalytics } from './lib/analytics';

const root = document.getElementById('root')!;
const prerendered = routeFromDataset(root.dataset);

// У продакшені HTML уже відрендерений (prerender) — підхоплюємо його.
// Маршрут беремо з data-атрибутів, а не з URL: 404.html віддається
// на будь-якій адресі, і рендер має збігтися з тим, що в HTML.
if (prerendered) {
  hydrateRoot(
    root,
    <StrictMode>
      <App route={prerendered} />
    </StrictMode>,
  );
} else {
  // vite dev — пререндеру немає
  createRoot(root).render(
    <StrictMode>
      <App route={parsePath(window.location.pathname)} />
    </StrictMode>,
  );
}

initAnalytics();
