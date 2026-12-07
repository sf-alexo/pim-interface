import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * В `npm run dev` обслуживает api/login, api/logout и api/me теми же обработчиками, что и Vercel,
 * чтобы не требовался `vercel dev`. Переменные берутся из .env.local.
 */
function apiDevPlugin(): Plugin {
  const routes = ['login', 'logout', 'me'];
  return {
    name: 'api-dev',
    apply: 'serve',
    configureServer(server) {
      for (const [k, v] of Object.entries(loadEnv(server.config.mode, process.cwd(), ''))) {
        process.env[k] ??= v;
      }
      server.middlewares.use('/api', async (req, res) => {
        const name = (req.url ?? '').split('?')[0].replace(/^\//, '');
        if (!routes.includes(name)) {
          res.statusCode = 404;
          res.end();
          return;
        }
        try {
          const mod = (await server.ssrLoadModule(`/api/${name}.ts`)) as Record<string, unknown>;
          const method = (req.method ?? 'GET').toUpperCase();
          const handler = mod[method];
          if (typeof handler !== 'function') {
            res.statusCode = 405;
            res.end();
            return;
          }
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
            else if (v !== undefined) headers.set(k, v);
          }
          const hasBody = method !== 'GET' && method !== 'HEAD';
          const request = new Request(`http://${req.headers.host}${req.url}`, {
            method,
            headers,
            body: hasBody && chunks.length ? Buffer.concat(chunks) : undefined,
          });
          const response = (await handler(request)) as Response;
          res.statusCode = response.status;
          response.headers.forEach((value, key) => {
            if (key !== 'set-cookie') res.setHeader(key, value);
          });
          const cookies = response.headers.getSetCookie();
          if (cookies.length) res.setHeader('set-cookie', cookies);
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (e) {
          server.config.logger.error(String(e));
          res.statusCode = 500;
          res.end();
        }
      });
    },
  };
}

/**
 * Собирает sw.js из pwa/sw.template.js: подставляет список файлов оболочки (точка входа, её импорты, CSS)
 * и версию по хешу этого списка. Ленивые чанки (pdfmake, шрифты ~1,7 МБ) в оболочку не входят:
 * service worker сохраняет их при первом использовании.
 */
function pwaServiceWorkerPlugin(): Plugin {
  return {
    name: 'pwa-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = new Set<string>();
      const addChunk = (name: string) => {
        const item = bundle[name];
        if (!item || item.type !== 'chunk' || files.has(name)) return;
        files.add(name);
        item.imports.forEach(addChunk);
      };
      for (const [name, item] of Object.entries(bundle)) {
        if (item.type === 'chunk' && item.isEntry) addChunk(name);
        if (item.type === 'asset' && name.endsWith('.css')) files.add(name);
      }
      const precache = [
        './',
        './manifest.webmanifest',
        './icon.svg',
        './icon-192.png',
        './icon-512.png',
        './apple-touch-icon.png',
        ...[...files].sort().map((f) => `./${f}`),
      ];
      const version = createHash('sha1').update(JSON.stringify(precache)).digest('hex').slice(0, 10);
      const template = readFileSync(resolve(process.cwd(), 'pwa/sw.template.js'), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(precache, null, 2)),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiDevPlugin(), pwaServiceWorkerPlugin()],
  base: './',
  // pdfmake со шрифтами — отдельный ленивый чанк ~850 КБ, грузится только при скачивании PDF.
  build: { chunkSizeWarningLimit: 900 },
});
