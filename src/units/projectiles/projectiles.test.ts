import { describe, expect, it, vi } from 'vitest'

import { createMockBattleContext, createTestCanvasContext } from '@/test/battle-context'
import { Butter, FirePea, Kernel, LightSpear, Pea } from '@/units/projectiles'

describe('unit projectiles', () => {
  it('updates, draws, and preserves expected combat stats for every projectile class', () => {
    const ctx = createTestCanvasContext()
    const game = createMockBattleContext()
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.1)

    try {
      const cases = [
        { proj: new Pea(300, 120, 1), damage: 20, speed: 300 },
        { proj: new FirePea(300, 120, 1), damage: 40, speed: 300 },
        { proj: new Kernel(300, 120, 1), damage: 20, speed: 300 },
        { proj: new Butter(300, 120, 1), damage: 40, speed: 300 },
        { proj: new LightSpear(300, 120, 1), damage: 45, speed: 380 },
      ]

      for (const { proj, damage, speed } of cases) {
        expect(proj.damage).toBe(damage)
        expect(proj.speed).toBe(speed)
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
})
