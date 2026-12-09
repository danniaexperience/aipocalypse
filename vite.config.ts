import { mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';

/**
 * Solo en desarrollo: POST /__snap?name=x con un PNG en base64 lo guarda en screenshots-tmp/.
 * Sirve para revisar el lienzo exacto de 480×270 en las pruebas automáticas.
 */
function snapshots(): Plugin {
  return {
    name: 'dev-snapshots',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__snap', (req, res) => {
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => {
          const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? 'snap';
          mkdirSync('screenshots-tmp', { recursive: true });
          writeFileSync(`screenshots-tmp/${name.replace(/[^\w-]/g, '')}.png`, Buffer.from(body.split(',')[1] ?? '', 'base64'));
          res.end('ok');
        });
      });
    },
  };
}

// En GitHub Pages el juego vive en /aipocalypse/; en local, en la raíz.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/aipocalypse/' : '/',
  plugins: [snapshots()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
  server: { host: true },
  test: {
    // Los .mjs prueban los scripts de assets (JavaScript sin tipos, fuera de tsc).
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs'],
  },
}));
