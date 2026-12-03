import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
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

function isBypassedRoute(rawUrl: string, isDev: boolean): boolean {
  if (rawUrl === '/' || rawUrl === '/index.html' || rawUrl === '/404.html') {
    return true
  }
  if (!isDev) {
    return false
  }
  return (
    rawUrl.startsWith('/@') ||
    rawUrl.startsWith('/__') ||
    rawUrl.startsWith('/src/') ||
    rawUrl.startsWith('/node_modules/')
  )
}

function serve404Plugin(): Plugin {
  const createMiddleware = (rootDir: string, pagePath: string, isDev: boolean) => {
    return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next()
        return
      }
      const accept = String(req.headers?.accept || '')
      if (!accept.includes('text/html')) {
        next()
        return
      }

      const rawUrl = (req.url || '/').split('?')[0]
      if (isBypassedRoute(rawUrl, isDev)) {
        next()
        return
      }

      let decodedUrl = rawUrl
      try {
        decodedUrl = decodeURIComponent(rawUrl)
      } catch {
        // Keep rawUrl if malformed percent-encoding; treat as missing route
      }

      const relPath = decodedUrl.replace(/^\/+/, '')
      const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`
      const candidate = path.resolve(rootDir, relPath)
      if (
        candidate.startsWith(rootPrefix) &&
        fs.existsSync(candidate) &&
        fs.statSync(candidate).isFile()
      ) {
        next()
        return
      }

      if (fs.existsSync(pagePath)) {
        res.statusCode = 404
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(pagePath, 'utf-8'))
        return
      }

      next()
    }
  }

  return {
    name: 'ragnarok-404-page',
    configureServer(server) {
      const publicDir = path.resolve(server.config.root, 'public')
      server.middlewares.use(createMiddleware(publicDir, path.join(publicDir, '404.html'), true))
    },
    configurePreviewServer(server) {
      const distDir = path.resolve(server.config.root, server.config.build.outDir)
      server.middlewares.use(createMiddleware(distDir, path.join(distDir, '404.html'), false))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [serve404Plugin()],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 5173,
    headers: SECURITY_HEADERS,
  },
  preview: {
    port: 4173,
    strictPort: true,
    headers: SECURITY_HEADERS,
  },
  build: {
    target: 'baseline-widely-available',
    cssCodeSplit: true,
    cssMinify: true,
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
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
    clearMocks: true,
    restoreMocks: true,
    testTimeout: 15000,
    include: ['src/**/*.{test,spec}.ts', 'scripts/**/*.{test,spec}.{js,mjs}'],
    reporters: ['default', 'vitest-sonar-reporter'],
    outputFile: {
      'vitest-sonar-reporter': './coverage/sonar-report.xml',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 70,
      },
      exclude: [
        'node_modules/**',
        'dist/**',
        'src/test/**',
        'src/types/**',
        '**/*.test.ts',
        '**/*.spec.ts',
        'scripts/**',
        'legacy_assets/**',
        '**/*.d.ts',
      ],
    },
  },
})
