import { PhoneCallIcon } from '@phosphor-icons/react';
import { useI18n } from '../../i18n';
import { messengers, phone } from '../../config/site';
import { cx } from '../../lib/utils';
import MessengerIcon from './MessengerIcon';
import { MESSENGER_BTN } from './styles';

/** Головна дія сайту — запис. Телефон (жовта кнопка) + месенджери.
 *  Одна й та сама зв'язка в меню, послугах, FAQ і контактах. */
export default function ContactActions({
  showNumber = false,
  onNavigate,
  className,
}: {
  /** true — на кнопці номер, false — «Зателефонувати» */
  showNumber?: boolean;
  /** напр., закрити мобільне меню після кліку */
  onNavigate?: () => void;
  className?: string;
}) {
  const { t } = useI18n();

  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      <a
        href={phone.href}
        onClick={onNavigate}
        aria-label={t.header.call(phone.display)}
        className="btn-primary h-12 grow px-5 py-0 text-base whitespace-nowrap tabular-nums sm:grow-0"
      >
        <PhoneCallIcon aria-hidden weight="fill" className="size-[1.1rem]" />
        {showNumber ? phone.display : t.common.call}
      </a>
      <div className="grid grow grid-cols-3 gap-2 sm:flex sm:grow-0">
        {messengers.map(({ id, name, href }) => (
          <a
            key={id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onNavigate}
            aria-label={t.messengers[id]}
            className={MESSENGER_BTN}
          >
            <MessengerIcon
              id={id}
              weight="regular"
              className="size-[1.15rem] shrink-0 text-accent-yellow"
            />
            {name}
          </a>
        ))}
      </div>
    </div>
  );
}
