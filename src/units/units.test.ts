import { describe, expect, it, vi } from 'vitest'

import { CANONICAL_WORLD_ORDER } from '@/data'
import { ParticleSystem } from '@/engine/ParticleSystem'
import type { Attacker } from '@/entities/Attacker'
import type { Projectile } from '@/entities/Projectile'
import type { BattleContext } from '@/types'
import {
  BasicZombie,
  BerserkerDraugr,
  BucketheadZombie,
  Butter,
  CherryBomb,
  Chomper,
  ConeheadZombie,
  DraugrJarl,
  Einherjar,
  FenrirRaider,
  FirePea,
  FlameDrake,
  JotunnFrostbreaker,
  Kernel,
  KernelPult,
  MagmaJuggernaut,
  Pea,
  PeaShooter,
  PotatoMine,
  Repeater,
  ShieldwallDraugr,
  SmallTroll,
  SnowPea,
  SunFlower,
  Torchwood,
  Troll,
  Valkyrie,
  WallNut,
} from '@/units'

function createMockBattleContext(realm = 'svartalfheim', city = 'althjofs-wheel'): BattleContext {
  const attackers: Attacker[] = []
  const projectiles: Projectile[] = []
  const particles = new ParticleSystem()
  return {
    width: 1200,
    height: 600,
    realm,
    city,
    sun: 500,
    attackers,
    projectiles,
    particles,
    hasAttackerInRow: (row: number, minX = 0) =>
      attackers.some((a) => !a.markedForDeletion && a.row === row && a.x >= minX),
    updateUI: vi.fn(),
    addFloatingText: vi.fn(),
    computeOrdnanceDamage: (base: number) => base,
    registerOrdnanceCast: vi.fn(),
    triggerScreenShake: vi.fn(),
    handleEnemyArmorBreak: vi.fn(),
  }
}

describe('unit implementations (defenders, attackers, projectiles)', () => {
  it('updates and draws SunFlower across all nine realms', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!

    for (const realm of CANONICAL_WORLD_ORDER) {
      const game = createMockBattleContext(realm)
      const flower = new SunFlower(260, 120, 1, 0, realm)
      flower.update(10000, game)
      expect(game.sun).toBeGreaterThan(500)
      flower.draw(ctx)
      flower.flashTimer = 80
      flower.draw(ctx)
    }
  })

  it('updates and draws all combat and utility defenders', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const game = createMockBattleContext('svartalfheim', 'althjofs-wheel')

    const enemy = new BasicZombie(500, 120, 1)
    game.attackers.push(enemy)

    // Ranged shooters
    const peaShooter = new PeaShooter(260, 120, 1, 0)
    peaShooter.update(2000, game)
    peaShooter.draw(ctx)
    expect(game.projectiles.length).toBeGreaterThan(0)

    const snowPea = new SnowPea(260, 120, 1, 1)
    snowPea.update(2000, game)
    snowPea.draw(ctx)

    const repeater = new Repeater(260, 120, 1, 2)
    repeater.update(2000, game)
    repeater.update(250, game)
    repeater.draw(ctx)

    const einherjar = new Einherjar(260, 120, 1, 3)
    einherjar.update(2500, game)
    einherjar.draw(ctx)

    const kernelPult = new KernelPult(260, 120, 1, 4)
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.1)
    kernelPult.update(3500, game)
    randSpy.mockReturnValue(0.9)
    kernelPult.update(3500, game)
    kernelPult.draw(ctx)
    randSpy.mockRestore()

    // Draw all spawned projectiles (including Einherjar LightSpear!)
    for (const proj of game.projectiles) {
      proj.update(100, game)
      proj.draw(ctx)
    }

    // WallNut across full, damaged, and heavily cracked damage tiers
    const wall = new WallNut(340, 120, 1, 1)
    wall.update(100, game)
    wall.draw(ctx)
    wall.health = wall.maxHealth * 0.5
    wall.draw(ctx)
    wall.health = wall.maxHealth * 0.2
    wall.draw(ctx)

    // Torchwood igniting Pea into FirePea
    const torch = new Torchwood(380, 120, 1, 2)
    const pea = new Pea(390, 130, 1)
    game.projectiles.push(pea)
    torch.update(200, game)
    torch.draw(ctx)
    expect(game.projectiles.some((p) => p instanceof FirePea)).toBe(true)

    // PotatoMine arming and detonation
    const mine = new PotatoMine(480, 120, 1, 3)
    mine.draw(ctx) // unarmed
    mine.update(16000, game)
    mine.draw(ctx) // armed
    const nearEnemy = new BasicZombie(490, 120, 1)
    game.attackers.push(nearEnemy)
    mine.update(100, game)
    mine.draw(ctx)

    // Chomper biting, chewing, and digesting
    const chomper = new Chomper(420, 120, 1, 3)
    chomper.draw(ctx)
    const biteTarget = new BasicZombie(470, 120, 1)
    game.attackers.push(biteTarget)
    chomper.update(100, game)
    chomper.draw(ctx)
    chomper.update(45000, game)
    chomper.draw(ctx)

    // CherryBomb pulsing & exploding
    const bomb = new CherryBomb(500, 120, 1, 4)
    bomb.update(200, game)
    bomb.draw(ctx)
    bomb.update(2100, game)
    expect(bomb.markedForDeletion).toBe(true)

    // Valkyrie across waterway, forge, and Midgard realms
    for (const [realm, city] of [
      ['svartalfheim', 'althjofs-wheel'],
      ['svartalfheim', 'sindris-forge'],
      ['midgard', undefined],
    ] as const) {
      const ctxGame = createMockBattleContext(realm, city)
      const valk = new Valkyrie(200, 120, 1, realm, city)
      valk.update(120, ctxGame)
      valk.draw(ctx)
      valk.x = 2000
      valk.update(120, ctxGame)
      expect(valk.markedForDeletion).toBe(true)
    }
  })

  it('updates and draws every attacker variant across walking, eating, armor-broken, and slowed states', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const game = createMockBattleContext('svartalfheim', 'althjofs-wheel')

    const attackers: Attacker[] = [
      new BasicZombie(600, 100, 0),
      new ConeheadZombie(600, 100, 0),
      new BucketheadZombie(600, 100, 0),
      new SmallTroll(600, 100, 0),
      new Troll(600, 100, 0),
      new FenrirRaider(600, 100, 0),
      new BerserkerDraugr(600, 100, 0),
      new ShieldwallDraugr(600, 100, 0),
      new FlameDrake(600, 100, 0),
      new JotunnFrostbreaker(600, 100, 0),
      new DraugrJarl(600, 100, 0),
      new MagmaJuggernaut(600, 100, 0),
    ]

    for (const atk of attackers) {
      // Walking
      atk.update(150, game)
      atk.draw(ctx)

      // Eating / attacking
      atk.isEating = true
      atk.update(500, game)
      atk.draw(ctx)

      // Damaged -> trigger armor break / rage / low-hp visuals
      atk.takeDamage(Math.floor(atk.maxHealth * 0.65))
      atk.slowTimer = 2500
      atk.isSlowed = true
      atk.update(200, game)
      atk.draw(ctx)
    }
  })

  it('updates and draws Pea, FirePea, Kernel, and Butter projectiles', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const game = createMockBattleContext()

    const projectiles = [
      new Pea(300, 120, 1),
      new FirePea(300, 120, 1),
      new Kernel(300, 120, 1),
      new Butter(300, 120, 1),
    ]

    for (const p of projectiles) {
      p.update(100, game)
      p.draw(ctx)
      expect(p.x).toBeGreaterThan(300)
    }
  })
})
