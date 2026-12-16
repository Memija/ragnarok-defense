import { describe, expect, it, vi } from 'vitest'

import { CANONICAL_WORLD_ORDER } from '@/data'
import { SnowProjectile } from '@/entities/SnowProjectile'
import { createMockBattleContext, createTestCanvasContext } from '@/test/battle-context'
import { BasicZombie } from '@/units/attackers'
import {
  CherryBomb,
  Chomper,
  Einherjar,
  KernelPult,
  PeaShooter,
  PotatoMine,
  Repeater,
  SnowPea,
  SunFlower,
  Torchwood,
  Valkyrie,
  WallNut,
} from '@/units/defenders'
import { Butter, FirePea, Kernel, LightSpear, Pea } from '@/units/projectiles'

describe('unit defenders', () => {
  it('updates and draws SunFlower across all nine realms and inherits game.realm when omitted', () => {
    const ctx = createTestCanvasContext()

    for (const realm of CANONICAL_WORLD_ORDER) {
      const game = createMockBattleContext(realm)
      const flower = new SunFlower(260, 120, 1, 0, realm)
      flower.update(10000, game)
      expect(game.sun).toBeGreaterThan(500)
      flower.draw(ctx)
      flower.flashTimer = 80
      flower.draw(ctx)
    }

    // Inherit realm from active BattleContext when realm argument is omitted
    const forgeGame = createMockBattleContext('svartalfheim', 'sindris-forge')
    const contextualFlower = new SunFlower(260, 120, 1, 0)
    contextualFlower.update(100, forgeGame)
    expect(contextualFlower.currentRealm).toBe('svartalfheim')
    expect(() => contextualFlower.update(100)).not.toThrow()
  })

  it('fires projectiles from PeaShooter, SnowPea, Repeater, Einherjar, and KernelPult', () => {
    const ctx = createTestCanvasContext()
    const game = createMockBattleContext('svartalfheim', 'althjofs-wheel')
    game.attackers.push(new BasicZombie(500, 120, 1))

    const peaShooter = new PeaShooter(260, 120, 1, 0)
    peaShooter.update(600, game)
    peaShooter.draw(ctx) // charge glow branch
    peaShooter.update(1500, game)
    peaShooter.draw(ctx)
    expect(game.projectiles.some((p) => p instanceof Pea)).toBe(true)

    const snowPea = new SnowPea(260, 120, 1, 1)
    snowPea.update(600, game)
    snowPea.draw(ctx) // charge glow branch
    snowPea.update(1500, game)
    snowPea.draw(ctx)
    expect(game.projectiles.some((p) => p instanceof SnowProjectile)).toBe(true)

    const repeater = new Repeater(260, 120, 1, 2)
    repeater.update(1600, game)
    repeater.draw(ctx) // firing second shot glow
    repeater.update(200, game)
    repeater.draw(ctx)

    const einherjar = new Einherjar(260, 120, 1, 3)
    einherjar.update(2500, game)
    einherjar.draw(ctx)
    expect(game.projectiles.some((p) => p instanceof LightSpear)).toBe(true)

    const kernelPult = new KernelPult(260, 120, 1, 4)
    const randSpy = vi.spyOn(Math, 'random')
    try {
      randSpy.mockReturnValue(0.1)
      kernelPult.update(3500, game)
      kernelPult.draw(ctx) // recoil state
      randSpy.mockReturnValue(0.9)
      kernelPult.update(3500, game)
      kernelPult.recoilX = 0
      kernelPult.draw(ctx) // ready state
    } finally {
      randSpy.mockRestore()
    }
    expect(game.projectiles.some((p) => p instanceof Butter)).toBe(true)
    expect(game.projectiles.some((p) => p instanceof Kernel)).toBe(true)

    // Resets fire timers cleanly when row has no attackers
    game.attackers.length = 0
    peaShooter.update(200, game)
    einherjar.update(200, game)
    kernelPult.update(200, game)
    expect(peaShooter.fireTimer).toBe(0)
    expect(einherjar.fireTimer).toBe(0)
    expect(kernelPult.fireTimer).toBe(0)
  })

  it('draws WallNut across all three damage tiers and ignites live projectiles with Torchwood', () => {
    const ctx = createTestCanvasContext()
    const game = createMockBattleContext('svartalfheim', 'althjofs-wheel')

    const wall = new WallNut(340, 120, 1, 1)
    wall.update(100, game)
    wall.draw(ctx)
    wall.health = wall.maxHealth * 0.5
    wall.draw(ctx)
    wall.health = wall.maxHealth * 0.2
    wall.draw(ctx)

    const torch = new Torchwood(380, 120, 1, 2)
    const livePea = new Pea(390, 130, 1)
    const liveSnow = new SnowProjectile(395, 130, 1)
    const deadPea = new Pea(390, 130, 1)
    deadPea.markedForDeletion = true
    game.projectiles.push(livePea, liveSnow, deadPea)

    torch.update(200, game)
    torch.draw(ctx)
    expect(game.projectiles[0]).toBeInstanceOf(FirePea)
    expect(game.projectiles[1]).toBeInstanceOf(FirePea)
    // Already-deleted projectile must not be resurrected as a FirePea
    expect(game.projectiles[2]).toBe(deadPea)
    expect(game.projectiles[2].markedForDeletion).toBe(true)
  })

  it('arms PotatoMine, cycles Chomper digestion, and detonates CherryBomb safely', () => {
    const ctx = createTestCanvasContext()
    const game = createMockBattleContext('svartalfheim', 'althjofs-wheel')

    // PotatoMine: unarmed -> armed
    const mine = new PotatoMine(480, 120, 1, 3)
    expect(mine.isArmed).toBe(false)
    mine.update(5000, game)
    mine.draw(ctx) // unarmed/arming
    mine.update(8000, game)
    expect(mine.isArmed).toBe(true)
    mine.draw(ctx) // armed cached sprite

    // Chomper: ready -> digesting -> ready again
    const chomper = new Chomper(420, 120, 1, 3)
    chomper.draw(ctx) // ready
    chomper.isDigesting = true
    chomper.update(5000, game)
    expect(chomper.isDigesting).toBe(true)
    chomper.draw(ctx) // digesting sprite + progress arc
    chomper.update(16000, game)
    expect(chomper.isDigesting).toBe(false)
    expect(chomper.digestTimer).toBe(0)

    // CherryBomb: damages live nearby enemies, skips already-deleted ones, and is idempotent
    const liveTarget = new BasicZombie(510, 120, 1)
    const deadTarget = new BasicZombie(510, 120, 1)
    deadTarget.markedForDeletion = true
    const farTarget = new BasicZombie(900, 120, 1)
    game.attackers.push(liveTarget, deadTarget, farTarget)

    const bomb = new CherryBomb(500, 120, 1, 4)
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.05)
    try {
      bomb.update(300, game)
      bomb.draw(ctx)
      bomb.update(1800, game)
    } finally {
      randSpy.mockRestore()
    }
    expect(bomb.exploded).toBe(true)
    expect(bomb.markedForDeletion).toBe(true)
    expect(liveTarget.markedForDeletion).toBe(true)
    expect(deadTarget.health).toBe(deadTarget.maxHealth)
    expect(farTarget.health).toBe(farTarget.maxHealth)

    // Subsequent updates after explosion are no-ops
    const scaleAfterBlast = bomb.scaleX
    bomb.update(500, game)
    expect(bomb.scaleX).toBe(scaleAfterBlast)

    // Dampened ordnance floating text branch
    const dampenedGame = createMockBattleContext('svartalfheim', 'althjofs-wheel')
    dampenedGame.computeOrdnanceDamage = () => 400
    dampenedGame.attackers.push(new BasicZombie(510, 120, 1))
    const dampBomb = new CherryBomb(500, 120, 1, 4)
    dampBomb.update(2100, dampenedGame)
    expect(dampenedGame.addFloatingText).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number),
      '-400 ❄️',
      '#7dd3fc',
      true,
    )
  })

  it('updates and draws Valkyrie variants across waterway, forge, and Midgard realms', () => {
    const ctx = createTestCanvasContext()
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.1)

    try {
      for (const [realm, city] of [
        ['svartalfheim', 'althjofs-wheel'],
        ['svartalfheim', 'sindris-forge'],
        ['midgard', undefined],
      ] as const) {
        const game = createMockBattleContext(realm, city)
        const valk = new Valkyrie(200, 120, 1, realm, city)
        valk.update(120, game)
        valk.draw(ctx)
        valk.x = 2000
        valk.update(120, game)
        expect(valk.markedForDeletion).toBe(true)
      }
    } finally {
      randSpy.mockRestore()
    }
  })
})
