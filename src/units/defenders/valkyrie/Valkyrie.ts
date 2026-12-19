import { isDwarvenForgeCity, isDwarvenWaterwayCity } from '@/engine/game/weather'
import { Entity } from '@/entities/Entity'
import type { BattleContext } from '@/types'

import { drawCelestialValkyrie, drawForgeBolt, drawWaterwayRam } from './valkyrie-renderers'

export type ValkyrieVariant = 'waterway' | 'forge' | 'celestial'

interface VariantMotionProfile {
  readonly bobPeriodMs: number
  readonly bobAmplitude: number
  readonly trailChancePerFrame: number
}

const VALKYRIE_SIZE = 75
const VALKYRIE_HEALTH = 1_000_000
const VALKYRIE_SPEED = 850
const OFFSCREEN_MARGIN = 60
const FALLBACK_MAX_X = 2560
const ANIM_PHASE_MS = 60
const BASE_FRAME_MS = 1000 / 60

const VARIANT_MOTION: Record<ValkyrieVariant, VariantMotionProfile> = {
  waterway: { bobPeriodMs: 50, bobAmplitude: 4.5, trailChancePerFrame: 0.6 },
  forge: { bobPeriodMs: 70, bobAmplitude: 4, trailChancePerFrame: 0.5 },
  celestial: { bobPeriodMs: 100, bobAmplitude: 8, trailChancePerFrame: 0.4 },
}

/**
 * Lane-sweeping last-stand defender triggered when an enemy breaches a lane threshold.
 * Adapts its visual form, bobbing motion, and particle trail to the active realm and city.
 */
export class Valkyrie extends Entity {
  speed = VALKYRIE_SPEED
  row: number
  realm: string
  city?: string
  private readonly baseY: number

  constructor(x: number, y: number, row: number, realm = 'midgard', city?: string) {
    super(x, y, VALKYRIE_SIZE, VALKYRIE_SIZE, VALKYRIE_HEALTH)
    this.baseY = y
    this.row = row
    this.realm = realm.toLowerCase().trim() || 'midgard'
    this.city = city?.toLowerCase().trim() || undefined
  }

  /**
   * Resolves the active visual and motion variant from the current realm and stronghold.
   * @returns Active sweeper variant (`waterway`, `forge`, or `celestial`)
   */
  getVariant(): ValkyrieVariant {
    if (isDwarvenWaterwayCity(this.realm, this.city)) {
      return 'waterway'
    }
    if (isDwarvenForgeCity(this.realm, this.city)) {
      return 'forge'
    }
    return 'celestial'
  }

  private emitTrailParticles(game: BattleContext, variant: ValkyrieVariant, chance: number): void {
    if (Math.random() >= chance) {
      return
    }
    const centerY = this.y + this.height * 0.5
    if (variant === 'waterway') {
      game.particles.emit(this.x - 20, centerY, '#2dd4bf', 4, 3, 2, 200)
      game.particles.emit(
        this.x - 35,
        centerY + (Math.random() - 0.5) * 16,
        '#e0f2fe',
        3,
        2,
        2,
        180,
      )
    } else if (variant === 'forge') {
      game.particles.emit(this.x - 15, centerY, '#ff8c00', 4, 3, 2, 220)
    } else {
      game.particles.emit(this.x, centerY, '#fff59d', 5, 3, 2, 300)
    }
  }

  /**
   * Advances horizontal sweep, frame-rate independent lane bobbing, trail particles, and bounds cleanup.
   * @param deltaTime - Elapsed frame time in milliseconds
   * @param game - Optional active battle context for particles and viewport bounds
   */
  override update(deltaTime: number, game?: BattleContext): void {
    if (this.markedForDeletion) {
      return
    }
    const dt = Math.max(0, deltaTime)
    super.update(dt, game)

    this.x += this.speed * (dt / 1000)

    const variant = this.getVariant()
    const motion = VARIANT_MOTION[variant]
    this.y = this.baseY + Math.sin(this.animTimer / motion.bobPeriodMs) * motion.bobAmplitude

    if (game && dt > 0) {
      const dtScale = Math.min(2, dt / BASE_FRAME_MS)
      const chance = Math.min(1, motion.trailChancePerFrame * dtScale)
      this.emitTrailParticles(game, variant, chance)
    }

    const maxX = game ? game.width + OFFSCREEN_MARGIN : FALLBACK_MAX_X
    if (this.x > maxX) {
      this.markedForDeletion = true
    }
  }

  /**
   * Renders the realm-matched sweeper variant using the entity transform wrapper.
   * @param ctx - Target 2D rendering context
   */
  draw(ctx: CanvasRenderingContext2D): void {
    this.drawWithTransform(ctx, (c) => {
      const cx = this.x + this.width * 0.5
      const cy = this.y + this.height * 0.5
      const t = this.animTimer / ANIM_PHASE_MS
      const variant = this.getVariant()

      if (variant === 'waterway') {
        drawWaterwayRam(c, cx, cy, t)
      } else if (variant === 'forge') {
        drawForgeBolt(c, cx, cy)
      } else {
        drawCelestialValkyrie(c, cx, cy, t)
      }
    })
  }
}
