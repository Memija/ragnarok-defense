import { Projectile } from '@/entities/Projectile'

import { createDprSpriteCache } from './sprite-cache'

export class Kernel extends Projectile {
  private static readonly HALF = 11
  private static readonly SIZE = 22
  private static readonly getSprite = createDprSpriteCache(Kernel.SIZE, Kernel.SIZE, (sctx) => {
    sctx.translate(Kernel.HALF, Kernel.HALF)

    // Stone sphere shadow & core
    const boulderGrad = sctx.createRadialGradient(-2, -2, 1, 0, 0, 7)
    boulderGrad.addColorStop(0, '#78716c')
    boulderGrad.addColorStop(0.5, '#44403c')
    boulderGrad.addColorStop(1, '#1c1917')
    sctx.fillStyle = boulderGrad
    sctx.strokeStyle = '#0f172a'
    sctx.lineWidth = 1.3

    sctx.beginPath()
    sctx.arc(0, 0, 7, 0, Math.PI * 2)
    sctx.fill()
    sctx.stroke()

    // Glowing impact rune fissure
    sctx.strokeStyle = '#f59e0b'
    sctx.lineWidth = 1.2
    sctx.beginPath()
    sctx.moveTo(-3, -3)
    sctx.lineTo(0, 0)
    sctx.lineTo(3, -2)
    sctx.moveTo(0, 0)
    sctx.lineTo(-1, 3)
    sctx.stroke()
  })

  constructor(x: number, y: number, row: number) {
    super(x, y, 15, 15, 1, 300, 20, row) // Normal damage 20
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5
    const cy = this.y + this.height * 0.5

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(this.x * 0.08)
    ctx.drawImage(Kernel.getSprite(), -Kernel.HALF, -Kernel.HALF, Kernel.SIZE, Kernel.SIZE)
    ctx.restore()
  }
}
