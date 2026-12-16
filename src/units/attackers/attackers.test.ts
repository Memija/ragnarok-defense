import { describe, expect, it } from 'vitest'

import type { Attacker } from '@/entities/Attacker'
import { createMockBattleContext, createTestCanvasContext } from '@/test/battle-context'
import {
  BasicZombie,
  BerserkerDraugr,
  BucketheadZombie,
  ConeheadZombie,
  DraugrJarl,
  FenrirRaider,
  FlameDrake,
  JotunnFrostbreaker,
  MagmaJuggernaut,
  ShieldwallDraugr,
  SmallTroll,
  Troll,
} from '@/units/attackers'

describe('unit attackers', () => {
  it('updates and draws all 12 attacker variants across walking, eating, damaged, and slowed states', () => {
    const ctx = createTestCanvasContext()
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
      expect(atk.getHeadClearance()).toBeGreaterThan(0)

      // Walking
      atk.update(150, game)
      atk.draw(ctx)

      // Eating / attacking with melee strike flash
      atk.isEating = true
      atk.strikeFlashTimer = 180
      atk.update(500, game)
      atk.draw(ctx)

      // Mid-armor damage tier
      atk.takeDamage(Math.floor(atk.maxHealth * 0.35))
      atk.draw(ctx)

      // Heavy damage -> triggers armor break / rage / low-hp visuals
      atk.takeDamage(Math.floor(atk.maxHealth * 0.45))
      atk.slowTimer = 2500
      atk.isSlowed = true
      atk.update(200, game)
      atk.draw(ctx)
    }
  })

  it('applies elemental and armor projectile damage modifiers accurately', () => {
    // JotunnFrostbreaker: fire +30% and ice -15% while armored, normal when armor breaks
    const frost = new JotunnFrostbreaker(600, 100, 0)
    expect(frost.modifyProjectileDamage(40, true, false, false)).toBe(52)
    expect(frost.modifyProjectileDamage(20, false, false, true)).toBe(17)
    expect(frost.modifyProjectileDamage(20, false, false, false)).toBe(20)
    frost.takeDamage(frost.maxHealth - frost.armorThreshold)
    expect(frost.hasArmor()).toBe(false)
    expect(frost.modifyProjectileDamage(40, true, false, false)).toBe(40)

    // MagmaJuggernaut: ice +25% thermal shock, fire -20%
    const magma = new MagmaJuggernaut(600, 100, 0)
    expect(magma.modifyProjectileDamage(20, false, false, true)).toBe(25)
    expect(magma.modifyProjectileDamage(40, true, false, false)).toBe(32)
    expect(magma.modifyProjectileDamage(20, false, false, false)).toBe(20)

    // ShieldwallDraugr: fire +25%, stun unreduced, kinetic -28%, speeds up 1.45x once unshielded
    const shield = new ShieldwallDraugr(600, 100, 0)
    expect(shield.getEffectiveSpeed()).toBe(shield.speed)
    expect(shield.modifyProjectileDamage(40, true, false)).toBe(50)
    expect(shield.modifyProjectileDamage(40, false, true)).toBe(40)
    expect(shield.modifyProjectileDamage(20, false, false)).toBe(14)
    shield.takeDamage(shield.maxHealth - shield.armorThreshold)
    expect(shield.hasArmor()).toBe(false)
    expect(shield.modifyProjectileDamage(20, false, false)).toBe(20)
    expect(shield.getEffectiveSpeed()).toBeCloseTo(shield.speed * 1.45)

    // DraugrJarl: stun unreduced, fire 0.92x, standard 0.8x while armored; enrages on armor break
    const jarl = new DraugrJarl(600, 100, 0)
    expect(jarl.getEffectiveSpeed()).toBe(jarl.speed)
    expect(jarl.getEffectiveAttackRate()).toBe(jarl.attackRate)
    expect(jarl.modifyProjectileDamage(40, false, true)).toBe(40)
    expect(jarl.modifyProjectileDamage(40, true, false)).toBe(37)
    expect(jarl.modifyProjectileDamage(20, false, false)).toBe(16)
    jarl.takeDamage(jarl.maxHealth - jarl.armorThreshold)
    expect(jarl.enraged).toBe(true)
    expect(jarl.modifyProjectileDamage(20, false, false)).toBe(20)
    expect(jarl.getEffectiveSpeed()).toBeCloseTo(jarl.speed * 1.44)
    expect(jarl.getEffectiveAttackRate()).toBeLessThan(jarl.attackRate)
  })

  it('triggers BerserkerDraugr rage at <=65% HP and adjusts armored head clearance', () => {
    const berserker = new BerserkerDraugr(600, 100, 0)
    expect(berserker.enraged).toBe(false)
    expect(berserker.getEffectiveSpeed()).toBe(berserker.speed)
    expect(berserker.getEffectiveAttackRate()).toBe(berserker.attackRate)

    berserker.takeDamage(Math.ceil(berserker.maxHealth * 0.4))
    expect(berserker.enraged).toBe(true)
    expect(berserker.getEffectiveSpeed()).toBeCloseTo(berserker.speed * 1.52)
    expect(berserker.getEffectiveAttackRate()).toBeLessThan(berserker.attackRate)

    const cone = new ConeheadZombie(600, 100, 0)
    expect(cone.getHeadClearance()).toBe(34)
    cone.takeDamage(cone.maxHealth - cone.armorThreshold)
    expect(cone.getHeadClearance()).toBe(16)

    const bucket = new BucketheadZombie(600, 100, 0)
    expect(bucket.getHeadClearance()).toBe(21)
    bucket.takeDamage(bucket.maxHealth - bucket.armorThreshold)
    expect(bucket.getHeadClearance()).toBe(16)
  })
})
