import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  build: {
    // SSR-збірка потрібна лише пререндеру — public/ туди не копіюємо
    copyPublicDir: !isSsrBuild,
    // картинки — завжди окремими файлами, а не base64 усередині JS
    assetsInlineLimit: 0,
  },
}));
