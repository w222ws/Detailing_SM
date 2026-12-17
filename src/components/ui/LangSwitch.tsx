import { GlobeSimpleIcon } from '@phosphor-icons/react';
import { dictionaries, useI18n } from '../../i18n';
import { LANGS, routePath } from '../../lib/routes';
import { useRoute } from '../../lib/route-context';
import { cx } from '../../lib/utils';

/** Одна кнопка: веде на цю ж сторінку іншою мовою. Звичайне посилання —
 *  для людей і для пошуковиків (hreflang). Підпис — поточна мова:
 *  на українській сторінці UA, на російській RU.
 *  Рамка — шар на 1px з-під кнопки, щоб обвід ішов і по зрізаному куту. */
export default function LangSwitch({ className }: { className?: string }) {
  const route = useRoute();
  const { t } = useI18n();
  const target = LANGS.find((l) => l !== route.lang)!;
  const code = (l: string) => (l === 'uk' ? 'UA' : l.toUpperCase());
  const name = dictionaries[target].langSwitch.name;

  return (
    <a
      href={routePath(route, target)}
      hrefLang={target}
      title={`${t.langSwitch.label}: ${name}`}
      aria-label={`${t.langSwitch.label}: ${name}`}
      className={cx(
        'group clip-cut-sm inline-flex bg-border-strong p-px transition-colors duration-200 hover:bg-accent-yellow',
        className,
      )}
    >
      <span className="clip-cut-sm inline-flex h-[2.625rem] items-center gap-2 bg-bg-card px-3.5 font-mono text-xs font-bold tracking-wider text-text-main transition-colors duration-200 group-hover:text-accent-yellow">
        <GlobeSimpleIcon
          aria-hidden
          weight="bold"
          className="size-4 text-accent-yellow"
        />
        {code(route.lang)}
      </span>
    </a>
  );
}
