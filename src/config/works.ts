/* Фото робіт: усе з src/assets/works. Файли з «before» / «after» у назві —
   пара для повзунка ДО/ПІСЛЯ, решта — галерея в порядку імен. */

const files = import.meta.glob<string>(
  '../assets/works/*.{avif,webp,jpg,jpeg,png}',
  { eager: true, import: 'default' },
);

const entries = Object.entries(files)
  .map(([path, url]) => ({
    name: (path.split('/').pop() ?? '').toLowerCase(),
    url,
  }))
  .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

const before = entries.find((e) => e.name.includes('before'));
const after = entries.find((e) => e.name.includes('after'));

export const compare =
  before && after ? { before: before.url, after: after.url } : null;

export const gallery: string[] = entries
  .filter((e) => e !== before && e !== after)
  .map((e) => e.url);
