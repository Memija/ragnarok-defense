import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function serve404Plugin(): Plugin {
  const createMiddleware = (rootDir: string, pagePath: string, isDev: boolean) => {
    return (req: any, res: any, next: () => void) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      const accept = String(req.headers?.accept || '');
      if (!accept.includes('text/html')) return next();

      const rawUrl = (req.url || '/').split('?')[0];
      if (
        rawUrl === '/' ||
        rawUrl === '/index.html' ||
        rawUrl === '/404.html' ||
        (isDev && (rawUrl.startsWith('/@') || rawUrl.startsWith('/__') || rawUrl.startsWith('/src/') || rawUrl.startsWith('/node_modules/')))
      ) {
        return next();
      }

      let decodedUrl = rawUrl;
      try {
        decodedUrl = decodeURIComponent(rawUrl);
      } catch {
        // Keep rawUrl if malformed percent-encoding; treat as missing route
      }

      const relPath = decodedUrl.replace(/^\/+/, '');
      const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;
      const candidate = path.resolve(rootDir, relPath);
      if (candidate.startsWith(rootPrefix) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return next();
      }

      if (fs.existsSync(pagePath)) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(pagePath, 'utf-8'));
        return;
      }

      next();
    };
  };

  return {
    name: 'ragnarok-404-page',
    configureServer(server) {
      const publicDir = path.resolve(server.config.root, 'public');
      server.middlewares.use(createMiddleware(publicDir, path.join(publicDir, '404.html'), true));
    },
    configurePreviewServer(server) {
      const distDir = path.resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use(createMiddleware(distDir, path.join(distDir, '404.html'), false));
    }
  };
}

export default defineConfig({
  plugins: [serve404Plugin()],
  build: {
    target: 'esnext',
    cssMinify: true,
    sourcemap: false
  },
  server: {
    port: 5173,
    host: true
  }
});
