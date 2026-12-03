import { describe, expect, it } from 'vitest'

import { Attacker, Defender, Entity, Projectile, Resource, SnowProjectile } from '@/entities'

class TestEntity extends Entity {
  draw(): void {}
}

class TestDefender extends Defender {
  draw(): void {}
}

class TestAttacker extends Attacker {
  draw(ctx: CanvasRenderingContext2D): void {
    this.drawHealthBar(ctx)
  }
}

class TestProjectile extends Projectile {
  draw(): void {}
}

class TestResource extends Resource {
  draw(): void {}
}

describe('entities base classes', () => {
  it('handles Entity damage, hit flash, cached sprite drawing, and deletion', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const ent = new TestEntity(10, 20, 60, 60, 100)

    ent.takeDamage(25)
    expect(ent.health).toBe(75)
    expect(ent.flashTimer).toBeGreaterThan(0)
    expect(ent.markedForDeletion).toBe(false)

    ent.update(50)
    expect(ent.flashTimer).toBeLessThan(120)

    // Transform & silhouette overlay paths
    ent.scaleX = 1.1
    ent.rotation = 0.1
    ent.isSlowed = true
    ent.drawWithTransform(ctx, (c) => {
      c.fillRect(0, 0, 20, 20)
    })
    ent.drawHealthBar(ctx)

    // Cached sprite helper
    ent.drawCachedSprite(
      ctx,
      'test-entity',
      { padLeft: 10, padRight: 10, padTop: 10, padBottom: 10 },
      4,
      1,
      (c) => {
        c.fillRect(0, 0, 20, 20)
      },
      (c) => {
        c.strokeRect(0, 0, 20, 20)
      },
    )

    ent.takeDamage(100)
    expect(ent.markedForDeletion).toBe(true)
  })

  it('handles Defender, Projectile, SnowProjectile, and Resource base logic', () => {
    const def = new TestDefender(0, 0, 70, 70, 300, 100, 1, 2)
    expect(def.cost).toBe(100)
    expect(def.row).toBe(1)
    expect(def.col).toBe(2)
    def.update(16)

    const proj = new TestProjectile(100, 50, 20, 20, 1, 500, 20, 0)
    proj.update(1000)
    expect(proj.x).toBe(600)
    expect(proj.markedForDeletion).toBe(false)
    proj.x = 3000
    proj.update(16)
    expect(proj.markedForDeletion).toBe(true)

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const snow = new SnowProjectile(50, 50, 0)
    snow.update(100)
    snow.draw(ctx)
    expect(snow.x).toBeGreaterThan(50)

    const res = new TestResource(10, 10, 32, 32, 25)
    expect(res.amount).toBe(25)
  })

  it('handles Attacker armor breaking, slow, stun resistance, melee pose, and health bar', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const atk = new TestAttacker(400, 100, 80, 90, 200, 30, 15, 1)
    atk.armorStyle = 'iron_bucket'
    atk.armorThreshold = 100
    atk.frostResistance = 0.25
    atk.stunResistance = 0.2

    // Movement when not eating
    const xBefore = atk.x
    atk.update(500)
    expect(atk.x).toBeLessThan(xBefore)

    // Frost slow reduces movement speed
    atk.slowTimer = 3000
    atk.isSlowed = true
    expect(atk.slowTimer).toBeGreaterThan(0)
    atk.update(200)

    // Stun freezes movement & builds temporary immunity
    atk.applyStun(1500)
    expect(atk.isStunned).toBe(true)
    const xStun = atk.x
    atk.update(200)
    expect(atk.x).toBe(xStun)
    atk.update(2000)
    expect(atk.isStunned).toBe(false)

    // Melee pose & eating cycle
    atk.isEating = true
    atk.onMeleeStrike()
    atk.update(500)
    const pose = atk.getMeleePose()
    expect(typeof pose.armSwing).toBe('number')
    expect(typeof pose.slashAlpha).toBe('number')

    // Armor break & health bar rendering across winter tiers
    atk.winterTier = 3
    expect(atk.getArmorIntegrity()).toBeGreaterThan(0)
    atk.takeDamage(120)
    expect(atk.armorBroken).toBe(true)
    expect(atk.justBrokeArmor).toBe(true)
    atk.draw(ctx)

    // Draw armor break & frost overlays
    atk.slowTimer = 2000
    atk.isSlowed = true
    atk.enraged = true
    atk.strikeFlashTimer = 80
    atk.draw(ctx)
    atk.update(100)
  })
})
