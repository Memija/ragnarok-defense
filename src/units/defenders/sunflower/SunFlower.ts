import { getRealmCurrency, type RealmCurrency, type WorldId } from '@/data'
import { SoundManager } from '@/engine/audio'
import { Defender } from '@/entities/Defender'
import type { BattleContext } from '@/types'

import {
  drawHelheimProducer,
  drawJotunheimProducer,
  drawMuspelheimProducer,
  drawNiflheimProducer,
} from './outer-realms'
import {
  drawAlfheimProducer,
  drawAsgardProducer,
  drawMidgardProducer,
  drawSvartalfheimProducer,
  drawVanaheimProducer,
} from './upper-realms'

type ParticleBurst = readonly [
  color: string,
  count: number,
  speed: number,
  size: number,
  life: number,
]

interface RealmParticleConfig {
  readonly yOffset: number
  readonly bursts: readonly ParticleBurst[]
}

type RealmProducerRenderer = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  currency: RealmCurrency,
) => void

const SUNFLOWER_WIDTH = 60
const SUNFLOWER_HEIGHT = 80
const SUNFLOWER_HEALTH = 200
const SUNFLOWER_COST = 50
const INITIAL_PRODUCE_TIMER_MS = 5000
const PRODUCE_RATE_MS = 10000
const PRODUCE_AMOUNT = 25
const PARTICLE_BASE_Y_OFFSET = 15
const SPRITE_FRAME_COUNT = 12
const MIDGARD_CYCLE_MS = 3142
const REALM_CYCLE_MS = 1818

const REALM_PARTICLES: Record<Exclude<WorldId, 'midgard'>, RealmParticleConfig> = {
  asgard: {
    yOffset: 0,
    bursts: [
      ['#fbbf24', 16, 5, 3.5, 450],
      ['#fde047', 10, 3, 2, 350],
      ['#ffffff', 8, 4, 1.5, 300],
    ],
  },
  svartalfheim: {
    yOffset: 10,
    bursts: [
      ['#f97316', 14, 5, 3, 400],
      ['#fb923c', 10, 3, 2, 350],
      ['#cbd5e1', 8, 4, 1.5, 300],
    ],
  },
  alfheim: {
    yOffset: 0,
    bursts: [
      ['#38bdf8', 16, 4.5, 3, 450],
      ['#7dd3fc', 10, 3, 2, 350],
      ['#f0abfc', 8, 3.5, 2, 300],
    ],
  },
  vanaheim: {
    yOffset: 0,
    bursts: [
      ['#f59e0b', 16, 4, 3, 400],
      ['#fbbf24', 10, 3, 2, 350],
      ['#84cc16', 8, 3.5, 2, 300],
    ],
  },
  jotunheim: {
    yOffset: 0,
    bursts: [
      ['#22d3ee', 16, 5, 3, 450],
      ['#67e8f9', 10, 3.5, 2.5, 350],
      ['#ffffff', 8, 4, 1.5, 300],
    ],
  },
  niflheim: {
    yOffset: 10,
    bursts: [
      ['#cffafe', 16, 3.5, 3.5, 450],
      ['#38bdf8', 10, 3, 2, 350],
      ['#e0f2fe', 8, 4, 2, 300],
    ],
  },
  muspelheim: {
    yOffset: 0,
    bursts: [
      ['#ef4444', 18, 5.5, 3.5, 500],
      ['#f97316', 12, 4, 2.5, 400],
      ['#fde047', 8, 3, 1.5, 300],
    ],
  },
  helheim: {
    yOffset: 0,
    bursts: [
      ['#c084fc', 16, 4, 3, 450],
      ['#d8b4fe', 10, 3, 2, 350],
      ['#38bdf8', 6, 3, 1.5, 300],
    ],
  },
}

const REALM_RENDERERS: Record<WorldId, RealmProducerRenderer> = {
  asgard: drawAsgardProducer,
  svartalfheim: drawSvartalfheimProducer,
  alfheim: drawAlfheimProducer,
  vanaheim: drawVanaheimProducer,
  jotunheim: drawJotunheimProducer,
  niflheim: drawNiflheimProducer,
  muspelheim: drawMuspelheimProducer,
  helheim: drawHelheimProducer,
  midgard: drawMidgardProducer,
}

function normalizeRealmKey(value?: string): string | undefined {
  const trimmed = value?.toLowerCase().trim()
  return trimmed || undefined
}

function resolveVisualRealm(realm: string): WorldId {
  return Object.hasOwn(REALM_RENDERERS, realm) ? (realm as WorldId) : 'midgard'
}

/**
 * Realm-adaptive currency producer defender.
 * Generates realm currency on a fixed cadence and renders a distinct shrine or flora per Nine Realms world.
 */
export class SunFlower extends Defender {
  produceTimer = INITIAL_PRODUCE_TIMER_MS
  produceRate = PRODUCE_RATE_MS
  realm?: string
  currentRealm = 'midgard'

  private static readonly SPRITE_BOUNDS = { padLeft: 18, padRight: 22, padTop: 18, padBottom: 14 }

  constructor(x: number, y: number, row: number, col: number, realm?: string) {
    super(x, y, SUNFLOWER_WIDTH, SUNFLOWER_HEIGHT, SUNFLOWER_HEALTH, SUNFLOWER_COST, row, col)
    const normalized = normalizeRealmKey(realm)
    if (normalized) {
      this.realm = normalized
      this.currentRealm = normalized
    }
  }

  /**
   * Resolves the active realm, advances the production timer, and yields realm currency when ready.
   * @param deltaTime - Elapsed frame time in milliseconds
   * @param game - Optional active battle context for currency, floating text, and particles
   */
  override update(deltaTime: number, game?: BattleContext): void {
    if (this.markedForDeletion) {
      return
    }
    const dt = Math.max(0, deltaTime)
    super.update(dt, game)

    this.currentRealm = this.realm || normalizeRealmKey(game?.realm) || 'midgard'
    if (!game) {
      return
    }

    this.produceTimer += dt
    if (this.produceTimer >= this.produceRate) {
      this.produceTimer = 0
      game.sun += PRODUCE_AMOUNT
      game.updateUI()
      const currency = getRealmCurrency(this.currentRealm)
      game.addFloatingText(
        this.x + this.width * 0.5,
        this.y,
        `+${PRODUCE_AMOUNT} ${currency.symbol}`,
        currency.color,
        true,
      )
      this.emitRealmParticles(game, currency)
      SoundManager.getInstance().playSun()
    }
  }

  private emitRealmParticles(game: BattleContext, currency: RealmCurrency): void {
    const px = this.x + this.width * 0.5
    const baseY = this.y + PARTICLE_BASE_Y_OFFSET

    if (Object.hasOwn(REALM_PARTICLES, this.currentRealm)) {
      const config = REALM_PARTICLES[this.currentRealm as Exclude<WorldId, 'midgard'>]
      const py = baseY + config.yOffset
      for (const [color, count, speed, size, life] of config.bursts) {
        game.particles.emit(px, py, color, count, speed, size, life)
      }
      return
    }

    game.particles.emit(px, baseY, currency.particleColor, 14, 4, 3, 400)
    game.particles.emit(px, baseY, '#fef08a', 8, 3, 2, 300)
  }

  /**
   * Draws the cached animated sprite for the active realm's currency producer.
   * @param ctx - Target 2D rendering context
   */
  draw(ctx: CanvasRenderingContext2D): void {
    const currency = getRealmCurrency(this.currentRealm)
    const visualRealm = resolveVisualRealm(this.currentRealm)
    const cycleMs = visualRealm === 'midgard' ? MIDGARD_CYCLE_MS : REALM_CYCLE_MS
    const norm = (((this.animTimer / cycleMs) % 1) + 1) % 1
    const frameIdx = Math.min(SPRITE_FRAME_COUNT - 1, Math.floor(norm * SPRITE_FRAME_COUNT))
    const renderRealm = REALM_RENDERERS[visualRealm]

    this.drawCachedSprite(
      ctx,
      `def|sunflower|${visualRealm}`,
      SunFlower.SPRITE_BOUNDS,
      SPRITE_FRAME_COUNT,
      frameIdx,
      (c, f) => {
        const cx = this.x + this.width * 0.5
        const cy = this.y + this.height * 0.5
        const t = ((f / SPRITE_FRAME_COUNT) * cycleMs) / 1000
        renderRealm(c, cx, cy, t, currency)
      },
    )
  }
}
