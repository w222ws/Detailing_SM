import { createContext, useContext } from 'react';
import type { Route } from './routes';

/** Поточний маршрут — щоб шапка й перемикач мов знали, де вони. */
export const RouteContext = createContext<Route>({ lang: 'uk', page: 'home' });

export const useRoute = () => useContext(RouteContext);
