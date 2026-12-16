import { SoundManager } from '@/engine/audio'
import { Defender } from '@/entities/Defender'
import type { BattleContext } from '@/types'

import { LightSpear } from '../projectiles/LightSpear'

export class Einherjar extends Defender {
  fireTimer = 0
  fireRate = 1300

  constructor(x: number, y: number, row: number, col: number) {
    super(x, y, 60, 80, 350, 225, row, col)
  }

  override update(deltaTime: number, game?: BattleContext): void {
    super.update(deltaTime, game)
    if (!game) {
      return
    }
    const hasEnemy = game.hasAttackerInRow(this.row, this.x)
    if (hasEnemy) {
      this.fireTimer += deltaTime
      if (this.fireTimer >= this.fireRate) {
        this.fireTimer = 0
        game.projectiles.push(
          new LightSpear(this.x + this.width, this.y + this.height / 2 - 8, this.row),
        )
        SoundManager.getInstance().playShoot('pea')
        this.recoilX = -10
        this.scaleX = 0.9
        this.scaleY = 1.15
      }
    } else {
      this.fireTimer = 0
    }
  }

  private static readonly SPRITE_BOUNDS = { padLeft: 14, padRight: 14, padTop: 18, padBottom: 14 }

  draw(ctx: CanvasRenderingContext2D): void {
    const frameCount = 8
    const cycleMs = Math.PI * 2 * 120
    const norm = (((this.animTimer / cycleMs) % 1) + 1) % 1
    const frameIdx = Math.min(frameCount - 1, Math.floor(norm * frameCount))

    this.drawCachedSprite(
      ctx,
      'def|einherjar',
      Einherjar.SPRITE_BOUNDS,
      frameCount,
      frameIdx,
      (ctx, f) => {
        const cx = this.x + this.width * 0.5
        const cy = this.y + this.height * 0.5
        const auraPulse = 0.8 + Math.sin((f / frameCount) * Math.PI * 2) * 0.2

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
        ctx.beginPath()
        ctx.ellipse(cx, cy + 36, 26, 7, 0, 0, Math.PI * 2)
        ctx.fill()

        // --- 1. Asgardian White Marble Watchtower Pedestal ---
        const baseGrad = ctx.createLinearGradient(cx - 24, cy + 24, cx + 24, cy + 35)
        baseGrad.addColorStop(0, '#e2e8f0')
        baseGrad.addColorStop(0.5, '#f8fafc')
        baseGrad.addColorStop(1, '#cbd5e1')
        ctx.fillStyle = baseGrad
        ctx.strokeStyle = '#d4af37'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.roundRect(cx - 23, cy + 26, 46, 10, 2)
        ctx.fill()
        ctx.stroke()

        const colGrad = ctx.createLinearGradient(cx - 18, cy + 10, cx + 18, cy + 26)
        colGrad.addColorStop(0, '#cbd5e1')
        colGrad.addColorStop(0.5, '#f1f5f9')
        colGrad.addColorStop(1, '#94a3b8')
        ctx.fillStyle = colGrad
        ctx.strokeStyle = '#d4af37'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.roundRect(cx - 18, cy + 12, 36, 14, 2)
        ctx.fill()
        ctx.stroke()

        ctx.strokeStyle = '#f59e0b'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(cx - 11, cy + 13)
        ctx.lineTo(cx - 11, cy + 25)
        ctx.moveTo(cx, cy + 13)
        ctx.lineTo(cx, cy + 25)
        ctx.moveTo(cx + 11, cy + 13)
        ctx.lineTo(cx + 11, cy + 25)
        ctx.stroke()

        ctx.fillStyle = '#fef08a'
        ctx.strokeStyle = '#d4af37'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.roundRect(cx - 20, cy + 8, 40, 5, 2)
        ctx.fill()
        ctx.stroke()

        // --- 2. Celestial Einherjar Standing Atop Watchtower ---
        ctx.save()
        const auraGrad = ctx.createRadialGradient(cx, cy - 12, 4, cx, cy - 12, 30)
        auraGrad.addColorStop(0, `rgba(255, 215, 0, ${0.38 * auraPulse})`)
        auraGrad.addColorStop(1, 'rgba(255, 215, 0, 0)')
        ctx.fillStyle = auraGrad
        ctx.beginPath()
        ctx.arc(cx, cy - 12, 30, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#1e3a8a'
        ctx.fillRect(cx - 12, cy - 14, 24, 24)

        ctx.fillStyle = '#d4af37'
        ctx.beginPath()
        ctx.moveTo(cx - 10, cy - 13)
        ctx.lineTo(cx + 10, cy - 13)
        ctx.lineTo(cx + 6, cy + 4)
        ctx.lineTo(cx - 6, cy + 4)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#f59e0b'
        ctx.beginPath()
        ctx.arc(cx, cy - 23, 11, Math.PI, 0)
        ctx.fill()

        ctx.fillStyle = '#ffedd5'
        ctx.beginPath()
        ctx.arc(cx, cy - 19, 7, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.moveTo(cx - 10, cy - 21)
        ctx.lineTo(cx - 21, cy - 35)
        ctx.lineTo(cx - 8, cy - 28)
        ctx.closePath()
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(cx + 10, cy - 21)
        ctx.lineTo(cx + 21, cy - 35)
        ctx.lineTo(cx + 8, cy - 28)
        ctx.closePath()
        ctx.fill()

        ctx.strokeStyle = '#ffd54f'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(cx + 14, cy + 18)
        ctx.lineTo(cx + 18, cy - 36)
        ctx.stroke()

        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.moveTo(cx + 18, cy - 43)
        ctx.lineTo(cx + 14, cy - 34)
        ctx.lineTo(cx + 22, cy - 34)
        ctx.closePath()
        ctx.fill()

        ctx.restore()
      },
    )
  }
}
