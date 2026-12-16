import { Defender } from '@/entities/Defender'
import type { BattleContext } from '@/types'

export class Chomper extends Defender {
  isDigesting: boolean = false
  digestTimer: number = 0
  digestDuration: number = 20000
  range: number = 60

  constructor(x: number, y: number, row: number, col: number) {
    super(x, y, 60, 80, 150, 150, row, col)
  }

  override update(deltaTime: number, game?: BattleContext): void {
    super.update(deltaTime, game)
    if (this.isDigesting) {
      this.digestTimer += deltaTime
      if (this.digestTimer >= this.digestDuration) {
        this.isDigesting = false
        this.digestTimer = 0
      }
    }
  }

  private static readonly SPRITE_BOUNDS = { padLeft: 16, padRight: 18, padTop: 18, padBottom: 14 }

  draw(ctx: CanvasRenderingContext2D): void {
    const frameCount = 12
    const cycleMs = this.isDigesting ? Math.PI * 2 * 140 : Math.PI * 2 * 260
    const phaseMs = this.animTimer + (this.isDigesting ? 0 : this.col * 260)
    const norm = (((phaseMs / cycleMs) % 1) + 1) % 1
    const frameIdx = Math.min(frameCount - 1, Math.floor(norm * frameCount))
    const digestProgress = this.isDigesting
      ? Math.min(1, this.digestTimer / this.digestDuration)
      : 0

    this.drawCachedSprite(
      ctx,
      this.isDigesting ? 'def|chomper|digest' : 'def|chomper|ready',
      Chomper.SPRITE_BOUNDS,
      frameCount,
      frameIdx,
      (ctx, f) => {
        const cx = this.x + this.width * 0.5
        const cy = this.y + this.height * 0.5
        const synthAngle = (f / frameCount) * Math.PI * 2
        const sway = Math.sin(synthAngle) * 2.4

        // 1. Dark Helheim Ground Shadow & Underworld Rune Circle
        ctx.fillStyle = 'rgba(18, 4, 36, 0.52)'
        ctx.beginPath()
        ctx.ellipse(cx, cy + 33, 24, 7.5, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.ellipse(cx, cy + 33, 19, 5.2, 0, 0, Math.PI * 2)
        ctx.stroke()

        // 2. Cursed Helheim Root Tendrils at Base
        const roots = [
          { angle: -0.45, rx: 16, ry: 5.5, ox: -10, oy: 31 },
          { angle: 0.45, rx: 16, ry: 5.5, ox: 10, oy: 31 },
          { angle: 0, rx: 13, ry: 5, ox: 0, oy: 33 },
        ]
        for (const r of roots) {
          ctx.save()
          ctx.translate(cx + r.ox, cy + r.oy)
          ctx.rotate(r.angle)
          const rGrad = ctx.createLinearGradient(-r.rx, 0, r.rx, 0)
          rGrad.addColorStop(0, '#581c87')
          rGrad.addColorStop(0.5, '#3b0764')
          rGrad.addColorStop(1, '#14532d')
          ctx.fillStyle = rGrad
          ctx.strokeStyle = '#1e0236'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.ellipse(0, 0, r.rx, r.ry, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }

        // 3. Coiled Thorny Stem
        const headX = cx + sway
        const headY = cy - 9

        ctx.strokeStyle = '#1e0236'
        ctx.lineWidth = 10.5
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(cx, cy + 30)
        ctx.bezierCurveTo(cx - 12, cy + 18, cx + 8, cy + 5, headX - 2, headY + 10)
        ctx.stroke()

        const stemGrad = ctx.createLinearGradient(cx - 8, cy - 5, cx + 8, cy + 30)
        stemGrad.addColorStop(0, '#7e22ce')
        stemGrad.addColorStop(0.5, '#4c1d95')
        stemGrad.addColorStop(1, '#14532d')
        ctx.strokeStyle = stemGrad
        ctx.lineWidth = 7.5
        ctx.beginPath()
        ctx.moveTo(cx, cy + 30)
        ctx.bezierCurveTo(cx - 12, cy + 18, cx + 8, cy + 5, headX - 2, headY + 10)
        ctx.stroke()

        ctx.fillStyle = '#e9d5ff'
        ctx.strokeStyle = '#3b0764'
        ctx.lineWidth = 0.9
        const thorns = [
          { x: cx - 6, y: cy + 20, dx: -6, dy: -3 },
          { x: cx + 2, y: cy + 11, dx: 6, dy: -3 },
          { x: headX - 5, y: headY + 14, dx: -6, dy: -2 },
        ]
        for (const th of thorns) {
          ctx.beginPath()
          ctx.moveTo(th.x, th.y - 2.5)
          ctx.lineTo(th.x + th.dx, th.y + th.dy)
          ctx.lineTo(th.x, th.y + 2.5)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }

        // 4. Spiked Neck Collar Frill
        ctx.fillStyle = '#4ade80'
        ctx.strokeStyle = '#052e16'
        ctx.lineWidth = 1.1
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath()
          ctx.moveTo(headX - 4, headY + 7)
          ctx.lineTo(headX - 16 + i * 4, headY + 4 + i * 6)
          ctx.lineTo(headX - 6, headY + 12)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }

        if (!this.isDigesting) {
          const jawBreath = Math.sin(synthAngle) * 1.6
          const throatGrad = ctx.createRadialGradient(headX + 4, headY, 2, headX + 2, headY, 17)
          throatGrad.addColorStop(0, '#f0abfc')
          throatGrad.addColorStop(0.4, '#9333ea')
          throatGrad.addColorStop(0.8, '#3b0764')
          throatGrad.addColorStop(1, '#090114')
          ctx.fillStyle = throatGrad
          ctx.beginPath()
          ctx.ellipse(headX + 2, headY, 15, 14 + jawBreath * 0.5, 0, 0, Math.PI * 2)
          ctx.fill()

          ctx.fillStyle = 'rgba(232, 121, 249, 0.28)'
          ctx.beginPath()
          ctx.arc(headX + 1, headY, 6.8, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#f5d0fe'
          ctx.beginPath()
          ctx.arc(headX + 1, headY, 3.2, 0, Math.PI * 2)
          ctx.fill()

          const jawGrad = ctx.createLinearGradient(headX - 18, headY - 22, headX + 22, headY + 18)
          jawGrad.addColorStop(0, '#a855f7')
          jawGrad.addColorStop(0.45, '#6b21a8')
          jawGrad.addColorStop(0.85, '#3b0764')
          jawGrad.addColorStop(1, '#1e0236')

          ctx.fillStyle = jawGrad
          ctx.strokeStyle = '#1e0236'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(headX - 15, headY + 2)
          ctx.bezierCurveTo(
            headX - 18,
            headY - 20 - jawBreath,
            headX + 14,
            headY - 24 - jawBreath,
            headX + 23,
            headY - 7 - jawBreath,
          )
          ctx.quadraticCurveTo(headX + 6, headY - 3, headX - 15, headY + 2)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = '#f8fafc'
          ctx.strokeStyle = '#3b0764'
          ctx.lineWidth = 0.9
          const upperFangs = [
            { x: -1, y: -3, w: 4.5, h: 6.5 },
            { x: 5.5, y: -4.5, w: 4.8, h: 7.5 },
            { x: 12, y: -5.5, w: 5, h: 8 },
            { x: 18, y: -6.5, w: 4.5, h: 7 },
          ]
          for (const fg of upperFangs) {
            ctx.beginPath()
            ctx.moveTo(headX + fg.x, headY + fg.y - jawBreath * 0.6)
            ctx.lineTo(headX + fg.x + fg.w * 0.5, headY + fg.y + fg.h - jawBreath * 0.6)
            ctx.lineTo(headX + fg.x + fg.w, headY + fg.y - 0.5 - jawBreath * 0.6)
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
          }

          ctx.fillStyle = jawGrad
          ctx.strokeStyle = '#1e0236'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(headX - 14, headY + 2)
          ctx.bezierCurveTo(
            headX - 16,
            headY + 21 + jawBreath,
            headX + 14,
            headY + 24 + jawBreath,
            headX + 23,
            headY + 8 + jawBreath,
          )
          ctx.quadraticCurveTo(headX + 6, headY + 4, headX - 14, headY + 2)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = '#f8fafc'
          ctx.strokeStyle = '#3b0764'
          ctx.lineWidth = 0.9
          const lowerFangs = [
            { x: 2, y: 4.5, w: 4.5, h: 6.5 },
            { x: 9, y: 5.5, w: 5, h: 7.5 },
            { x: 16, y: 6.5, w: 4.8, h: 7 },
          ]
          for (const fg of lowerFangs) {
            ctx.beginPath()
            ctx.moveTo(headX + fg.x, headY + fg.y + jawBreath * 0.6)
            ctx.lineTo(headX + fg.x + fg.w * 0.5, headY + fg.y - fg.h + jawBreath * 0.6)
            ctx.lineTo(headX + fg.x + fg.w, headY + fg.y + 0.5 + jawBreath * 0.6)
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
          }

          ctx.strokeStyle = '#e879f9'
          ctx.lineWidth = 1.3
          ctx.beginPath()
          ctx.moveTo(headX - 6, headY - 9 - jawBreath * 0.5)
          ctx.lineTo(headX - 2, headY - 13 - jawBreath * 0.5)
          ctx.lineTo(headX + 2, headY - 9 - jawBreath * 0.5)
          ctx.stroke()
        } else {
          const pulseRx = 20 + Math.sin(synthAngle) * 2.8
          const pulseRy = 16 + Math.cos(synthAngle) * 2.4

          const bulbGrad = ctx.createRadialGradient(headX - 4, headY - 5, 3, headX, headY, pulseRx)
          bulbGrad.addColorStop(0, '#c084fc')
          bulbGrad.addColorStop(0.45, '#7e22ce')
          bulbGrad.addColorStop(0.85, '#3b0764')
          bulbGrad.addColorStop(1, '#1e0236')

          ctx.save()
          ctx.fillStyle = 'rgba(168, 85, 247, 0.22)'
          ctx.beginPath()
          ctx.ellipse(headX + 1, headY, pulseRx + 4, pulseRy + 4, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = bulbGrad
          ctx.strokeStyle = '#1e0236'
          ctx.lineWidth = 1.7
          ctx.beginPath()
          ctx.ellipse(headX + 1, headY, pulseRx, pulseRy, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.restore()

          ctx.strokeStyle = '#1e0236'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(headX - 4, headY + 1)
          ctx.quadraticCurveTo(headX + 8, headY - 2, headX + pulseRx - 1, headY + 1)
          ctx.stroke()

          ctx.fillStyle = '#f8fafc'
          for (let t = 0; t < 4; t++) {
            const tx = headX + 1 + t * 4.5
            const dir = t % 2 === 0 ? 1 : -1
            ctx.beginPath()
            ctx.moveTo(tx, headY)
            ctx.lineTo(tx + 2, headY + dir * 4.5)
            ctx.lineTo(tx + 4, headY)
            ctx.closePath()
            ctx.fill()
          }

          for (let b = 0; b < 3; b++) {
            const bPhase = (f / frameCount + b * 0.33) % 1
            const bx = headX - 6 + b * 7 + Math.sin(bPhase * 6 + b) * 3
            const by = headY - pulseRy - bPhase * 14
            ctx.fillStyle = `rgba(192, 132, 252, ${(1 - bPhase) * 0.8})`
            ctx.beginPath()
            ctx.arc(bx, by, 2 + (1 - bPhase) * 1.8, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      },
      this.isDigesting
        ? (c) => {
            const cx = this.x + this.width * 0.5
            const cy = this.y + this.height * 0.5
            c.strokeStyle = '#4ade80'
            c.lineWidth = 2
            c.beginPath()
            c.arc(cx, cy + 33, 12, -Math.PI / 2, -Math.PI / 2 + digestProgress * Math.PI * 2)
            c.stroke()
          }
        : undefined,
    )
  }
}
