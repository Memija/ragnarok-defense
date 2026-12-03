import { getEffectiveDpr } from '@/config'

import type { TreeGeometry } from './tree-builder'
import { type Branch, qbz, type RealmNode, type WaterRipple } from './types'

export interface StaticBackdropSource {
  drawAtmosphericSky(
    ctx: CanvasRenderingContext2D,
    params: {
      w: number
      h: number
      time: number
      isLight: boolean
      parallaxX: number
      parallaxY: number
    },
  ): void
  drawWellOfUrd(
    ctx: CanvasRenderingContext2D,
    params: {
      tree: TreeGeometry
      waterRipples: WaterRipple[]
      w: number
      h: number
      time: number
      isLight: boolean
    },
  ): void
  drawCanopyAndLeaves(
    ctx: CanvasRenderingContext2D,
    tree: TreeGeometry,
    w: number,
    h: number,
    time: number,
    isLight: boolean,
  ): void
  drawYggdrasilWood(
    ctx: CanvasRenderingContext2D,
    tree: TreeGeometry,
    w: number,
    h: number,
    time: number,
    isLight: boolean,
  ): void
}

/**
 * Incrementally composites the static Yggdrasil backdrop (sky, Well of Urd, canopy,
 * wood, sap veins, and trunk runes) into a single offscreen canvas so steady-state
 * animation frames require only one fast drawImage blit.
 */
export class StaticBackdropComposite {
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private key = ''
  private stage = 0

  clear(): void {
    this.canvas = null
    this.ctx = null
    this.key = ''
    this.stage = 0
  }

  private makeKey(w: number, h: number, isLight: boolean): string {
    const dpr = w <= 520 ? 1 : Math.min(getEffectiveDpr(), 1.5)
    return `${dpr}|${Math.round(w)}|${Math.round(h)}|${isLight ? 1 : 0}`
  }

  isReady(w: number, h: number, isLight: boolean): boolean {
    return this.stage >= 3 && Boolean(this.canvas) && this.key === this.makeKey(w, h, isLight)
  }

  stepBake(params: {
    source: StaticBackdropSource
    tree: TreeGeometry
    w: number
    h: number
    time: number
    isLight: boolean
  }): boolean {
    const { source, tree, w, h, time, isLight } = params
    const targetKey = this.makeKey(w, h, isLight)
    if (this.key !== targetKey) {
      this.clear()
      this.key = targetKey
    }
    if (this.stage === 0) {
      const dpr = w <= 520 ? 1 : Math.min(getEffectiveDpr(), 1.5)
      const off = document.createElement('canvas')
      off.width = Math.max(1, Math.ceil(w * dpr))
      off.height = Math.max(1, Math.ceil(h * dpr))
      const octx = off.getContext('2d')
      if (!octx) {
        return false
      }
      octx.scale(dpr, dpr)
      source.drawAtmosphericSky(octx, { w, h, time, isLight, parallaxX: 0, parallaxY: 0 })
      source.drawWellOfUrd(octx, { tree, waterRipples: [], w, h, time, isLight })
      this.canvas = off
      this.ctx = octx
      this.stage = 1
      return true
    }
    if (this.stage === 1 && this.ctx) {
      source.drawCanopyAndLeaves(this.ctx, tree, w, h, time, isLight)
      this.stage = 2
      return true
    }
    if (this.stage === 2 && this.ctx) {
      source.drawYggdrasilWood(this.ctx, tree, w, h, time, isLight)
      this.stage = 3
      return true
    }
    return false
  }

  draw(targetCtx: CanvasRenderingContext2D, w: number, h: number): boolean {
    if (!this.canvas) {
      return false
    }
    targetCtx.drawImage(this.canvas, 0, 0, w, h)
    return true
  }
}

export function drawTargetedBifrostSurgeEffect(
  ctx: CanvasRenderingContext2D,
  branches: Branch[],
  hoveredRealm: RealmNode | null,
  time: number,
  isLight: boolean,
): void {
  if (!hoveredRealm) {
    return
  }
  ctx.save()
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
  for (const br of branches) {
    if (br.realmId !== hoveredRealm.id) {
      continue
    }
    ctx.beginPath()
    ctx.moveTo(br.x1, br.y1)
    ctx.quadraticCurveTo(br.cx, br.cy, br.x2, br.y2)
    ctx.lineWidth = Math.max(16, br.w1 * 0.9)
    ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.28)' : 'rgba(251, 146, 60, 0.22)'
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(br.x1, br.y1)
    ctx.quadraticCurveTo(br.cx, br.cy, br.x2, br.y2)
    ctx.lineWidth = Math.max(6, br.w1 * 0.35)
    ctx.strokeStyle = isLight ? 'rgba(234, 88, 12, 0.85)' : 'rgba(254, 215, 170, 0.75)'
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(br.x1, br.y1)
    ctx.quadraticCurveTo(br.cx, br.cy, br.x2, br.y2)
    ctx.lineWidth = 2.5
    ctx.strokeStyle = isLight ? '#fef08a' : '#ffffff'
    ctx.stroke()

    for (let p = 0; p < 3; p++) {
      const pulseT = (time * 1.5 + p * 0.33) % 1.0
      const px = qbz(br.x1, br.cx, br.x2, pulseT)
      const py = qbz(br.y1, br.cy, br.y2, pulseT)
      const flare = ctx.createRadialGradient(px, py, 0, px, py, 14)
      flare.addColorStop(0, isLight ? '#fffbeb' : '#ffffff')
      flare.addColorStop(0.35, isLight ? '#f59e0b' : '#fbbf24')
      flare.addColorStop(1, 'rgba(249, 115, 22, 0)')
      ctx.fillStyle = flare
      ctx.beginPath()
      ctx.arc(px, py, 14, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}
