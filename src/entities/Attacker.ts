import type { SpriteBounds } from '@/engine/EntitySpriteCache'
import type { BattleContext } from '@/types'

import { drawAttackerHealthBar } from './attacker-health-bar'
import { Entity } from './Entity'

export type EnemyVisualKind =
  | 'basic'
  | 'conehead'
  | 'buckethead'
  | 'small_troll'
  | 'troll'
  | 'fenrir_wolf'
  | 'berserker'
  | 'shieldbearer'
  | 'flame_drake'
  | 'frost_giant'
  | 'draugr_jarl'
  | 'magma_juggernaut'

export type EnemyAttackStyle = 'blade' | 'blunt' | 'heavy' | 'bite' | 'fire_breath'

export type EnemyArmorStyle =
  'none' | 'bronze_cone' | 'iron_bucket' | 'tower_shield' | 'frost_helm' | 'runic_plate'

export interface MeleePose {
  armSwing: number
  bodyLean: number
  jawOpen: number
  slashAlpha: number
}

export type AttackerInitArgs = [
  x: number,
  y: number,
  width: number,
  height: number,
  health: number,
  speed: number,
  damage: number,
  row: number,
]

export abstract class Attacker extends Entity {
  speed: number
  damage: number
  row: number
  isEating = false
  slowTimer = 0
  isStunned = false
  stunTimer = 0
  attackTimer = 0
  attackRate = 1250

  enemyKind: EnemyVisualKind = 'basic'
  attackStyle: EnemyAttackStyle = 'blade'
  armorStyle: EnemyArmorStyle = 'none'
  armorThreshold = 0
  armorBroken = false
  justBrokeArmor = false

  attackReach = 0
  isFlying = false
  enraged = false
  justEnraged = false
  frostResistance = 0
  stunResistance = 0
  stunImmunityTimer = 0
  winterTier = 0

  mass = 1.0
  animOffset: number
  hitTilt = 0
  strikeFlashTimer = 0
  swallowed = false
  overkilled = false
  private lastStepSign = 0
  private readonly cachedPose: MeleePose = { armSwing: 0, bodyLean: 0, jawOpen: 0, slashAlpha: 0 }

  constructor(...args: AttackerInitArgs) {
    const [x, y, width, height, health, speed, damage, row] = args
    super(x, y, width, height, health)
    this.speed = speed
    this.damage = damage
    this.row = row
    this.animOffset = Math.random() * 1000
  }

  getAnimTime(): number {
    return this.animTimer + this.animOffset
  }

  hasArmor(): boolean {
    return this.armorThreshold > 0 && this.health > this.armorThreshold
  }

  getArmorIntegrity(): number {
    if (!this.hasArmor() || this.maxHealth <= this.armorThreshold) {
      return 0
    }
    return Math.max(
      0,
      Math.min(1, (this.health - this.armorThreshold) / (this.maxHealth - this.armorThreshold)),
    )
  }

  override getHeadClearance(): number {
    return 14
  }

  getEffectiveSpeed(): number {
    return this.speed
  }

  getEffectiveAttackRate(): number {
    return this.attackRate
  }

  modifyProjectileDamage(
    amount: number,
    _isFire: boolean,
    _isStunning: boolean,
    _isIce?: boolean,
  ): number {
    return amount
  }

  applyStun(baseDurationMs: number): boolean {
    if (this.isStunned || this.stunImmunityTimer > 0 || this.stunResistance >= 0.96) {
      return false
    }
    const dur = Math.round(baseDurationMs * (1 - this.stunResistance))
    if (dur <= 140) {
      return false
    }
    this.stunTimer = dur
    this.isStunned = true
    return true
  }

  override takeDamage(amount: number): void {
    const hadArmor = this.hasArmor()
    super.takeDamage(amount)

    if (amount >= 180) {
      this.overkilled = true
    }

    const clampedAmt = Math.min(amount, 80)
    this.recoilX = Math.min(12, this.recoilX + (3.8 + clampedAmt * 0.065) / this.mass)
    const jolt = Math.min(0.14, (0.065 + clampedAmt * 0.001) / Math.sqrt(this.mass))
    this.scaleX = 1 - jolt * 0.85
    this.scaleY = 1 + jolt
    this.hitTilt = Math.min(0.24, this.hitTilt + 0.11 / this.mass)

    if (hadArmor && !this.hasArmor() && !this.armorBroken) {
      this.armorBroken = true
      this.justBrokeArmor = true
      this.recoilX = Math.min(15, this.recoilX + 5.5)
      this.hitTilt = 0.26
      this.scaleX = 0.86
      this.scaleY = 1.14
    }
  }

  onMeleeStrike(): void {
    this.strikeFlashTimer = 220
    this.recoilX = -5.5 / Math.sqrt(this.mass)
    this.scaleX = 1.09
    this.scaleY = 0.93
  }

  getMeleePose(): MeleePose {
    const out = this.cachedPose
    if (!this.isEating) {
      if (this.strikeFlashTimer > 0) {
        const s = this.strikeFlashTimer / 220
        out.armSwing = -0.75 * s
        out.bodyLean = -0.08 * s
        out.jawOpen = 0.3 * s
        out.slashAlpha = s
        return out
      }
      out.armSwing = 0
      out.bodyLean = 0
      out.jawOpen = 0
      out.slashAlpha = 0
      return out
    }

    const slashAlpha = this.strikeFlashTimer > 0 ? this.strikeFlashTimer / 220 : 0
    const p = Math.max(
      0,
      Math.min(1, this.attackTimer / Math.max(1, this.getEffectiveAttackRate())),
    )

    if (p < 0.22 && this.strikeFlashTimer > 0) {
      const tVal = p / 0.22
      const ease = tVal * tVal * (3 - 2 * tVal)
      out.armSwing = -0.82 * (1 - ease) + 0.05 * ease
      out.bodyLean = -0.12 * (1 - ease)
      out.jawOpen = 0.4 * (1 - ease)
      out.slashAlpha = slashAlpha
      return out
    }

    if (p < 0.8) {
      const tVal = Math.max(0, (p - 0.1) / 0.7)
      const windup = Math.sin(tVal * Math.PI * 0.5)
      out.armSwing = windup * 0.98
      out.bodyLean = windup * 0.09
      out.jawOpen = Math.max(0, (tVal - 0.25) / 0.75)
      out.slashAlpha = slashAlpha
      return out
    }

    const strikeT = (p - 0.8) / 0.2
    const fast = strikeT * strikeT
    out.armSwing = 0.98 * (1 - fast) - 0.88 * fast
    out.bodyLean = 0.09 * (1 - fast) - 0.14 * fast
    out.jawOpen = 1 - strikeT * 0.25
    out.slashAlpha = Math.max(slashAlpha, strikeT * 0.65)
    return out
  }

  protected getStrideCadenceMultiplier(stridePhase: number): number {
    if (this.enemyKind === 'fenrir_wolf') {
      return 1 + 0.26 * Math.cos(stridePhase * 2)
    }
    if (this.enemyKind === 'small_troll') {
      return 1 + 0.22 * Math.cos(stridePhase * 2)
    }
    if (
      this.enemyKind === 'troll' ||
      this.enemyKind === 'frost_giant' ||
      this.enemyKind === 'magma_juggernaut'
    ) {
      return 1 + 0.3 * Math.sin(stridePhase * 2)
    }
    if (this.enemyKind === 'draugr_jarl') {
      return 1 + (this.enraged ? 0.24 : 0.2) * Math.sin(stridePhase * 2)
    }
    if (this.enemyKind === 'flame_drake') {
      return 1 + 0.14 * Math.sin(stridePhase)
    }
    return 1 + 0.18 * Math.sin(stridePhase * 2)
  }

  private getStridePeriod(): number {
    switch (this.enemyKind) {
      case 'magma_juggernaut':
        return 235
      case 'frost_giant':
        return 220
      case 'troll':
        return 210
      case 'draugr_jarl':
        return this.enraged ? 120 : 172
      case 'fenrir_wolf':
        return 92
      case 'berserker':
        return this.enraged ? 96 : 128
      case 'small_troll':
        return 115
      case 'flame_drake':
        return 140
      default:
        return 150
    }
  }

  private emitStepParticles(game: BattleContext, stepSign: number): void {
    if (this.isFlying) {
      if (Math.random() < 0.65) {
        game.particles.emit(
          this.x + this.width * 0.55,
          this.y + this.height * 0.55,
          '#fb923c',
          2,
          1.4,
          2.0,
          260,
          -0.02,
        )
      }
      return
    }
    const footX = this.x + this.width * 0.5 + (stepSign > 0 ? -6 : 6)
    const footY = this.y + this.height - 3
    if (this.enemyKind === 'magma_juggernaut') {
      game.particles.emit(footX, footY, '#f97316', 4, 2.5, 2.8, 340, -0.02)
      game.particles.emit(footX, footY, '#44403c', 4, 2.2, 2.8, 300, 0.04)
    } else if (this.enemyKind === 'frost_giant') {
      game.particles.emit(footX, footY, '#bae6fd', 4, 2.4, 2.6, 320, 0.02)
      game.particles.emit(footX, footY, '#38bdf8', 3, 1.8, 2.2, 260, 0.01)
    } else if (this.enemyKind === 'troll') {
      game.particles.emit(footX, footY, '#64748b', 5, 2.4, 2.8, 320, 0.04)
      game.particles.emit(footX, footY, '#78716c', 3, 1.8, 2.2, 260, 0.02)
    } else if (this.enemyKind === 'draugr_jarl') {
      game.particles.emit(
        footX,
        footY,
        this.enraged ? '#ef4444' : '#eab308',
        3,
        2.0,
        2.2,
        260,
        0.01,
      )
      game.particles.emit(footX, footY, '#475569', 2, 1.6, 2.0, 240, 0.03)
    } else if (this.enemyKind === 'fenrir_wolf') {
      game.particles.emit(footX, footY, '#7dd3fc', 3, 1.8, 2.0, 220, 0.01)
    } else if (this.enemyKind === 'berserker' && this.enraged) {
      game.particles.emit(footX, footY, '#f97316', 3, 2.0, 2.2, 250, -0.01)
    } else if (Math.random() < 0.55) {
      const dustColor = this.winterTier >= 2 || this.isSlowed ? '#bae6fd' : '#57534e'
      game.particles.emit(footX, footY, dustColor, 2, 1.5, 2, 240, 0.02)
    }
    if (this.winterTier >= 2 && Math.random() < 0.5) {
      game.particles.emit(footX, footY - 4, '#e0f2fe', 2, 1.6, 2.0, 260, -0.01)
    }
  }

  override update(deltaTime: number, game?: BattleContext): void {
    let effectiveDeltaTime = deltaTime

    if (this.strikeFlashTimer > 0) {
      this.strikeFlashTimer = Math.max(0, this.strikeFlashTimer - deltaTime)
    }
    this.hitTilt =
      this.hitTilt > 0.002 ? this.hitTilt - this.hitTilt * Math.min(1, deltaTime / 90) : 0

    if (this.slowTimer > 0) {
      this.slowTimer -= deltaTime
      if (this.slowTimer <= 0) {
        this.slowTimer = 0
        this.isSlowed = false
      } else {
        this.isSlowed = true
        effectiveDeltaTime = deltaTime * 0.5
      }
    }

    if (this.stunImmunityTimer > 0) {
      this.stunImmunityTimer = Math.max(0, this.stunImmunityTimer - deltaTime)
    }

    if (this.stunTimer > 0) {
      this.stunTimer -= deltaTime
      if (this.stunTimer <= 0) {
        this.stunTimer = 0
        this.isStunned = false
        this.stunImmunityTimer = 2200 + this.winterTier * 450
      } else {
        this.isStunned = true
        effectiveDeltaTime = 0
      }
    }

    const realTimeExtra = deltaTime - effectiveDeltaTime
    if (realTimeExtra > 0) {
      if (this.flashTimer > 0) {
        this.flashTimer = Math.max(0, this.flashTimer - realTimeExtra)
      }
      if (this.lastDamageTimer > 0) {
        this.lastDamageTimer = Math.max(0, this.lastDamageTimer - realTimeExtra)
      }
    }

    super.update(effectiveDeltaTime, game)

    const stridePhase = this.getAnimTime() / this.getStridePeriod()
    const pose = this.getMeleePose()
    this.rotation = this.hitTilt + pose.bodyLean

    if (!this.isEating && !this.isStunned) {
      const cadence = this.getStrideCadenceMultiplier(stridePhase)
      this.x -= this.getEffectiveSpeed() * cadence * (effectiveDeltaTime / 1000)

      const stepSign = Math.sin(stridePhase) >= 0 ? 1 : -1
      if (this.lastStepSign !== 0 && stepSign !== this.lastStepSign && game) {
        this.emitStepParticles(game, stepSign)
      }
      this.lastStepSign = stepSign
    }
  }

  protected drawCachedAttacker(
    ctx: CanvasRenderingContext2D,
    stateKey: string,
    stridePeriod: number,
    walkBounds: SpriteBounds,
    drawBody: (c: CanvasRenderingContext2D) => void,
    attackBounds?: SpriteBounds,
  ): void {
    const isAttacking = this.isEating || this.strikeFlashTimer > 0
    const frameCount = 8
    const cycleMs = Math.PI * 2 * stridePeriod

    if (!isAttacking) {
      const animT = this.getAnimTime()
      const norm = this.isStunned ? 0 : (((animT / cycleMs) % 1) + 1) % 1
      const frameIdx = this.isStunned ? 0 : Math.min(frameCount - 1, Math.floor(norm * frameCount))
      const key = `att|${this.enemyKind}|${stateKey}|w`

      this.drawCachedSprite(ctx, key, walkBounds, frameCount, frameIdx, (c, f) => {
        const prev = [
          this.animTimer,
          this.isEating,
          this.isStunned,
          this.strikeFlashTimer,
          this.attackTimer,
        ] as const
        try {
          this.isEating = false
          this.isStunned = false
          this.strikeFlashTimer = 0
          this.attackTimer = 0
          this.animTimer = (f / frameCount) * cycleMs - this.animOffset
          drawBody(c)
        } finally {
          ;[
            this.animTimer,
            this.isEating,
            this.isStunned,
            this.strikeFlashTimer,
            this.attackTimer,
          ] = prev
        }
      })
      return
    }

    const rate = Math.max(1, this.getEffectiveAttackRate())
    const p = this.isEating
      ? Math.max(0, Math.min(0.999, this.attackTimer / rate))
      : Math.max(0, Math.min(0.21, (1 - this.strikeFlashTimer / 220) * 0.21))
    const frameIdx = Math.min(frameCount - 1, Math.floor(p * frameCount))
    const key = `att|${this.enemyKind}|${stateKey}|a`
    const bounds = attackBounds || walkBounds

    this.drawCachedSprite(ctx, key, bounds, frameCount, frameIdx, (c, f) => {
      const prev = [
        this.animTimer,
        this.isEating,
        this.isStunned,
        this.strikeFlashTimer,
        this.attackTimer,
      ] as const
      try {
        const synthP = (f + 0.5) / frameCount
        this.isEating = true
        this.isStunned = false
        this.attackTimer = synthP * rate
        this.strikeFlashTimer = synthP < 0.22 ? Math.round((1 - synthP / 0.22) * 220) : 0
        this.animTimer = (f / frameCount) * cycleMs - this.animOffset
        drawBody(c)
      } finally {
        ;[this.animTimer, this.isEating, this.isStunned, this.strikeFlashTimer, this.attackTimer] =
          prev
      }
    })
  }

  override drawHealthBar(ctx: CanvasRenderingContext2D): void {
    drawAttackerHealthBar(ctx, {
      x: this.x,
      y: this.y,
      width: this.width,
      health: this.health,
      maxHealth: this.maxHealth,
      trailHealth: this.trailHealth,
      lastDamageTimer: this.lastDamageTimer,
      markedForDeletion: this.markedForDeletion,
      enemyKind: this.enemyKind,
      armorStyle: this.armorStyle,
      armorThreshold: this.armorThreshold,
      headClearance: this.getHeadClearance(),
      hasArmor: this.hasArmor(),
    })
  }
}
