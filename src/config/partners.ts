import gTech from '../assets/partners/g-tech.avif';
import clifDesigns from '../assets/partners/clif-designs.png';
import stekUkraine from '../assets/partners/stek-ukraine.png';
import ultimateCarCare from '../assets/partners/ultimate-car-care-system.png';
import certificateImg from '../assets/partners/sert.avif';

/* Блок «Партнери та сертифікація»: фото сертифікатів у студії,
   а лого партнерів — наліпки на тлі, які можна хапати й кидати.

   Фото — src/assets/partners/sert.avif (заміни файл з тією ж назвою;
   якщо зміняться пропорції — онови CERTIFICATE_SIZE).
   Лого мають бути білими на прозорому тлі: на світлих наліпках
   їх автоматично перефарбовано в чорний. */

export type StickerShape = 'hex' | 'pill' | 'tag' | 'ribbon';
export type StickerTone = 'yellow' | 'dark' | 'light';

export interface Partner {
  name: string;
  logo: string;
  /** ширина / висота файлу лого */
  ratio: number;
  sticker: {
    shape: StickerShape;
    tone: StickerTone;
    /** де спочатку стоїть центр наліпки в її «купці», % ширини / висоти */
    x: number;
    y: number;
    /** нахил, градуси */
    rotate: number;
  };
}

export const partners: Partner[] = [
  {
    name: 'G-Tech Detailing',
    logo: gTech,
    ratio: 300 / 118,
    sticker: { shape: 'hex', tone: 'yellow', x: 12, y: 42, rotate: -10 },
  },
  {
    name: 'STEK Ukraine',
    logo: stekUkraine,
    ratio: 370 / 59,
    sticker: { shape: 'pill', tone: 'dark', x: 52, y: 20, rotate: 6 },
  },
  {
    name: 'Ultimate Car Care',
    logo: ultimateCarCare,
    ratio: 1280 / 206,
    sticker: { shape: 'tag', tone: 'light', x: 80, y: 58, rotate: -6 },
  },
  {
    name: 'Clif Designs',
    logo: clifDesigns,
    ratio: 549 / 62,
    sticker: { shape: 'ribbon', tone: 'dark', x: 40, y: 84, rotate: 3 },
  },
];

export const certificate: string | null = certificateImg;
export const CERTIFICATE_SIZE = { width: 825, height: 705 };
