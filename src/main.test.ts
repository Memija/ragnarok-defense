import { describe, expect, it } from 'vitest'

import { setForeignUnitsMode } from '@/config'
import { bootstrapApp, isKnownRootRoute } from '@/main'
import { mountAppDom } from '@/test/dom-fixture'

describe('main application shell', () => {
  it('recognizes root routes and bootstraps the full view lifecycle', async () => {
    expect(isKnownRootRoute()).toBe(true)

    mountAppDom()
    setForeignUnitsMode('allow')
    await bootstrapApp()

    const layout = document.getElementById('app-layout')
    expect(layout?.style.opacity).toBe('1')
    expect(window.__openRealmMap).toBeTypeOf('function')
    expect(window.__returnToYggdrasil).toBeTypeOf('function')
    expect(window.__startGame).toBeTypeOf('function')
    expect(window.__launchGame).toBeTypeOf('function')
    expect(window.__promptDefenderSelection).toBeTypeOf('function')
    expect(window.__getGame).toBeTypeOf('function')

    // Open Svartalfheim MapMenu
    await window.__openRealmMap?.('svartalfheim')
    expect(document.getElementById('map-menu')?.classList.contains('hidden')).toBe(false)
    expect(document.getElementById('main-menu')?.classList.contains('hidden')).toBe(true)

    // Resize while map is active
    window.dispatchEvent(new Event('resize'))

    // Open Defender Selection Modal via promptDefenderSelection
    await window.__promptDefenderSelection?.('svartalfheim', 'althjofs-wheel')
    expect(document.getElementById('defender-modal')?.classList.contains('hidden')).toBe(false)
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'))
    document.getElementById('close-defender-btn')?.click()

    // Launch Battle Game directly
    await window.__launchGame?.('svartalfheim', 'althjofs-wheel', ['sunflower', 'peashooter'])
    expect(document.getElementById('game-container')?.classList.contains('hidden')).toBe(false)
    expect(window.__getGame?.()).not.toBeNull()

    // Resize, focus, visibility change while game is running
    window.dispatchEvent(new Event('resize'))
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(window.__getGame?.()?.isPaused).toBe(true)

    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
    expect(window.__getGame?.()?.isPaused).toBe(false)

    // Stop active game cleanly (non-playing state) and return via map & Yggdrasil
    const activeGame = window.__getGame?.() as { gameState: string; stop: () => void } | null
    if (activeGame) {
      activeGame.gameState = 'victory'
    }
    document.getElementById('return-menu-btn')?.click()
    await new Promise((r) => setTimeout(r, 20))
    document.getElementById('return-from-map-btn')?.click()
    expect(document.getElementById('main-menu')?.classList.contains('hidden')).toBe(false)
  })
})
