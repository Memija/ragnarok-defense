import { describe, expect, it, vi } from 'vitest'

import { MainMenu } from '@/engine/main-menu'
import { mountAppDom } from '@/test/dom-fixture'

describe('MainMenu (Yggdrasil World Tree)', () => {
  it('builds Yggdrasil, renders dark and light themes, interacts with Ratatoskr and realms', () => {
    mountAppDom()
    const canvas = document.getElementById('menu-canvas') as HTMLCanvasElement
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 1280 })
    Object.defineProperty(canvas, 'clientHeight', { configurable: true, value: 720 })
    const ctx = canvas.getContext('2d')!
    const onSelect = vi.fn()

    const menu = new MainMenu(canvas, ctx, onSelect)
    menu.start()
    expect(menu.isActive).toBe(true)

    // Step through progressive warmup stages cleanly
    for (let s = 0; s < 7; s++) {
      menu.loop()
    }

    // Render dark theme frames (builds tree, canopy, medallions, Ratatoskr)
    document.body.dataset.activeTheme = 'dark'
    menu.draw()
    expect(menu.built).toBe(true)
    menu.draw()

    // Render light theme frames
    document.body.dataset.activeTheme = 'light'
    menu.draw()
    menu.draw()

    // Hover & click Ratatoskr
    const rx = menu.ratatoskr.posX
    const ry = menu.ratatoskr.posY
    menu.onMouseMove({ offsetX: rx, offsetY: ry } as MouseEvent)
    expect(canvas.style.cursor).toBe('pointer')
    menu.onClick({ offsetX: rx, offsetY: ry } as MouseEvent)
    expect(menu.ratatoskr.bubbleTimer).toBeGreaterThan(0)
    menu.draw()

    // Click water basin area to create water ripple
    menu.onClick({ offsetX: 640, offsetY: 660 } as MouseEvent)
    menu.draw()

    // Hover and click locked realm
    const lockedRealm = menu.realms.find((r) => r.locked)
    if (lockedRealm) {
      menu.onMouseMove({
        offsetX: lockedRealm.x * 1280,
        offsetY: lockedRealm.y * 720,
      } as MouseEvent)
      menu.onClick({
        offsetX: lockedRealm.x * 1280,
        offsetY: lockedRealm.y * 720,
      } as MouseEvent)
      menu.draw()
    }

    // Hover and click unlocked realm (Svartalfheim) to trigger warp transition
    const svRealm = menu.realms.find((r) => r.id === 'svartalfheim')!
    menu.onMouseMove({ offsetX: svRealm.x * 1280, offsetY: svRealm.y * 720 } as MouseEvent)
    expect(menu.hoveredRealm?.id).toBe('svartalfheim')
    menu.onClick({ offsetX: svRealm.x * 1280, offsetY: svRealm.y * 720 } as MouseEvent)
    expect(menu.transitioningRealm?.id).toBe('svartalfheim')

    // Advance warp transition until completion callback fires
    for (let i = 0; i < 60; i++) {
      menu.draw()
    }
    expect(onSelect).toHaveBeenCalledWith('svartalfheim')

    // Mouseleave, pause, resume, stop
    canvas.dispatchEvent(new MouseEvent('mouseleave'))
    expect(menu.hoveredRealm).toBeNull()
    menu.pause()
    expect(menu.isPaused).toBe(true)
    menu.resume()
    expect(menu.isPaused).toBe(false)
    menu.stop()
    expect(menu.isActive).toBe(false)
  })
})
