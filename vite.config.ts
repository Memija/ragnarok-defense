import fs from 'node:fs'
import type { IncomingMessage, OutgoingHttpHeaders, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
} as const

const HTML_ENTRY_ROUTES = new Set(['/index.html', '/404.html'])
const HTML_INCLUDE_RE = /^([ \t]*)<!--\s*@include\s+([\w./-]+)\s*-->[ \t]*$/gm

function htmlPartialsPlugin(): Plugin {
  let rootDir = process.cwd()
  let templatesDir = path.resolve(rootDir, 'src', 'templates')

  return {
    name: 'ragnarok-html-partials',
    configResolved(config) {
      rootDir = config.root
      templatesDir = path.resolve(rootDir, 'src', 'templates')
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(HTML_INCLUDE_RE, (_match, indent: string, relPath: string) => {
          const resolvedPath = path.resolve(rootDir, relPath)
          const relativeToTemplates = path.relative(templatesDir, resolvedPath)
          if (
            relativeToTemplates.startsWith('..') ||
            path.isAbsolute(relativeToTemplates) ||
            !resolvedPath.endsWith('.html')
          ) {
            throw new Error(`Invalid HTML partial include path: "${relPath}"`)
          }
          const partial = fs.readFileSync(resolvedPath, 'utf8').trimEnd()
          return partial
            .split('\n')
            .map((line) => (line.length > 0 ? `${indent}${line}` : line))
            .join('\n')
        })
      },
    },
    handleHotUpdate({ file, server }) {
      const relativeToTemplates = path.relative(templatesDir, path.resolve(file))
      if (
        !relativeToTemplates.startsWith('..') &&
        !path.isAbsolute(relativeToTemplates) &&
        file.endsWith('.html')
      ) {
        server.ws.send({ type: 'full-reload' })
        return []
      }
      return undefined
    },
  }
}

function applyResponseHeaders(res: ServerResponse, headers: OutgoingHttpHeaders | undefined): void {
  if (!headers) {
    return
  }
  for (const [name, value] of Object.entries(headers)) {
    if (value !== undefined) {
      res.setHeader(name, value)
    }
  }
}

function serve404Plugin(): Plugin {
  const createNotFoundMiddleware = (
    pagePath: string | null,
    headers: OutgoingHttpHeaders | undefined,
    cacheHtml: boolean,
  ) => {
    let cachedPage: Buffer | null | undefined

    const read404Page = (): Buffer | null => {
      if (!pagePath) {
        return null
      }
      if (cacheHtml && cachedPage !== undefined) {
        return cachedPage
      }
      try {
        const content = fs.readFileSync(pagePath)
        if (cacheHtml) {
          cachedPage = content
        }
        return content
      } catch {
        if (cacheHtml) {
          cachedPage = null
        }
        return null
      }
    }

    return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      const cleanUrl = (req.url || '/').split('?')[0]
      const isReadMethod = req.method === 'GET' || req.method === 'HEAD'

      if (isReadMethod && HTML_ENTRY_ROUTES.has(cleanUrl)) {
        next()
        return
      }

      applyResponseHeaders(res, headers)
      res.setHeader('Cache-Control', 'no-cache')
      res.statusCode = 404

      const accept = String(req.headers?.accept || '')
      if (isReadMethod && accept.includes('text/html')) {
        const html = read404Page()
        if (html) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(req.method === 'HEAD' ? undefined : html)
          return
        }
      }

      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end(req.method === 'HEAD' ? undefined : 'Not Found')
    }
  }

  return {
    name: 'ragnarok-404-page',
    configureServer(server) {
      if (server.config.mode === 'test') {
        return
      }
      const pagePath = server.config.publicDir
        ? path.join(server.config.publicDir, '404.html')
        : null
      return () => {
        server.middlewares.use(
          createNotFoundMiddleware(pagePath, server.config.server.headers, false),
        )
      }
    },
    configurePreviewServer(server) {
      const distDir = path.resolve(server.config.root, server.config.build.outDir)
      const pagePath = path.join(distDir, '404.html')
      return () => {
        server.middlewares.use(
          createNotFoundMiddleware(pagePath, server.config.preview.headers, true),
        )
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  appType: 'mpa',
  plugins: [htmlPartialsPlugin(), serve404Plugin()],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 5173,
    headers: SECURITY_HEADERS,
    warmup: {
      clientFiles: ['./index.html', './src/main.ts', './src/styles/index.less'],
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
    headers: SECURITY_HEADERS,
  },
  build: {
    target: 'baseline-widely-available',
    cssCodeSplit: true,
    cssMinify: 'lightningcss',
    chunkSizeWarningLimit: 650,
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'three-vendor',
              test: /node_modules[\\/]three[\\/]/,
              priority: 30,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    clearMocks: true,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    testTimeout: 15000,
    reporters: ['default', 'vitest-sonar-reporter'],
    outputFile: {
      'vitest-sonar-reporter': './coverage/sonar-report.xml',
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'app',
          environment: 'jsdom',
          setupFiles: './src/test/setup.ts',
          css: false,
          include: ['src/**/*.{test,spec}.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'scripts',
          environment: 'node',
          include: ['scripts/**/*.{test,spec}.{js,mjs}'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: ['src/test/**', 'src/types/**', '**/*.test.ts', '**/*.spec.ts', '**/*.d.ts'],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 70,
      },
    },
  },
})
