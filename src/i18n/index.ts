import { createContext, useContext } from 'react';
import type { Lang } from '../lib/routes';
import { uk, type Dict } from './uk';
import { ru } from './ru';

export type { Dict };

export const dictionaries: Record<Lang, Dict> = { uk, ru };

interface I18n {
  lang: Lang;
  t: Dict;
}

/** Стабільні об'єкти на кожну мову — провайдер не перерендерює дерево. */
export const i18nValues: Record<Lang, I18n> = {
  uk: { lang: 'uk', t: uk },
  ru: { lang: 'ru', t: ru },
};

export const I18nContext = createContext<I18n>(i18nValues.uk);

export const useI18n = () => useContext(I18nContext);
