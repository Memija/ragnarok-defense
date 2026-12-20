import { describe, expect, it, vi } from 'vitest'

import { CANONICAL_WORLD_ORDER, getRealmCurrency } from '@/data'
import { SoundManager } from '@/engine/audio'
import { createMockBattleContext, createTestCanvasContext } from '@/test/battle-context'

import {
  drawHelheimProducer,
  drawJotunheimProducer,
  drawMuspelheimProducer,
  drawNiflheimProducer,
} from './outer-realms'
import { SunFlower } from './SunFlower'
import {
  drawAlfheimProducer,
  drawAsgardProducer,
  drawMidgardProducer,
  drawSvartalfheimProducer,
  drawVanaheimProducer,
} from './upper-realms'

describe('SunFlower', () => {
  it('normalizes explicit realms and inherits active game.realm when omitted or blank', () => {
    const explicit = new SunFlower(260, 120, 1, 0, '  ASGARD ')
    expect(explicit.realm).toBe('asgard')
    expect(explicit.currentRealm).toBe('asgard')

    // Explicit realm stays pinned even when updated inside another realm's BattleContext
    const forgeGame = createMockBattleContext('svartalfheim', 'sindris-forge')
    explicit.update(100, forgeGame)
    expect(explicit.currentRealm).toBe('asgard')

    // Omitted or blank realm defers to game.realm and falls back safely to midgard
    const contextual = new SunFlower(260, 120, 1, 0, '   ')
    expect(contextual.realm).toBeUndefined()
    expect(contextual.currentRealm).toBe('midgard')

    contextual.update(100, forgeGame)
    expect(contextual.currentRealm).toBe('svartalfheim')

    const blankRealmGame = createMockBattleContext('   ')
    contextual.update(100, blankRealmGame)
    expect(contextual.currentRealm).toBe('midgard')

    // Standalone update without game context does not throw or advance produceTimer
    const timerBefore = contextual.produceTimer
    contextual.update(500)
    expect(contextual.produceTimer).toBe(timerBefore)
    expect(contextual.currentRealm).toBe('midgard')
  })

  it('produces currency on exact initial (5s) and recurring (10s) cadences with side effects', () => {
    const game = createMockBattleContext('asgard')
    const playSunSpy = vi.spyOn(SoundManager.getInstance(), 'playSun')
    const emitSpy = vi.spyOn(game.particles, 'emit')
    const flower = new SunFlower(260, 120, 1, 0, 'asgard')
    const currency = getRealmCurrency('asgard')

    // Starts half-charged (5000 / 10000): 4999ms must not trigger
    flower.update(4999, game)
    expect(game.sun).toBe(500)
    expect(game.updateUI).not.toHaveBeenCalled()

    // Crossing 10000ms triggers +25, UI update, floating text, particles, and SFX
    flower.update(1, game)
    expect(game.sun).toBe(525)
    expect(flower.produceTimer).toBe(0)
    expect(game.updateUI).toHaveBeenCalledTimes(1)
    expect(game.addFloatingText).toHaveBeenCalledWith(
      260 + flower.width * 0.5,
      120,
      `+25 ${currency.symbol}`,
      currency.color,
      true,
    )
    expect(emitSpy).toHaveBeenCalled()
    expect(playSunSpy).toHaveBeenCalledTimes(1)

    // Next burst requires a full 10000ms
    flower.update(9999, game)
    expect(game.sun).toBe(525)
    flower.update(1, game)
    expect(game.sun).toBe(550)

    // Negative deltaTime does not rewind produceTimer or animTimer
    const timerSnap = flower.produceTimer
    const animSnap = flower.animTimer
    flower.update(-500, game)
    expect(flower.produceTimer).toBe(timerSnap)
    expect(flower.animTimer).toBe(animSnap)

    // Marked-for-deletion entity ignores subsequent updates completely
    flower.markedForDeletion = true
    flower.update(10000, game)
    expect(game.sun).toBe(550)
  })

  it('updates, emits particles, and draws across all nine realms plus unknown fallback', () => {
    const ctx = createTestCanvasContext()

    for (const realm of [...CANONICAL_WORLD_ORDER, 'unknown-realm']) {
      const game = createMockBattleContext(realm)
      const emitSpy = vi.spyOn(game.particles, 'emit')
      const flower = new SunFlower(260, 120, 1, 0, realm)

      flower.update(5000, game)
      expect(game.sun).toBe(525)
      expect(emitSpy).toHaveBeenCalled()

      flower.draw(ctx)
      flower.flashTimer = 80
      flower.draw(ctx)
    }
  })

  it('isolates canvas save/restore state across every realm producer renderer', () => {
    const ctx = createTestCanvasContext()
    const saveSpy = vi.spyOn(ctx, 'save')
    const restoreSpy = vi.spyOn(ctx, 'restore')
    const midgardCurrency = getRealmCurrency('midgard')

    const renders = [
      () => drawMidgardProducer(ctx, 100, 100, 0.5, midgardCurrency),
      // Cover both dropPhase < 0.95 (t = 0.2 -> 0.32) and dropPhase >= 0.95 (t = 0.6 -> 0.96)
      () => drawAsgardProducer(ctx, 100, 100, 0.2),
      () => drawAsgardProducer(ctx, 100, 100, 0.6),
      () => drawSvartalfheimProducer(ctx, 100, 100, 0.5),
      () => drawAlfheimProducer(ctx, 100, 100, 0.5),
      () => drawVanaheimProducer(ctx, 100, 100, 0.5),
      () => drawJotunheimProducer(ctx, 100, 100, 0.5),
      () => drawNiflheimProducer(ctx, 100, 100, 0.5),
      () => drawMuspelheimProducer(ctx, 100, 100, 0.5),
      () => drawHelheimProducer(ctx, 100, 100, 0.5),
    ]

    for (const render of renders) {
      saveSpy.mockClear()
      restoreSpy.mockClear()
      render()
      expect(saveSpy.mock.calls.length).toBeGreaterThanOrEqual(1)
      expect(restoreSpy.mock.calls.length).toBe(saveSpy.mock.calls.length)
    }
  })
})
