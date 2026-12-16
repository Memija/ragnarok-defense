import { Projectile } from '@/entities/Projectile'
import type { BattleContext } from '@/types'

import { createDprSpriteCache } from './sprite-cache'

export class FirePea extends Projectile {
  override animTimer = 0
  private static readonly tailGradCache = new WeakMap<CanvasRenderingContext2D, CanvasGradient>()
  private static readonly CORE_HALF = 28
  private static readonly CORE_SIZE = 56
  private static readonly getCoreSprite = createDprSpriteCache(
    FirePea.CORE_SIZE,
    FirePea.CORE_SIZE,
    (sctx) => {
      const mid = FirePea.CORE_HALF
      const grad = sctx.createRadialGradient(mid + 1, mid, 1.5, mid, mid, 11.5)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.3, '#fef08a')
      grad.addColorStop(0.65, '#f97316')
      grad.addColorStop(1, '#dc2626')

      sctx.shadowBlur = 16
      sctx.shadowColor = '#f97316'
      sctx.fillStyle = grad
      sctx.beginPath()
      sctx.arc(mid, mid, 10.5, 0, Math.PI * 2)
      sctx.fill()
    },
  )

  constructor(x: number, y: number, row: number) {
    super(x, y, 20, 20, 1, 300, 40, row) // Double damage (40 instead of 20)
  }

  private static getTailGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
    let grad = FirePea.tailGradCache.get(ctx)
    if (!grad) {
      grad = ctx.createLinearGradient(-32, 0, 4, 0)
      grad.addColorStop(0, 'rgba(220, 38, 38, 0)')
      grad.addColorStop(0.45, 'rgba(239, 68, 68, 0.55)')
      grad.addColorStop(0.8, 'rgba(249, 115, 22, 0.85)')
      grad.addColorStop(1, '#fef08a')
      FirePea.tailGradCache.set(ctx, grad)
    }
    return grad
  }

  override update(deltaTime: number, game?: BattleContext): void {
    super.update(deltaTime, game)
    if (this.markedForDeletion) {
      return
    }
    this.animTimer += deltaTime
    if (game && Math.random() < 0.3) {
      game.particles.emit(
        this.x + this.width * 0.5,
        this.y + this.height * 0.5,
        '#ff9800',
        3,
        2,
        1,
        200,
      )
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5
    const cy = this.y + this.height * 0.5
    const flicker = Math.sin(this.animTimer / 35) * 2.5

    ctx.save()
    ctx.translate(cx, cy)

    // 1. Roaring Muspelheim Flame Comet Tail (cached per-context gradient)
    ctx.fillStyle = FirePea.getTailGradient(ctx)
    ctx.beginPath()
    ctx.moveTo(-32, flicker)
    ctx.quadraticCurveTo(-14, -10, 2, -9.5)
    ctx.lineTo(2, 9.5)
    ctx.quadraticCurveTo(-14, 10, -32, flicker)
    ctx.closePath()
    ctx.fill()

    // 2. Blazing Fireball Core (pre-baked HiDPI sprite)
    ctx.drawImage(
      FirePea.getCoreSprite(),
      -FirePea.CORE_HALF,
      -FirePea.CORE_HALF,
      FirePea.CORE_SIZE,
      FirePea.CORE_SIZE,
    )
    ctx.restore()
  }
}
