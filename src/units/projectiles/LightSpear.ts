import { Projectile } from '@/entities/Projectile'

import { createDprSpriteCache } from './sprite-cache'

export class LightSpear extends Projectile {
  private static readonly PAD = 16
  private static readonly LOGICAL_W = 56
  private static readonly LOGICAL_H = 44
  private static readonly getSprite = createDprSpriteCache(
    LightSpear.LOGICAL_W,
    LightSpear.LOGICAL_H,
    (sctx) => {
      const sx = LightSpear.PAD
      const cy = LightSpear.LOGICAL_H * 0.5
      sctx.shadowBlur = 12
      sctx.shadowColor = '#ffd54f'

      const grad = sctx.createLinearGradient(sx, cy, sx + 24, cy)
      grad.addColorStop(0, 'rgba(255, 235, 59, 0.4)')
      grad.addColorStop(0.7, '#fff59d')
      grad.addColorStop(1, '#ffffff')

      sctx.fillStyle = grad
      sctx.beginPath()
      sctx.moveTo(sx + 24, cy)
      sctx.lineTo(sx, cy - 5)
      sctx.lineTo(sx + 4, cy)
      sctx.lineTo(sx, cy + 5)
      sctx.closePath()
      sctx.fill()
    },
  )

  constructor(x: number, y: number, row: number) {
    super(x, y, 24, 12, 1, 380, 45, row)
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const cy = this.y + this.height * 0.5
    ctx.drawImage(
      LightSpear.getSprite(),
      this.x - LightSpear.PAD,
      cy - LightSpear.LOGICAL_H * 0.5,
      LightSpear.LOGICAL_W,
      LightSpear.LOGICAL_H,
    )
  }
}
