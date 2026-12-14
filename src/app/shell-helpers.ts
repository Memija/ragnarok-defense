export const MODAL_ELEMENT_IDS = [
  'settings-modal',
  'defender-modal',
  'squad-warning-modal',
  'foreign-worlds-modal',
] as const

export interface AppShellDom {
  layout: HTMLElement | null
  mainMenuDiv: HTMLElement | null
  mapMenuDiv: HTMLElement | null
  gameContainer: HTMLElement | null
  returnBtn: HTMLElement | null
  returnFromMapBtn: HTMLElement | null
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  menuCanvas: HTMLCanvasElement
  menuCtx: CanvasRenderingContext2D
  mapCanvas: HTMLCanvasElement
  mapCtx: CanvasRenderingContext2D
}

export interface CanvasBackingMetrics {
  width: number
  height: number
  dpr: number
  cssSize: 'px' | 'full'
}

export interface PausableView {
  isActive: boolean
  pause(): void
  resume(): void
}

export interface IntentPrewarmOptions {
  onWarmUp: () => void
  onPrewarm: () => void
}

function getNormalizedBasePath(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '') || '/'
}

/**
 * Checks whether the given pathname points to the app's root entry route.
 * @param pathname - Pathname to inspect (defaults to `window.location.pathname`)
 * @param baseUrl - Configured app base URL (defaults to `import.meta.env.BASE_URL`)
 * @returns `true` when the pathname matches the configured base path or its `index.html`.
 */
export function isKnownRootRoute(
  pathname: string = window.location.pathname,
  baseUrl: string = import.meta.env.BASE_URL || '/',
): boolean {
  const basePath = getNormalizedBasePath(baseUrl)
  const basePrefix = basePath === '/' ? '' : basePath
  const currentPath = pathname.replace(/\/+$/, '') || '/'
  return currentPath === basePath || currentPath === `${basePrefix}/index.html`
}

/**
 * Builds the relative redirect URL to the static 404 page preserving the original path and query.
 * @param pathname - Current pathname (defaults to `window.location.pathname`)
 * @param search - Current query string (defaults to `window.location.search`)
 * @param baseUrl - Configured app base URL (defaults to `import.meta.env.BASE_URL`)
 * @returns Relative URL to `404.html` with encoded `from` query parameter.
 */
export function build404RedirectUrl(
  pathname: string = window.location.pathname,
  search: string = window.location.search,
  baseUrl: string = import.meta.env.BASE_URL || '/',
): string {
  const basePath = getNormalizedBasePath(baseUrl)
  const basePrefix = basePath === '/' ? '' : basePath
  return `${basePrefix}/404.html?from=${encodeURIComponent(pathname + search)}`
}

/**
 * Redirects the browser to the static 404 page using `location.replace`.
 */
export function redirectTo404(): void {
  window.location.replace(build404RedirectUrl())
}

/**
 * Checks whether any modal overlay managed by the application shell is currently visible.
 * @returns `true` if at least one modal overlay is visible in the DOM.
 */
export function isAnyModalOpen(): boolean {
  for (const id of MODAL_ELEMENT_IDS) {
    const el = document.getElementById(id)
    if (el && !el.classList.contains('hidden')) {
      return true
    }
  }
  return false
}

/**
 * Wraps an async chunk loader with memoization that automatically clears on rejection
 * so transient chunk-fetch failures can be retried cleanly.
 * @param loader - Factory returning the promise to memoize
 * @returns Memoized loader function.
 */
export function createLazyLoader<T>(loader: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | null = null
  return () => {
    if (!cached) {
      cached = loader().catch((err: unknown) => {
        cached = null
        throw err
      })
    }
    return cached
  }
}

/**
 * Executes a fire-and-forget async UI action while logging any rejection cleanly.
 * @param action - Promise representing the UI action
 * @param label - Human-readable action description for error logs
 */
export function runAsyncAction(action: Promise<unknown>, label: string): void {
  action.catch((err: unknown) => {
    console.error(`Failed to ${label}:`, err)
  })
}

/**
 * Sizes a 2D canvas backing buffer with rounded DPR dimensions and matching CSS box dimensions.
 * @param canvas - Target canvas element
 * @param ctx - Target 2D rendering context
 * @param metrics - Logical CSS size, effective DPR, and CSS sizing mode
 */
export function sizeCanvasBacking(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  metrics: CanvasBackingMetrics,
): void {
  canvas.width = Math.round(metrics.width * metrics.dpr)
  canvas.height = Math.round(metrics.height * metrics.dpr)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.scale(metrics.dpr, metrics.dpr)
  canvas.style.width = metrics.cssSize === 'px' ? `${metrics.width}px` : '100%'
  canvas.style.height = metrics.cssSize === 'px' ? `${metrics.height}px` : '100%'
}

/**
 * Synchronizes pause/resume state for an active canvas view.
 * @param view - Menu or map view instance, if mounted
 * @param shouldPause - Whether the view should currently be paused
 */
export function syncPausableView(view: PausableView | null, shouldPause: boolean): void {
  if (!view || !view.isActive) {
    return
  }
  if (shouldPause) {
    view.pause()
  } else {
    view.resume()
  }
}

/**
 * Queries and validates the required canvas elements, 2D contexts, and layout containers
 * for the root application shell.
 * @returns Structured DOM references, or `null` when required canvases or contexts are missing.
 */
export function queryAppShellDom(): AppShellDom | null {
  const canvas = document.getElementById('game-canvas')
  const menuCanvas = document.getElementById('menu-canvas')
  const mapCanvas = document.getElementById('map-canvas')

  if (
    !(canvas instanceof HTMLCanvasElement) ||
    !(menuCanvas instanceof HTMLCanvasElement) ||
    !(mapCanvas instanceof HTMLCanvasElement) ||
    !canvas.parentElement
  ) {
    return null
  }

  const ctx = canvas.getContext('2d')
  const menuCtx = menuCanvas.getContext('2d')
  const mapCtx = mapCanvas.getContext('2d')
  if (!ctx || !menuCtx || !mapCtx) {
    return null
  }

  return {
    layout: document.getElementById('app-layout'),
    mainMenuDiv: document.getElementById('main-menu'),
    mapMenuDiv: document.getElementById('map-menu'),
    gameContainer: document.getElementById('game-container'),
    returnBtn: document.getElementById('return-menu-btn'),
    returnFromMapBtn: document.getElementById('return-from-map-btn'),
    canvas,
    ctx,
    menuCanvas,
    menuCtx,
    mapCanvas,
    mapCtx,
  }
}

/**
 * Arms first-interaction listeners (`pointerdown` / `keydown`) that trigger immediate warm-up
 * and schedule idle chunk prewarming once, returning a teardown function to cancel pending work.
 * @param options - Callbacks for immediate interaction warm-up and deferred idle prewarming
 * @returns Cleanup function that removes intent listeners and cancels any pending idle/timer task.
 */
export function bindIntentChunkPrewarm(options: IntentPrewarmOptions): () => void {
  let hasWarmed = false
  let idleHandle: number | null = null
  let timeoutHandle: ReturnType<typeof setTimeout> | null = null

  const runPrewarm = (): void => {
    idleHandle = null
    timeoutHandle = null
    options.onPrewarm()
  }

  const removeIntentListeners = (): void => {
    window.removeEventListener('pointerdown', warmOnIntent)
    window.removeEventListener('keydown', warmOnIntent)
  }

  const warmOnIntent = (): void => {
    if (hasWarmed) {
      return
    }
    hasWarmed = true
    removeIntentListeners()
    options.onWarmUp()
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(runPrewarm, { timeout: 2000 })
    } else {
      timeoutHandle = setTimeout(runPrewarm, 300)
    }
  }

  window.addEventListener('pointerdown', warmOnIntent, { passive: true })
  window.addEventListener('keydown', warmOnIntent, { passive: true })

  return () => {
    removeIntentListeners()
    if (idleHandle !== null && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleHandle)
      idleHandle = null
    }
    if (timeoutHandle !== null) {
      clearTimeout(timeoutHandle)
      timeoutHandle = null
    }
  }
}
