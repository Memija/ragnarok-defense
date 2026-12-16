import { getRealmCurrency, type RealmCurrency } from '@/data'
import { SoundManager } from '@/engine/audio'
import { Defender } from '@/entities/Defender'
import type { BattleContext } from '@/types'

import {
  drawAlfheimProducer,
  drawAsgardProducer,
  drawMidgardProducer,
  drawSvartalfheimProducer,
  drawVanaheimProducer,
} from './sunflower-renderers-a'
import {
  drawHelheimProducer,
  drawJotunheimProducer,
  drawMuspelheimProducer,
  drawNiflheimProducer,
} from './sunflower-renderers-b'

export class SunFlower extends Defender {
  produceTimer = 5000
  produceRate = 10000
  realm?: string
  currentRealm = 'midgard'

  private static readonly SPRITE_BOUNDS = { padLeft: 18, padRight: 22, padTop: 18, padBottom: 14 }

  constructor(x: number, y: number, row: number, col: number, realm?: string) {
    super(x, y, 60, 80, 200, 50, row, col)
    const normalized = realm?.toLowerCase().trim()
    if (normalized) {
      this.realm = normalized
      this.currentRealm = normalized
    }
  }

  override update(deltaTime: number, game?: BattleContext): void {
    super.update(deltaTime, game)
    this.currentRealm = (this.realm || game?.realm || 'midgard').toLowerCase().trim()
    if (!game) {
      return
    }
    this.produceTimer += deltaTime
    if (this.produceTimer >= this.produceRate) {
      this.produceTimer = 0
      game.sun += 25
      game.updateUI()
      const currency = getRealmCurrency(this.currentRealm)
      game.addFloatingText(
        this.x + this.width / 2,
        this.y,
        `+25 ${currency.symbol}`,
        currency.color,
        true,
      )
      this.emitRealmParticles(game, currency)
      SoundManager.getInstance().playSun()
    }
  }

  private emitRealmParticles(game: BattleContext, currency: RealmCurrency): void {
    const px = this.x + this.width / 2
    const py = this.y + 15
    switch (this.currentRealm) {
      case 'asgard':
        game.particles.emit(px, py, '#fbbf24', 16, 5, 3.5, 450)
        game.particles.emit(px, py, '#fde047', 10, 3, 2, 350)
        game.particles.emit(px, py, '#ffffff', 8, 4, 1.5, 300)
        break
      case 'svartalfheim':
        game.particles.emit(px, py + 10, '#f97316', 14, 5, 3, 400)
        game.particles.emit(px, py + 10, '#fb923c', 10, 3, 2, 350)
        game.particles.emit(px, py + 10, '#cbd5e1', 8, 4, 1.5, 300)
        break
      case 'alfheim':
        game.particles.emit(px, py, '#38bdf8', 16, 4.5, 3, 450)
        game.particles.emit(px, py, '#7dd3fc', 10, 3, 2, 350)
        game.particles.emit(px, py, '#f0abfc', 8, 3.5, 2, 300)
        break
      case 'vanaheim':
        game.particles.emit(px, py, '#f59e0b', 16, 4, 3, 400)
        game.particles.emit(px, py, '#fbbf24', 10, 3, 2, 350)
        game.particles.emit(px, py, '#84cc16', 8, 3.5, 2, 300)
        break
      case 'jotunheim':
        game.particles.emit(px, py, '#22d3ee', 16, 5, 3, 450)
        game.particles.emit(px, py, '#67e8f9', 10, 3.5, 2.5, 350)
        game.particles.emit(px, py, '#ffffff', 8, 4, 1.5, 300)
        break
      case 'niflheim':
        game.particles.emit(px, py + 10, '#cffafe', 16, 3.5, 3.5, 450)
        game.particles.emit(px, py + 10, '#38bdf8', 10, 3, 2, 350)
        game.particles.emit(px, py + 10, '#e0f2fe', 8, 4, 2, 300)
        break
      case 'muspelheim':
        game.particles.emit(px, py, '#ef4444', 18, 5.5, 3.5, 500)
        game.particles.emit(px, py, '#f97316', 12, 4, 2.5, 400)
        game.particles.emit(px, py, '#fde047', 8, 3, 1.5, 300)
        break
      case 'helheim':
        game.particles.emit(px, py, '#c084fc', 16, 4, 3, 450)
        game.particles.emit(px, py, '#d8b4fe', 10, 3, 2, 350)
        game.particles.emit(px, py, '#38bdf8', 6, 3, 1.5, 300)
        break
      case 'midgard':
      default:
        game.particles.emit(px, py, currency.particleColor, 14, 4, 3, 400)
        game.particles.emit(px, py, '#fef08a', 8, 3, 2, 300)
        break
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const currency = getRealmCurrency(this.currentRealm)
    const frameCount = 12
    const cycleMs = this.currentRealm === 'midgard' ? 3142 : 1818
    const norm = (((this.animTimer / cycleMs) % 1) + 1) % 1
    const frameIdx = Math.min(frameCount - 1, Math.floor(norm * frameCount))

    this.drawCachedSprite(
      ctx,
      `def|sunflower|${this.currentRealm}`,
      SunFlower.SPRITE_BOUNDS,
      frameCount,
      frameIdx,
      (c, f) => {
        const cx = this.x + this.width * 0.5
        const cy = this.y + this.height * 0.5
        const t = ((f / frameCount) * cycleMs) / 1000

        switch (this.currentRealm) {
          case 'asgard':
            drawAsgardProducer(c, cx, cy, t)
            break
          case 'svartalfheim':
            drawSvartalfheimProducer(c, cx, cy, t)
            break
          case 'alfheim':
            drawAlfheimProducer(c, cx, cy, t)
            break
          case 'vanaheim':
            drawVanaheimProducer(c, cx, cy, t)
            break
          case 'jotunheim':
            drawJotunheimProducer(c, cx, cy, t)
            break
          case 'niflheim':
            drawNiflheimProducer(c, cx, cy, t)
            break
          case 'muspelheim':
            drawMuspelheimProducer(c, cx, cy, t)
            break
          case 'helheim':
            drawHelheimProducer(c, cx, cy, t)
            break
          case 'midgard':
          default:
            drawMidgardProducer(c, cx, cy, t, currency)
            break
        }
      },
    )
  }
}
