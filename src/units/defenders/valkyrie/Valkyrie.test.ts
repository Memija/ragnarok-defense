import { describe, expect, it, vi } from 'vitest'

import { createMockBattleContext, createTestCanvasContext } from '@/test/battle-context'

import { Valkyrie } from './Valkyrie'
import { drawCelestialValkyrie, drawForgeBolt, drawWaterwayRam } from './valkyrie-renderers'

describe('Valkyrie', () => {
  it('resolves realm/city variants and normalizes inputs', () => {
    expect(new Valkyrie(0, 120, 1, 'svartalfheim', 'althjofs-wheel').getVariant()).toBe('waterway')
    expect(new Valkyrie(0, 120, 1, ' SVARTALFHEIM ', ' Andvaris-Falls ').getVariant()).toBe(
      'waterway',
    )
    expect(new Valkyrie(0, 120, 1, 'svartalfheim', 'sindris-forge').getVariant()).toBe('forge')
    expect(new Valkyrie(0, 120, 1, 'svartalfheim').getVariant()).toBe('forge')
    expect(new Valkyrie(0, 120, 1).getVariant()).toBe('celestial')
    expect(new Valkyrie(0, 120, 1, '   ', '   ').realm).toBe('midgard')
    expect(new Valkyrie(0, 120, 1, 'midgard', 'althjofs-wheel').getVariant()).toBe('celestial')
  })

  it('moves horizontally and bobs symmetrically around baseY independently of frame rate', () => {
    const highFps = new Valkyrie(100, 200, 2, 'midgard')
    const lowFps = new Valkyrie(100, 200, 2, 'midgard')

    for (let i = 0; i < 10; i++) {
      highFps.update(10)
    }
    lowFps.update(100)

    expect(highFps.x).toBeCloseTo(185, 6)
    expect(lowFps.x).toBeCloseTo(185, 6)
    expect(highFps.y).toBeCloseTo(lowFps.y, 6)
    expect(Math.abs(highFps.y - 200)).toBeLessThanOrEqual(8)

    // Non-positive deltaTime must not move backward or advance animTimer
    const beforeX = highFps.x
    const beforeTimer = highFps.animTimer
    highFps.update(-50)
    expect(highFps.x).toBe(beforeX)
    expect(highFps.animTimer).toBe(beforeTimer)
  })

  it('emits variant-specific trail particles and skips emission when gated or without game', () => {
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.05)

    try {
      const waterwayGame = createMockBattleContext('svartalfheim', 'andvaris-falls')
      const emitWaterway = vi.spyOn(waterwayGame.particles, 'emit')
      const waterway = new Valkyrie(200, 120, 1, 'svartalfheim', 'andvaris-falls')
      waterway.update(16, waterwayGame)
      expect(emitWaterway).toHaveBeenCalledWith(
        expect.any(Number),
        expect.any(Number),
        '#2dd4bf',
        4,
        3,
        2,
        200,
      )
      expect(emitWaterway).toHaveBeenCalledWith(
        expect.any(Number),
        expect.any(Number),
        '#e0f2fe',
        3,
        2,
        2,
        180,
      )

      const forgeGame = createMockBattleContext('svartalfheim', 'sindris-forge')
      const emitForge = vi.spyOn(forgeGame.particles, 'emit')
      const forge = new Valkyrie(200, 120, 1, 'svartalfheim', 'sindris-forge')
      forge.update(16, forgeGame)
      expect(emitForge).toHaveBeenCalledWith(
        expect.any(Number),
        expect.any(Number),
        '#ff8c00',
        4,
        3,
        2,
        220,
      )

      const celestialGame = createMockBattleContext('asgard')
      const emitCelestial = vi.spyOn(celestialGame.particles, 'emit')
      const celestial = new Valkyrie(200, 120, 1, 'asgard')
      celestial.update(16, celestialGame)
      expect(emitCelestial).toHaveBeenCalledWith(
        expect.any(Number),
        expect.any(Number),
        '#fff59d',
        5,
        3,
        2,
        300,
      )

      // Zero deltaTime emits nothing
      emitCelestial.mockClear()
      celestial.update(0, celestialGame)
      expect(emitCelestial).not.toHaveBeenCalled()

      // Random roll above threshold emits nothing
      randSpy.mockReturnValue(0.99)
      celestial.update(16, celestialGame)
      expect(emitCelestial).not.toHaveBeenCalled()
    } finally {
      randSpy.mockRestore()
    }
  })

  it('marks for deletion past viewport or fallback bounds and ignores updates once deleted', () => {
    const game = createMockBattleContext('svartalfheim', 'althjofs-wheel')
    const valk = new Valkyrie(game.width + 50, 120, 1, 'svartalfheim', 'althjofs-wheel')
    valk.update(100, game)
    expect(valk.markedForDeletion).toBe(true)

    const frozenX = valk.x
    const emitSpy = vi.spyOn(game.particles, 'emit')
    valk.update(100, game)
    expect(valk.x).toBe(frozenX)
    expect(emitSpy).not.toHaveBeenCalled()

    // Fallback off-screen boundary (2560) when no game context is supplied
    const standalone = new Valkyrie(2500, 120, 0, 'midgard')
    standalone.update(50)
    expect(standalone.markedForDeletion).toBe(false)
    standalone.update(100)
    expect(standalone.markedForDeletion).toBe(true)
  })

  it('draws every variant and preserves canvas save/restore balance', () => {
    const ctx = createTestCanvasContext()
    const saveSpy = vi.spyOn(ctx, 'save')
    const restoreSpy = vi.spyOn(ctx, 'restore')

    const variants: ReadonlyArray<readonly [string, string | undefined]> = [
      ['svartalfheim', 'althjofs-wheel'],
      ['svartalfheim', 'andvaris-falls'],
      ['svartalfheim', 'sindris-forge'],
      ['midgard', undefined],
    ]

    for (const [realm, city] of variants) {
      saveSpy.mockClear()
      restoreSpy.mockClear()
      const valk = new Valkyrie(200, 120, 1, realm, city)
      valk.update(60)
      valk.draw(ctx)
      expect(saveSpy.mock.calls.length).toBeGreaterThanOrEqual(1)
      expect(restoreSpy.mock.calls.length).toBe(saveSpy.mock.calls.length)
    }

    // Direct renderer calls also isolate canvas state
    for (const render of [
      () => drawWaterwayRam(ctx, 100, 100, 1.5),
      () => drawForgeBolt(ctx, 100, 100),
      () => drawCelestialValkyrie(ctx, 100, 100, 1.5),
    ]) {
      saveSpy.mockClear()
      restoreSpy.mockClear()
      render()
      expect(saveSpy.mock.calls.length).toBeGreaterThanOrEqual(1)
      expect(restoreSpy.mock.calls.length).toBe(saveSpy.mock.calls.length)
    }
  })
})
