import { defineConfig } from 'vitest/config';

// En GitHub Pages el juego vive en /aipocalypse/; en local, en la raíz.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/aipocalypse/' : '/',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
  server: { host: true },
  test: {
    include: ['tests/**/*.test.ts'],
  },
}));
