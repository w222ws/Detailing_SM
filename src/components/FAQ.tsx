import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import { ArrowDownIcon, PlusIcon } from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { revealDelay } from '../lib/reveal';
import { cx, pad2 } from '../lib/utils';
import SectionHeading from './ui/SectionHeading';

/* Ті самі питання йдуть у FAQPage-розмітку (src/seo/head.ts) —
   сторінка й структуровані дані завжди збігаються.
   Видно перші VISIBLE, решта плавно виїжджає за кнопкою «Ще N питань».
   Сховані питання все одно є в HTML, тож пошуковик їх бачить. */

const VISIBLE = 5;

function FaqRow({
  index,
  question,
  answer,
  open,
  onToggle,
  buttonRef,
  className,
  style,
}: {
  index: number;
  question: string;
  answer: string;
  open: boolean;
  onToggle: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
  className?: string;
  style?: CSSProperties;
}) {
  const panelId = useId();

  return (
    <li
      data-open={open ? '' : undefined}
      style={style}
      className={cx('group/row relative', className)}
    >
      <span
        aria-hidden
        className={cx(
          'absolute inset-y-0 -left-px w-0.5 bg-accent-yellow transition-opacity duration-300',
          open ? 'opacity-100' : 'opacity-0',
        )}
      />
      <h3 className="font-display text-xl text-text-main uppercase sm:text-2xl">
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-baseline justify-between gap-x-4 py-5 pl-4 text-left uppercase outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-yellow sm:gap-x-6 sm:pl-6"
        >
          <span className="flex items-baseline gap-3">
            <span
              className={cx(
                'font-mono text-xs font-bold tabular-nums transition-colors sm:text-sm',
                open
                  ? 'text-accent-yellow'
                  : 'text-text-dim group-hover/row:text-accent-yellow',
              )}
            >
              {pad2(index + 1)}
            </span>
            <span
              className={cx(
                'transition-colors duration-200',
                open
                  ? 'text-accent-yellow'
                  : 'text-text-main group-hover/row:text-accent-yellow',
              )}
            >
              {question}
            </span>
          </span>

          <PlusIcon
            aria-hidden
            weight="bold"
            className={cx(
              'size-5 shrink-0 self-center text-accent-yellow transition-transform duration-300 sm:size-6',
              open && 'rotate-45',
            )}
          />
        </button>
      </h3>

      <div
        id={panelId}
        className={cx('accordion-panel', open && 'accordion-open')}
      >
        <div>
          <div className="faq-answer pr-4 pb-6 pl-11 sm:pl-14">
            <p className="max-w-2xl text-sm leading-relaxed text-text-muted sm:text-base">
              {answer}
            </p>
          </div>
        </div>
      </div>
    </li>
  );
}

function FAQ() {
  const { t } = useI18n();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [showAll, setShowAll] = useState(false);
  const firstExtra = useRef<HTMLButtonElement>(null);
  const [title, accent] = t.faq.heading;
  const items = t.faq.items;
  const extra = items.length - VISIBLE;

  /* Розкрили решту — фокус на першому новому питанні, а не «в нікуди».
     preventScroll — сторінка не смикається, панель ще виїжджає. */
  useEffect(() => {
    if (showAll) firstExtra.current?.focus({ preventScroll: true });
  }, [showAll]);

  const row = (
    item: (typeof items)[number],
    index: number,
    extraProps?: { className: string; style: CSSProperties },
  ) => (
    <FaqRow
      {...extraProps}
      key={index}
      index={index}
      question={item.q}
      answer={item.a}
      buttonRef={index === VISIBLE ? firstExtra : undefined}
      open={openIndex === index}
      onToggle={() =>
        setOpenIndex((current) => (current === index ? null : index))
      }
    />
  );

  return (
    <section id="faq" className="relative bg-bg-main py-16 sm:py-20 lg:py-28">
      <div className="container-site">
        <SectionHeading title={title} accent={accent} intro={t.faq.intro} />

        <div
          data-reveal
          style={revealDelay(100)}
          className="mt-10 max-w-4xl sm:mt-14"
        >
          <ul className="flex flex-col divide-y divide-border-subtle border-t border-border-subtle">
            {items.slice(0, VISIBLE).map((item, index) => row(item, index))}
          </ul>

          {/* Решта питань виїжджає (висота 0fr → 1fr) і з'являється по черзі */}
          {extra > 0 && (
            <div
              inert={!showAll}
              className={cx('accordion-panel', showAll && 'accordion-open')}
            >
              <div>
                <ul className="flex flex-col divide-y divide-border-subtle border-t border-border-subtle">
                  {items.slice(VISIBLE).map((item, i) =>
                    row(item, VISIBLE + i, {
                      style: {
                        transitionDelay: showAll ? `${120 + i * 60}ms` : '0ms',
                      },
                      className: cx(
                        'transition-[opacity,translate] duration-500 ease-out',
                        showAll
                          ? 'translate-y-0 opacity-100'
                          : '-translate-y-2 opacity-0',
                      ),
                    }),
                  )}
                </ul>
              </div>
            </div>
          )}

          <div className="flex flex-col items-start gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-between">
            {extra > 0 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                className="group clip-cut-sm inline-flex bg-border-strong p-px transition-colors duration-200 hover:bg-accent-yellow"
              >
                <span className="clip-cut-sm inline-flex h-12 items-center gap-2.5 bg-bg-main px-5 font-ui text-xs text-text-main transition-colors duration-200 group-hover:text-accent-yellow">
                  <PlusIcon
                    aria-hidden
                    weight="bold"
                    className={cx(
                      'size-4 text-accent-yellow transition-[rotate] duration-300',
                      showAll && 'rotate-45',
                    )}
                  />
                  {showAll ? t.faq.less : t.faq.more(extra)}
                </span>
              </button>
            )}
            <a
              href="#contacts"
              className="group inline-flex min-h-11 items-center gap-2 text-sm text-text-muted transition-colors hover:text-accent-yellow"
            >
              {t.faq.askLink}
              <ArrowDownIcon
                aria-hidden
                weight="bold"
                className="size-4 text-accent-yellow transition-transform group-hover:translate-y-0.5"
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FAQ;
