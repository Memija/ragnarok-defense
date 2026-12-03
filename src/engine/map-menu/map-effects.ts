import type { MapCamera } from './map-camera'
import type { BurstParticle, MapRipple, WorldLandmark, WorldToast } from './types'

const glowSprites = new Map<string, HTMLCanvasElement>()
const emberSpriteCache = new Map<string, HTMLCanvasElement>()

export function getSoftGlowSprite(
  key: string,
  c0: string,
  c1: string,
  stop1: number,
): HTMLCanvasElement {
  let sprite = glowSprites.get(key)
  if (sprite) {
    return sprite
  }
  sprite = document.createElement('canvas')
  sprite.width = 128
  sprite.height = 128
  const sctx = sprite.getContext('2d')!
  const grad = sctx.createRadialGradient(64, 64, 4, 64, 64, 64)
  grad.addColorStop(0, c0)
  grad.addColorStop(stop1, c1)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  sctx.fillStyle = grad
  sctx.fillRect(0, 0, 128, 128)
  glowSprites.set(key, sprite)
  return sprite
}

export function getEmberSprite(color: string): HTMLCanvasElement {
  let sprite = emberSpriteCache.get(color)
  if (sprite) {
    return sprite
  }
  sprite = document.createElement('canvas')
  sprite.width = 32
  sprite.height = 32
  const sctx = sprite.getContext('2d')!
  const grad = sctx.createRadialGradient(16, 16, 2, 16, 16, 15)
  grad.addColorStop(0, color)
  grad.addColorStop(0.32, color)
  grad.addColorStop(0.62, `${color}55`)
  grad.addColorStop(1, `${color}00`)
  sctx.fillStyle = grad
  sctx.beginPath()
  sctx.arc(16, 16, 15, 0, Math.PI * 2)
  sctx.fill()
  sctx.fillStyle = color
  sctx.beginPath()
  sctx.arc(16, 16, 4.8, 0, Math.PI * 2)
  sctx.fill()
  emberSpriteCache.set(color, sprite)
  return sprite
}

export class MapEffectsRenderer {
  private cachedVignette: { canvas: HTMLCanvasElement; key: string } | null = null

  clearCaches(): void {
    this.cachedVignette = null
  }

  drawScreenAtmosphere(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    isLight: boolean,
  ): void {
    const key = `${w}|${h}|${isLight ? 1 : 0}`
    if (!this.cachedVignette || this.cachedVignette.key !== key) {
      const off = document.createElement('canvas')
      off.width = Math.max(1, Math.ceil(w))
      off.height = Math.max(1, Math.ceil(h))
      const vctx = off.getContext('2d')!

      const cx = w * 0.5
      const cy = h * 0.48
      const maxR = Math.hypot(w, h) * 0.58
      const vig = vctx.createRadialGradient(cx, cy, maxR * 0.54, cx, cy, maxR)
      if (!isLight) {
        vig.addColorStop(0, 'rgba(6, 4, 3, 0)')
        vig.addColorStop(0.76, 'rgba(6, 4, 3, 0.14)')
        vig.addColorStop(1, 'rgba(4, 3, 2, 0.48)')
      } else {
        vig.addColorStop(0, 'rgba(69, 26, 3, 0)')
        vig.addColorStop(0.8, 'rgba(69, 26, 3, 0.05)')
        vig.addColorStop(1, 'rgba(69, 26, 3, 0.20)')
      }
      vctx.fillStyle = vig
      vctx.fillRect(0, 0, w, h)

      const topScrim = vctx.createLinearGradient(0, 0, 0, 86)
      topScrim.addColorStop(0, isLight ? 'rgba(69, 26, 3, 0.18)' : 'rgba(6, 4, 3, 0.54)')
      topScrim.addColorStop(1, 'rgba(0, 0, 0, 0)')
      vctx.fillStyle = topScrim
      vctx.fillRect(0, 0, w, 86)

      this.cachedVignette = { canvas: off, key }
    }
    ctx.drawImage(this.cachedVignette.canvas, 0, 0, w, h)
  }

  drawWorldBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    isLight: boolean,
    loaded: boolean,
  ): void {
    const g = ctx.createRadialGradient(
      w * 0.5,
      h * 0.55,
      0,
      w * 0.5,
      h * 0.55,
      Math.hypot(w, h) * 0.6,
    )
    g.addColorStop(0, isLight ? '#cdb48c' : '#1a1714')
    g.addColorStop(1, isLight ? '#8f7653' : '#070605')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    if (loaded) {
      return
    }
    const glow = getSoftGlowSprite('gate', 'rgba(251, 191, 36, 1)', 'rgba(217, 119, 6, 0.34)', 0.55)
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    ctx.globalAlpha = (isLight ? 0.12 : 0.1) * (0.7 + Math.sin(time * 2.4) * 0.3)
    const r = Math.min(w, h) * 0.45
    ctx.drawImage(glow, w * 0.5 - r, h * 0.55 - r, r * 2, r * 2)
    ctx.restore()
  }

  drawLandmarkIndicators(
    ctx: CanvasRenderingContext2D,
    params: {
      camera: MapCamera
      landmarks: WorldLandmark[]
      w: number
      h: number
      time: number
      isLight: boolean
    },
  ): void {
    const { camera, landmarks, w, h, time, isLight } = params
    const tau = Math.PI * 2
    for (const lm of landmarks) {
      const pt = camera.projectMapPoint(lm.px, lm.py, w, h)
      const accent = isLight ? lm.lightAccent : lm.accent
      const idlePulse = Math.sin(time * 2.4 + lm.px * 14) * 0.5 + 0.5

      ctx.save()
      ctx.globalAlpha = Math.min(1, 0.28 + idlePulse * 0.25 + lm.hover * 0.52 + lm.flare * 0.4)

      if (lm.hover > 0.04 || lm.flare > 0.05) {
        const ringR = 13 + lm.hover * 7 + lm.flare * 8
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, ringR, 0, tau)
        ctx.strokeStyle = accent
        ctx.lineWidth = 1.6
        ctx.setLineDash([4, 4])
        ctx.stroke()
        ctx.setLineDash([])
      }

      const s = 3.2 + idlePulse * 1.4 + lm.hover * 2.2
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.moveTo(pt.x, pt.y - s)
      ctx.lineTo(pt.x + s * 0.6, pt.y)
      ctx.lineTo(pt.x, pt.y + s)
      ctx.lineTo(pt.x - s * 0.6, pt.y)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }

  drawRipples(
    ctx: CanvasRenderingContext2D,
    ripples: MapRipple[],
    bounds: { dx: number; dy: number; dw: number; dh: number },
    dt: number,
  ): void {
    if (ripples.length === 0) {
      return
    }
    const tau = Math.PI * 2
    ctx.save()
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]
      r.age += dt
      if (r.age >= r.maxAge) {
        ripples.splice(i, 1)
        continue
      }
      const p = r.age / r.maxAge
      const sx = bounds.dx + r.px * bounds.dw
      const sy = bounds.dy + r.py * bounds.dh
      for (let k = 0; k < r.rings; k++) {
        const kp = p - k * 0.16
        if (kp <= 0 || kp >= 1) {
          continue
        }
        const ease = 1 - (1 - kp) * (1 - kp)
        const rad = 4 + ease * r.maxRadius
        ctx.globalAlpha = (1 - kp) * 0.72
        ctx.strokeStyle = r.color
        ctx.lineWidth = Math.max(0.8, (1 - kp) * 2.2)
        ctx.beginPath()
        ctx.ellipse(sx, sy, rad, rad * 0.56, 0, 0, tau)
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  drawBurstParticles(
    ctx: CanvasRenderingContext2D,
    particles: BurstParticle[],
    bounds: { dx: number; dy: number; dw: number; dh: number },
    dt: number,
  ): void {
    if (particles.length === 0) {
      return
    }
    const tau = Math.PI * 2
    const step = dt * 60
    ctx.save()
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.age += dt
      if (p.age >= p.maxAge) {
        particles.splice(i, 1)
        continue
      }
      p.px += p.vx * step
      p.py += p.vy * step
      p.vx *= 0.97
      p.vy *= 0.97
      const alpha = 1 - p.age / p.maxAge
      const sx = bounds.dx + p.px * bounds.dw
      const sy = bounds.dy + p.py * bounds.dh
      if (p.glow) {
        const sprite = getEmberSprite(p.color)
        const dr = p.size * 3.0
        ctx.globalAlpha = alpha * 0.88
        ctx.drawImage(sprite, sx - dr, sy - dr, dr * 2, dr * 2)
      } else {
        ctx.globalAlpha = alpha * 0.85
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(sx, sy, p.size, 0, tau)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  drawWorldToast(
    ctx: CanvasRenderingContext2D,
    camera: MapCamera,
    toast: WorldToast | null,
    params: { w: number; h: number; dt: number; isLight: boolean },
  ): WorldToast | null {
    if (!toast) {
      return null
    }
    toast.age += params.dt
    if (toast.age >= toast.maxAge) {
      return null
    }
    const { w, h, isLight } = params
    const fadeIn = Math.min(1, toast.age / 0.18)
    const fadeOut = Math.min(1, (toast.maxAge - toast.age) / 0.45)
    const alpha = Math.min(fadeIn, fadeOut)
    const worldPt = camera.projectMapPoint(toast.px, toast.py, w, h)
    const scr = camera.worldToScreen(worldPt.x, worldPt.y, w, h)

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = '700 12px "Outfit", "Inter", sans-serif'
    const titleW = ctx.measureText(toast.title).width
    ctx.font = '500 10.5px "Outfit", "Inter", sans-serif'
    const subW = ctx.measureText(toast.subtitle).width

    const boxW = Math.ceil(Math.max(titleW, subW) + 26)
    const boxH = 42
    const lift = (1 - fadeIn) * 8
    const bx = Math.max(16, Math.min(w - boxW - 16, scr.x - boxW * 0.5))
    const by = Math.max(76, Math.min(h - boxH - 64, scr.y - boxH - 22 + lift))

    ctx.fillStyle = isLight ? 'rgba(255, 253, 246, 0.96)' : 'rgba(18, 13, 10, 0.94)'
    ctx.beginPath()
    ctx.roundRect(bx, by, boxW, boxH, 9)
    ctx.fill()
    ctx.strokeStyle = isLight ? toast.lightAccent : toast.accent
    ctx.lineWidth = 1.3
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = isLight ? toast.lightAccent : toast.accent
    ctx.font = '700 12px "Outfit", "Inter", sans-serif'
    ctx.fillText(toast.title, bx + boxW * 0.5, by + 15)

    ctx.fillStyle = isLight ? '#451a03' : '#e7dcc8'
    ctx.font = '500 10.5px "Outfit", "Inter", sans-serif'
    ctx.fillText(toast.subtitle, bx + boxW * 0.5, by + 30)
    ctx.restore()
    return toast
  }
}
