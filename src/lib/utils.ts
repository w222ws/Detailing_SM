export const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(' ');

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** 8000 → «8 000». Вручну, а не toLocaleString: результат має збігатися
 *  на сервері (Node) і в браузері, інакше гідратація розійдеться. */
export const groupThousands = (n: number) =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
