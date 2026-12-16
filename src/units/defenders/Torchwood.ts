import { Defender } from '@/entities/Defender'
import { SnowProjectile } from '@/entities/SnowProjectile'
import type { BattleContext } from '@/types'

import { FirePea } from '../projectiles/FirePea'
import { Pea } from '../projectiles/Pea'

export class Torchwood extends Defender {
  constructor(x: number, y: number, row: number, col: number) {
    super(x, y, 60, 80, 300, 175, row, col) // Cost 175 sun
  }

  override update(deltaTime: number, game?: BattleContext): void {
    super.update(deltaTime, game)
    if (!game) {
      return
    }

    // Convert live passing projectiles to fire peas
    for (let i = 0; i < game.projectiles.length; i++) {
      const p = game.projectiles[i]
      if (
        !p.markedForDeletion &&
        p.row === this.row &&
        p.x + p.width > this.x &&
        p.x < this.x + this.width
      ) {
        if (p instanceof Pea || p instanceof SnowProjectile) {
          game.projectiles[i] = new FirePea(p.x, p.y, p.row)
        }
      }
    }
  }

  private static readonly BASE_ACCENT_XS = [-14, 0, 14] as const
  private static readonly BRAZIER_STUD_XS = [-12, -4, 4, 12] as const
  private static readonly SPRITE_BOUNDS = { padLeft: 14, padRight: 14, padTop: 22, padBottom: 14 }

  draw(ctx: CanvasRenderingContext2D): void {
    const frameCount = 12
    const cycleMs = Math.PI * 2 * 90
    const norm = (((this.animTimer / cycleMs) % 1) + 1) % 1
    const frameIdx = Math.min(frameCount - 1, Math.floor(norm * frameCount))

    this.drawCachedSprite(
      ctx,
      'def|torchwood',
      Torchwood.SPRITE_BOUNDS,
      frameCount,
      frameIdx,
      (ctx, f) => {
        const cx = this.x + this.width * 0.5
        const cy = this.y + this.height * 0.5
        const synthAngle = (f / frameCount) * Math.PI * 2

        // --- Ground Shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
        ctx.beginPath()
        ctx.ellipse(cx, cy + 36, 24, 7, 0, 0, Math.PI * 2)
        ctx.fill()

        // --- 1. Stepped Basalt Stone Base ---
        const baseGrad = ctx.createLinearGradient(cx - 24, cy + 24, cx + 24, cy + 36)
        baseGrad.addColorStop(0, '#1c1917')
        baseGrad.addColorStop(0.5, '#292524')
        baseGrad.addColorStop(1, '#0c0a09')
        ctx.fillStyle = baseGrad
        ctx.strokeStyle = '#44403c'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.roundRect(cx - 24, cy + 26, 48, 10, 2)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.roundRect(cx - 19, cy + 18, 38, 9, 2)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = '#f97316'
        ctx.beginPath()
        for (const ox of Torchwood.BASE_ACCENT_XS) {
          ctx.moveTo(cx + ox + 1.5, cy + 31)
          ctx.arc(cx + ox, cy + 31, 1.5, 0, Math.PI * 2)
        }
        ctx.fill()

        // --- 2. Tapered Obsidian Spire Column ---
        const spireGrad = ctx.createLinearGradient(cx - 14, cy - 8, cx + 14, cy + 18)
        spireGrad.addColorStop(0, '#292524')
        spireGrad.addColorStop(0.3, '#44403c')
        spireGrad.addColorStop(0.7, '#292524')
        spireGrad.addColorStop(1, '#1c1917')
        ctx.fillStyle = spireGrad
        ctx.strokeStyle = '#57534e'
        ctx.lineWidth = 1.5

        ctx.beginPath()
        ctx.moveTo(cx - 16, cy + 18)
        ctx.lineTo(cx - 11, cy - 8)
        ctx.lineTo(cx + 11, cy - 8)
        ctx.lineTo(cx + 16, cy + 18)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        ctx.strokeStyle = 'rgba(12, 10, 9, 0.7)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(cx - 14, cy + 6)
        ctx.lineTo(cx + 14, cy + 6)
        ctx.moveTo(cx - 12, cy - 1)
        ctx.lineTo(cx + 12, cy - 1)
        ctx.stroke()

        // --- 3. Glowing Flame Runes on the Column ---
        const runeFlicker = 0.7 + Math.sin(synthAngle) * 0.3
        ctx.save()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(cx - 1, cy - 4)
        ctx.lineTo(cx - 1, cy + 14)
        ctx.moveTo(cx - 1, cy + 5)
        ctx.lineTo(cx + 6, cy)
        ctx.moveTo(cx - 1, cy + 5)
        ctx.lineTo(cx + 6, cy + 10)
        ctx.strokeStyle = `rgba(255, 87, 34, ${0.34 * runeFlicker})`
        ctx.lineWidth = 6
        ctx.stroke()
        ctx.strokeStyle = `rgba(255, 183, 77, ${0.8 + runeFlicker * 0.2})`
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()

        // --- 4. Bronze / Iron Fire Brazier Basin ---
        const brazierGrad = ctx.createLinearGradient(cx - 18, cy - 16, cx + 18, cy - 6)
        brazierGrad.addColorStop(0, '#b45309')
        brazierGrad.addColorStop(0.5, '#f59e0b')
        brazierGrad.addColorStop(1, '#78350f')
        ctx.fillStyle = brazierGrad
        ctx.strokeStyle = '#d97706'
        ctx.lineWidth = 1.5

        ctx.beginPath()
        ctx.moveTo(cx - 12, cy - 7)
        ctx.lineTo(cx - 18, cy - 15)
        ctx.lineTo(cx + 18, cy - 15)
        ctx.lineTo(cx + 12, cy - 7)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = '#fef08a'
        for (const bx of Torchwood.BRAZIER_STUD_XS) {
          ctx.fillRect(cx + bx - 1.5, cy - 14, 3, 4)
        }

        // --- 5. Roaring Beacon Fire Vortex ---
        const fireWiggle1 = Math.sin(synthAngle) * 4
        const fireWiggle2 = Math.cos(synthAngle) * 5
        const firePulse = Math.sin(synthAngle * 2) * 4

        ctx.save()
        ctx.fillStyle = 'rgba(255, 61, 0, 0.22)'
        ctx.beginPath()
        ctx.ellipse(cx, cy - 28, 25, 22, 0, 0, Math.PI * 2)
        ctx.fill()

        const fireGrad = ctx.createRadialGradient(cx, cy - 22, 4, cx, cy - 30, 26)
        fireGrad.addColorStop(0, '#ffff00')
        fireGrad.addColorStop(0.4, '#ff9100')
        fireGrad.addColorStop(0.8, '#ff3d00')
        fireGrad.addColorStop(1, 'rgba(183, 28, 28, 0)')

        ctx.fillStyle = fireGrad
        ctx.beginPath()
        ctx.moveTo(cx - 16, cy - 15)
        ctx.quadraticCurveTo(cx - 22, cy - 32 + fireWiggle1, cx + fireWiggle2, cy - 46 + firePulse)
        ctx.quadraticCurveTo(cx + 22, cy - 32 - fireWiggle1, cx + 16, cy - 15)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = 'rgba(255, 145, 0, 0.7)'
        ctx.beginPath()
        ctx.moveTo(cx - 12, cy - 15)
        ctx.quadraticCurveTo(cx - 24 + fireWiggle2, cy - 30, cx - 8 + fireWiggle1, cy - 42)
        ctx.quadraticCurveTo(cx - 2, cy - 28, cx, cy - 15)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = 'rgba(255, 145, 0, 0.7)'
        ctx.beginPath()
        ctx.moveTo(cx, cy - 15)
        ctx.quadraticCurveTo(cx + 18 - fireWiggle1, cy - 28, cx + 10 - fireWiggle2, cy - 43)
        ctx.quadraticCurveTo(cx + 20, cy - 28, cx + 12, cy - 15)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.moveTo(cx - 8, cy - 15)
        ctx.quadraticCurveTo(cx - 10, cy - 26, cx + fireWiggle1 * 0.5, cy - 34)
        ctx.quadraticCurveTo(cx + 10, cy - 26, cx + 8, cy - 15)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#fff59d'
        const sparkY1 = (f / frameCount) * 25
        const sparkY2 = ((f / frameCount + 0.5) % 1) * 25
        ctx.beginPath()
        ctx.arc(cx - 5 + fireWiggle1, cy - 25 - sparkY1, 1.8, 0, Math.PI * 2)
        ctx.arc(cx + 6 - fireWiggle2, cy - 25 - sparkY2, 1.5, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      },
    )
  }
}
