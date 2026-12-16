import { describe, expect, it, vi } from 'vitest'

import { createMockBattleContext, createTestCanvasContext } from '@/test/battle-context'
import { Butter, FirePea, Kernel, LightSpear, Pea } from '@/units/projectiles'
import { createDprSpriteCache } from '@/units/projectiles/sprite-cache'

describe('unit projectiles', () => {
  it('updates and draws Pea, FirePea, Kernel, Butter, and LightSpear', () => {
    const ctx = createTestCanvasContext()
    const game = createMockBattleContext()
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.1)

    try {
      const projectiles = [
        new Pea(300, 120, 1),
        new FirePea(300, 120, 1),
        new Kernel(300, 120, 1),
        new Butter(300, 120, 1),
        new LightSpear(300, 120, 1),
      ]

      for (const proj of projectiles) {
        proj.update(100, game)
        proj.draw(ctx)
        proj.draw(ctx) // Exercises sprite cache hit
        expect(proj.x).toBeGreaterThan(300)
        expect(proj.markedForDeletion).toBe(false)
      }
    } finally {
      randSpy.mockRestore()
    }
  })

  it('handles FirePea particle emission, optional game, off-screen deletion, and multi-context gradients', () => {
    const ctx1 = createTestCanvasContext()
    const ctx2 = createTestCanvasContext()
    const game = createMockBattleContext()
    const emitSpy = vi.spyOn(game.particles, 'emit')
    const randSpy = vi.spyOn(Math, 'random')

    try {
      const fire = new FirePea(300, 120, 1)
      expect(fire.damage).toBe(40)

      // Particle emit branch
      randSpy.mockReturnValue(0.1)
      fire.update(100, game)
      expect(emitSpy).toHaveBeenCalledTimes(1)

      // Non-emit branch and missing game safety
      randSpy.mockReturnValue(0.9)
      fire.update(100, game)
      expect(emitSpy).toHaveBeenCalledTimes(1)
      expect(() => fire.update(50)).not.toThrow()

      // Per-context tail gradient caching works across separate canvases
      fire.draw(ctx1)
      fire.draw(ctx2)

      // Off-screen marks for deletion and skips particle emission
      randSpy.mockReturnValue(0.05)
      fire.x = 1300
      fire.update(100, game)
      expect(fire.markedForDeletion).toBe(true)
      expect(emitSpy).toHaveBeenCalledTimes(1)
    } finally {
      randSpy.mockRestore()
    }
  })

  it('caches DPR sprites, rebuilds on DPR change, and handles unavailable 2D contexts', () => {
    const render = vi.fn()
    const getSprite = createDprSpriteCache(40, 20, render)

    const first = getSprite()
    const second = getSprite()
    expect(second).toBe(first)
    expect(render).toHaveBeenCalledTimes(1)

    // DPR change invalidates and rebuilds sprite
    const origDpr = window.devicePixelRatio
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 })
    try {
      const hiDpi = getSprite()
      expect(hiDpi).not.toBe(first)
      expect(hiDpi.width).toBe(80)
      expect(hiDpi.height).toBe(40)
      expect(render).toHaveBeenCalledTimes(2)
    } finally {
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: origDpr })
    }

    // Null 2D context returns uncached canvas without throwing
    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    try {
      const nullRender = vi.fn()
      const getFallback = createDprSpriteCache(32, 32, nullRender)
      expect(getFallback()).toBeInstanceOf(HTMLCanvasElement)
      expect(nullRender).not.toHaveBeenCalled()
    } finally {
      getCtxSpy.mockRestore()
    }
  })
})
