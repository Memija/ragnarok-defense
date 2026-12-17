import { describe, expect, it, vi } from 'vitest'

import { createDprSpriteCache } from '@/units/projectiles/sprite-cache'

describe('createDprSpriteCache', () => {
  it('memoizes the offscreen canvas for the active DPR and renders once per DPR', () => {
    const render = vi.fn()
    const getSprite = createDprSpriteCache(40, 20, render)

    const first = getSprite()
    const second = getSprite()

    expect(second).toBe(first)
    expect(render).toHaveBeenCalledTimes(1)
  })

  it('rebuilds the cached canvas when effective devicePixelRatio changes', () => {
    const render = vi.fn()
    const getSprite = createDprSpriteCache(40, 20, render)
    const origDpr = window.devicePixelRatio

    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1 })
    try {
      const lowDpi = getSprite()
      expect(lowDpi.width).toBe(40)
      expect(lowDpi.height).toBe(20)

      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 })
      const hiDpi = getSprite()
      expect(hiDpi).not.toBe(lowDpi)
      expect(hiDpi.width).toBe(80)
      expect(hiDpi.height).toBe(40)
      expect(render).toHaveBeenCalledTimes(2)
    } finally {
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: origDpr })
    }
  })

  it('returns an uncached fallback canvas without throwing when 2D context is unavailable', () => {
    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    try {
      const render = vi.fn()
      const getSprite = createDprSpriteCache(32, 32, render)

      expect(getSprite()).toBeInstanceOf(HTMLCanvasElement)
      expect(render).not.toHaveBeenCalled()
    } finally {
      getCtxSpy.mockRestore()
    }
  })
})
