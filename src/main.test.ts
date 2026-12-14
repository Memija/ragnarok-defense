import { afterEach, describe, expect, it, vi } from 'vitest'

import { prewarmLazyChunks } from '@/app/chunk-loaders'
import {
  bindIntentChunkPrewarm,
  build404RedirectUrl,
  createLazyLoader,
  isAnyModalOpen,
  runAsyncAction,
  sizeCanvasBacking,
  syncPausableView,
} from '@/app/shell-helpers'
import { setForeignUnitsMode } from '@/config'
import { bootstrapApp, isKnownRootRoute } from '@/main'
import { mountAppDom } from '@/test/dom-fixture'

let activeCleanup: (() => void) | null = null

afterEach(() => {
  activeCleanup?.()
  activeCleanup = null
  window.history.replaceState({}, '', '/')
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

describe('app-shell helpers', () => {
  it('validates root and subpath routes and builds encoded 404 redirect URLs', () => {
    expect(isKnownRootRoute('/', '/')).toBe(true)
    expect(isKnownRootRoute('/index.html', '/')).toBe(true)
    expect(isKnownRootRoute('/missing-realm', '/')).toBe(false)
    expect(isKnownRootRoute('/ragnarok-defense/', '/ragnarok-defense/')).toBe(true)
    expect(isKnownRootRoute('/ragnarok-defense/index.html', '/ragnarok-defense/')).toBe(true)
    expect(isKnownRootRoute('/ragnarok-defense/other', '/ragnarok-defense/')).toBe(false)

    expect(build404RedirectUrl('/missing', '?foo=bar', '/')).toBe(
      '/404.html?from=%2Fmissing%3Ffoo%3Dbar',
    )
    expect(build404RedirectUrl('/app/missing', '', '/app/')).toBe(
      '/app/404.html?from=%2Fapp%2Fmissing',
    )
  })

  it('memoizes successful lazy loads and clears cache on failure so retries succeed', async () => {
    let calls = 0
    const loader = createLazyLoader(async () => {
      calls++
      if (calls === 1) {
        throw new Error('transient network failure')
      }
      return 'loaded-module'
    })

    await expect(loader()).rejects.toThrow('transient network failure')
    const firstSuccess = await loader()
    const secondSuccess = await loader()
    expect(firstSuccess).toBe('loaded-module')
    expect(secondSuccess).toBe('loaded-module')
    expect(calls).toBe(2)
  })

  it('logs async action failures via console.error without unhandled rejections', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    runAsyncAction(Promise.reject(new Error('boom')), 'test action')
    await new Promise((r) => setTimeout(r, 0))
    expect(errorSpy).toHaveBeenCalledWith('Failed to test action:', expect.any(Error))
  })

  it('rounds fractional DPR dimensions when sizing canvas backing buffers', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    expect(ctx).not.toBeNull()
    if (!ctx) {
      return
    }

    sizeCanvasBacking(canvas, ctx, { width: 333, height: 221, dpr: 1.5, cssSize: 'px' })
    expect(canvas.width).toBe(500)
    expect(canvas.height).toBe(332)
    expect(canvas.style.width).toBe('333px')
    expect(canvas.style.height).toBe('221px')

    sizeCanvasBacking(canvas, ctx, { width: 400, height: 300, dpr: 1.25, cssSize: 'full' })
    expect(canvas.width).toBe(500)
    expect(canvas.height).toBe(375)
    expect(canvas.style.width).toBe('100%')
    expect(canvas.style.height).toBe('100%')
  })

  it('detects all shell modals including squad-warning-modal and syncs pausable views', () => {
    mountAppDom()
    expect(isAnyModalOpen()).toBe(false)

    const warningModal = document.getElementById('squad-warning-modal')
    warningModal?.classList.remove('hidden')
    expect(isAnyModalOpen()).toBe(true)
    warningModal?.classList.add('hidden')
    expect(isAnyModalOpen()).toBe(false)

    const pause = vi.fn()
    const resume = vi.fn()
    syncPausableView(null, true)
    syncPausableView({ isActive: false, pause, resume }, true)
    expect(pause).not.toHaveBeenCalled()
    syncPausableView({ isActive: true, pause, resume }, true)
    expect(pause).toHaveBeenCalledTimes(1)
    syncPausableView({ isActive: true, pause, resume }, false)
    expect(resume).toHaveBeenCalledTimes(1)
  })

  it('triggers intent prewarm once, removes both listeners, and cancels pending timers on cleanup', () => {
    vi.useFakeTimers()
    try {
      const onWarmUp = vi.fn()
      const onPrewarm = vi.fn()
      const origIdle = window.requestIdleCallback
      Object.defineProperty(window, 'requestIdleCallback', {
        configurable: true,
        writable: true,
        value: undefined,
      })

      const dispose = bindIntentChunkPrewarm({ onWarmUp, onPrewarm })
      window.dispatchEvent(new Event('pointerdown'))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      expect(onWarmUp).toHaveBeenCalledTimes(1)

      // Cleanup before timeout fires cancels scheduled prewarm
      dispose()
      vi.advanceTimersByTime(500)
      expect(onPrewarm).not.toHaveBeenCalled()

      // Second registration actually runs on timeout when not disposed early
      const dispose2 = bindIntentChunkPrewarm({ onWarmUp, onPrewarm })
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
      vi.advanceTimersByTime(350)
      expect(onPrewarm).toHaveBeenCalledTimes(1)
      dispose2()

      Object.defineProperty(window, 'requestIdleCallback', {
        configurable: true,
        writable: true,
        value: origIdle,
      })
    } finally {
      vi.useRealTimers()
    }
  })
  it('prewarms lazy chunks and logs background failures without throwing', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const prewarmWorld = vi.fn()
    prewarmLazyChunks({
      loadMapMenu: async () =>
        ({ MapMenu: { prewarmWorld } }) as unknown as typeof import('@/engine/map-menu'),
      loadData: async () => ({}) as unknown as typeof import('@/data'),
      loadUtils: async () => ({}) as unknown as typeof import('@/utils'),
      loadGame: async () => {
        throw new Error('offline')
      },
      getDefenderModal: async () => ({}) as unknown as import('@/ui').DefenderSelectionModal,
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(prewarmWorld).toHaveBeenCalledTimes(1)
    expect(warnSpy).toHaveBeenCalledWith('Background chunk prewarm failed:', expect.any(Error))
  })
})

describe('main application shell', () => {
  it('returns null without throwing when required shell canvases are missing', async () => {
    expect(await bootstrapApp()).toBeNull()
  })

  it('boots cleanly when a non-English locale is configured', async () => {
    localStorage.setItem('ragnarok_lang', 'de')
    mountAppDom()
    activeCleanup = await bootstrapApp()
    expect(activeCleanup).toBeTypeOf('function')
    expect(document.getElementById('app-layout')?.style.opacity).toBe('1')
  })

  it('recognizes root routes and bootstraps the full view lifecycle', async () => {
    expect(isKnownRootRoute()).toBe(true)

    mountAppDom()
    setForeignUnitsMode('allow')
    activeCleanup = await bootstrapApp()
    expect(activeCleanup).toBeTypeOf('function')

    const layout = document.getElementById('app-layout')
    expect(layout?.style.opacity).toBe('1')
    expect(window.__openRealmMap).toBeTypeOf('function')
    expect(window.__returnToYggdrasil).toBeTypeOf('function')
    expect(window.__startGame).toBeTypeOf('function')
    expect(window.__launchGame).toBeTypeOf('function')
    expect(window.__promptDefenderSelection).toBeTypeOf('function')
    expect(window.__getGame).toBeTypeOf('function')

    // Non-playable realms are ignored cleanly
    await window.__openRealmMap?.('asgard')
    expect(document.getElementById('map-menu')?.classList.contains('hidden')).toBe(true)
    await window.__promptDefenderSelection?.('asgard', 'althjofs-wheel')
    expect(document.getElementById('defender-modal')?.classList.contains('hidden')).toBe(true)
    await window.__launchGame?.('asgard', 'althjofs-wheel', ['sunflower'])
    expect(window.__getGame?.()).toBeNull()

    // Open Svartalfheim MapMenu
    await window.__openRealmMap?.('svartalfheim')
    expect(document.getElementById('map-menu')?.classList.contains('hidden')).toBe(false)
    expect(document.getElementById('main-menu')?.classList.contains('hidden')).toBe(true)

    // Resize while map is active with non-zero bounding rect
    vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue({
      width: 1024,
      height: 768,
      top: 0,
      left: 0,
      bottom: 768,
      right: 1024,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
    window.dispatchEvent(new Event('resize'))
    expect((document.getElementById('map-canvas') as HTMLCanvasElement).width).toBeGreaterThan(0)

    // Open Defender Selection Modal via promptDefenderSelection and cancel restores body class
    const prevBodyClass = document.body.className
    await window.__promptDefenderSelection?.('svartalfheim', 'althjofs-wheel')
    expect(document.getElementById('defender-modal')?.classList.contains('hidden')).toBe(false)
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'))
    document.getElementById('close-defender-btn')?.click()
    expect(document.body.className).toBe(prevBodyClass)

    // Launch Battle Game directly
    await window.__launchGame?.('svartalfheim', 'althjofs-wheel', ['sunflower', 'peashooter'])
    expect(document.getElementById('game-container')?.classList.contains('hidden')).toBe(false)
    expect(window.__getGame?.()).not.toBeNull()

    // Resize with zero parent dimensions is safely ignored; positive dimensions resize canvas
    window.dispatchEvent(new Event('resize'))
    const gameCanvas = document.getElementById('game-canvas') as HTMLCanvasElement
    const wrapper = gameCanvas.parentElement
    if (wrapper) {
      Object.defineProperty(wrapper, 'clientWidth', { configurable: true, value: 960 })
      Object.defineProperty(wrapper, 'clientHeight', { configurable: true, value: 540 })
      window.dispatchEvent(new Event('resize'))
      expect(gameCanvas.width).toBeGreaterThan(0)
    }

    // Visibility hide pauses active battle
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(window.__getGame?.()?.isPaused).toBe(true)

    // Opening a modal before tab visibility returns keeps battle paused behind the modal
    const settingsModal = document.getElementById('settings-modal')
    settingsModal?.classList.remove('hidden')
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
    expect(window.__getGame?.()?.isPaused).toBe(true)

    // Once modal closes and focus/visibility resumes, battle resumes cleanly
    settingsModal?.classList.add('hidden')
    window.dispatchEvent(new Event('focus'))
    expect(window.__getGame?.()?.isPaused).toBe(false)

    // Navigation guards block leaving while gameState === 'playing'
    window.__returnToYggdrasil?.()
    expect(window.__getGame?.()).not.toBeNull()

    // Stop active game cleanly (non-playing state) and return via map & Yggdrasil
    const activeGame = window.__getGame?.() as {
      gameState: string
      onPrepareNextLevel?: (r: string, c: string | undefined, l: number, s: string[]) => void
    } | null
    if (activeGame) {
      activeGame.gameState = 'victory'
      activeGame.onPrepareNextLevel?.('svartalfheim', 'althjofs-wheel', 2, ['sunflower'])
      await new Promise((r) => setTimeout(r, 20))
      expect(document.getElementById('defender-modal')?.classList.contains('hidden')).toBe(false)
      document.getElementById('close-defender-btn')?.click()
    }

    document.getElementById('return-menu-btn')?.click()
    await new Promise((r) => setTimeout(r, 20))
    document.getElementById('return-from-map-btn')?.click()
    expect(document.getElementById('main-menu')?.classList.contains('hidden')).toBe(false)
  })

  it('guards stale async defender selection when returning to Yggdrasil before chunks resolve', async () => {
    mountAppDom()
    activeCleanup = await bootstrapApp()

    const pendingSelection = window.__promptDefenderSelection?.('svartalfheim', 'althjofs-wheel')
    window.__returnToYggdrasil?.()
    await pendingSelection

    expect(document.getElementById('defender-modal')?.classList.contains('hidden')).toBe(true)
    expect(document.getElementById('main-menu')?.classList.contains('hidden')).toBe(false)
  })

  it('starts via startGame helper and supports idempotent cleanup', async () => {
    mountAppDom()
    setForeignUnitsMode('allow')
    const cleanup = await bootstrapApp()
    activeCleanup = cleanup

    window.__startGame?.('svartalfheim', 'althjofs-wheel', ['sunflower', 'peashooter'])
    await new Promise((r) => setTimeout(r, 40))
    expect(window.__getGame?.()).not.toBeNull()

    // Idempotent cleanup stops active game cleanly
    cleanup?.()
    cleanup?.()
    expect(window.__getGame?.()).toBeNull()
  })
})
