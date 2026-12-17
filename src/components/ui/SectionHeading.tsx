import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';

/** Заголовок секції — однаковий на всьому сайті: зліва, той самий розмір,
 *  друге слово жовте, під ним короткий підзаголовок. */
export default function SectionHeading({
  title,
  accent,
  intro,
  id,
  as: Tag = 'h2',
  className,
  children,
}: {
  title: string;
  accent?: string;
  intro?: string;
  id?: string;
  as?: 'h1' | 'h2';
  className?: string;
  /** Додатковий вміст праворуч від заголовка (стрілки тощо) */
  children?: ReactNode;
}) {
  return (
    <div
      data-reveal
      className={cx(
        'flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="max-w-2xl">
        <Tag
          id={id}
          className="font-display text-[2.6rem] leading-[0.95] text-text-main uppercase sm:text-5xl lg:text-6xl"
        >
          {title}
          {accent && (
            <>
              {' '}
              <span className="text-accent-yellow">{accent}</span>
            </>
          )}
        </Tag>
        {intro && (
          <p className="mt-4 max-w-md text-sm text-text-muted sm:text-base">
            {intro}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
