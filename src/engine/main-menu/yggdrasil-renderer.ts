import { getEffectiveDpr } from '@/config'

import type { TreeGeometry } from './tree-builder'
import { type Branch, type RealmNode, sr, type WaterRipple } from './types'
import { drawTargetedBifrostSurgeEffect } from './yggdrasil-effects'

const AURORA_LIGHT_WAVES = [
  { color: 'rgba(56, 189, 248, 0.10)', yRatio: 0.16, freq: 0.003, speed: 0.4 },
  { color: 'rgba(45, 212, 191, 0.08)', yRatio: 0.22, freq: 0.004, speed: 0.3 },
  { color: 'rgba(125, 211, 252, 0.10)', yRatio: 0.13, freq: 0.002, speed: 0.5 },
]

const AURORA_DARK_WAVES = [
  { color: 'rgba(34, 211, 238, 0.14)', yRatio: 0.16, freq: 0.003, speed: 0.4 },
  { color: 'rgba(45, 212, 191, 0.12)', yRatio: 0.22, freq: 0.004, speed: 0.3 },
  { color: 'rgba(167, 139, 250, 0.08)', yRatio: 0.13, freq: 0.002, speed: 0.5 },
]

export class YggdrasilBackdropRenderer {
  private cachedWoodCanvas: HTMLCanvasElement | null = null
  private cachedWoodBounds = { x: 0, y: 0, w: 0, h: 0 }
  private cachedWoodKey = ''
  private cachedSapLayers: HTMLCanvasElement[] = []
  private cachedCanopyLayers: HTMLCanvasElement[] = []
  private cachedCanopyBounds = { x: 0, y: 0, w: 0, h: 0 }
  private cachedCanopyKey = ''
  private cachedSkyGrad: CanvasGradient | null = null
  private cachedSkyKey = ''
  private cachedWaterGrad: CanvasGradient | null = null
  private cachedWaterKey = ''

  clearCaches(): void {
    this.cachedWoodCanvas = null
    this.cachedWoodKey = ''
    this.cachedSapLayers = []
    this.cachedCanopyLayers = []
    this.cachedCanopyKey = ''
    this.cachedSkyGrad = null
    this.cachedSkyKey = ''
    this.cachedWaterGrad = null
    this.cachedWaterKey = ''
  }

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
  ): void {
    const { w, h, time, isLight, parallaxX, parallaxY } = params
    const skyKey = `${h}|${isLight ? 1 : 0}`
    if (!this.cachedSkyGrad || this.cachedSkyKey !== skyKey) {
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      if (isLight) {
        sky.addColorStop(0.0, '#cffafe')
        sky.addColorStop(0.35, '#e0f2fe')
        sky.addColorStop(0.7, '#f0f9ff')
        sky.addColorStop(0.9, '#fef3c7')
        sky.addColorStop(1.0, '#fffbeb')
      } else {
        sky.addColorStop(0.0, '#02050f')
        sky.addColorStop(0.3, '#05122e')
        sky.addColorStop(0.65, '#081e3a')
        sky.addColorStop(0.85, '#031020')
        sky.addColorStop(1.0, '#01050d')
      }
      this.cachedSkyGrad = sky
      this.cachedSkyKey = skyKey
    }
    ctx.fillStyle = this.cachedSkyGrad
    ctx.fillRect(0, 0, w, h)

    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'multiply' : 'lighter'
    const waves = isLight ? AURORA_LIGHT_WAVES : AURORA_DARK_WAVES
    for (const au of waves) {
      const baseAy = h * au.yRatio
      ctx.beginPath()
      ctx.moveTo(0, 0)
      const steps = 24
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * w
        const wave =
          Math.sin(time * au.speed + x * au.freq) * (h * 0.07) +
          Math.cos(time * (au.speed * 0.7) + x * (au.freq * 2)) * (h * 0.03)
        ctx.lineTo(x, baseAy + wave)
      }
      ctx.lineTo(w, 0)
      ctx.closePath()
      ctx.fillStyle = au.color
      ctx.fill()
    }
    ctx.restore()

    ctx.save()
    ctx.fillStyle = isLight ? '#b45309' : '#e0f2fe'
    const alphaScale = isLight ? 0.5 : 1.0
    for (let i = 0; i < 70; i++) {
      const sx = (sr(i * 19) * w + parallaxX * 0.25 + w) % w
      const sy = (sr(i * 29) * h * 0.8 + parallaxY * 0.25 + h) % h
      const twinkle = 0.2 + 0.35 * Math.sin(time * 2.2 + i * 1.7)
      ctx.globalAlpha = twinkle * alphaScale
      ctx.fillRect(sx, sy, 1.4, 1.4)
    }
    ctx.restore()
  }

  ensureCanopyCache(tree: TreeGeometry, w: number, h: number, isLight: boolean): void {
    const dpr = w <= 520 ? 1 : Math.min(getEffectiveDpr(), 1.25)
    const key = `${dpr}|${w}|${h}|${isLight ? 1 : 0}`
    if (this.cachedCanopyLayers.length === 2 && this.cachedCanopyKey === key) {
      return
    }
    let minX = w
    let minY = h
    let maxX = 0
    let maxY = 0
    for (const cc of tree.canopyClouds) {
      if (cc.x - cc.rx < minX) {
        minX = cc.x - cc.rx
      }
      if (cc.y - cc.ry < minY) {
        minY = cc.y - cc.ry
      }
      if (cc.x + cc.rx > maxX) {
        maxX = cc.x + cc.rx
      }
      if (cc.y + cc.ry > maxY) {
        maxY = cc.y + cc.ry
      }
    }
    for (const batch of tree.leafBatches) {
      for (const lf of batch.leaves) {
        const pad = Math.max(lf.rx, lf.ry) + 2
        if (lf.x - pad < minX) {
          minX = lf.x - pad
        }
        if (lf.y - pad < minY) {
          minY = lf.y - pad
        }
        if (lf.x + pad > maxX) {
          maxX = lf.x + pad
        }
        if (lf.y + pad > maxY) {
          maxY = lf.y + pad
        }
      }
    }
    minX = Math.max(0, Math.floor(minX - 6))
    minY = Math.max(0, Math.floor(minY - 6))
    maxX = Math.min(w, Math.ceil(maxX + 6))
    maxY = Math.min(h, Math.ceil(maxY + 6))
    const bw = Math.max(1, maxX - minX)
    const bh = Math.max(1, maxY - minY)
    this.cachedCanopyBounds = { x: minX, y: minY, w: bw, h: bh }

    const layers: HTMLCanvasElement[] = []
    const ctxs: CanvasRenderingContext2D[] = []
    for (let l = 0; l < 2; l++) {
      const off = document.createElement('canvas')
      off.width = Math.max(1, Math.ceil(bw * dpr))
      off.height = Math.max(1, Math.ceil(bh * dpr))
      const octx = off.getContext('2d')!
      octx.scale(dpr, dpr)
      octx.translate(-minX, -minY)
      layers.push(off)
      ctxs.push(octx)
    }

    const cloudCtx = ctxs[0]
    const tau = Math.PI * 2
    for (const cc of tree.canopyClouds) {
      cloudCtx.beginPath()
      cloudCtx.ellipse(cc.x, cc.y, cc.rx, cc.ry, 0, 0, tau)
      cloudCtx.fillStyle = isLight ? cc.colorLight : cc.colorDark
      cloudCtx.fill()
    }

    const leafAlpha = isLight ? 0.92 : 0.88
    ctxs[0].globalAlpha = leafAlpha
    ctxs[1].globalAlpha = leafAlpha
    for (const batch of tree.leafBatches) {
      const fill = isLight ? batch.colorLight : batch.colorDark
      const leaves = batch.leaves
      for (let l = 0; l < 2; l++) {
        const octx = ctxs[l]
        octx.fillStyle = fill
        octx.beginPath()
        for (let li = l; li < leaves.length; li += 2) {
          const lf = leaves[li]
          octx.moveTo(lf.x + Math.cos(lf.rot) * lf.rx, lf.y + Math.sin(lf.rot) * lf.rx)
          octx.ellipse(lf.x, lf.y, lf.rx, lf.ry, lf.rot, 0, tau)
        }
        octx.fill()
      }
    }

    this.cachedCanopyLayers = layers
    this.cachedCanopyKey = key
  }

  drawCanopyAndLeaves(
    ctx: CanvasRenderingContext2D,
    tree: TreeGeometry,
    w: number,
    h: number,
    time: number,
    isLight: boolean,
  ): void {
    this.ensureCanopyCache(tree, w, h, isLight)
    const b = this.cachedCanopyBounds
    const sway0 = Math.sin(time * 1.5) * 2.5
    const sway1 = Math.sin(time * 1.8 + 2.4) * 2.5
    ctx.drawImage(this.cachedCanopyLayers[0], b.x + sway0, b.y, b.w, b.h)
    ctx.drawImage(this.cachedCanopyLayers[1], b.x + sway1, b.y, b.w, b.h)
  }

  ensureWoodCache(branches: Branch[], w: number, h: number, isLight: boolean): void {
    const dpr = w <= 520 ? 1 : Math.min(getEffectiveDpr(), 1.25)
    const woodKey = `${dpr}|${w}|${h}|${isLight ? 1 : 0}`
    if (
      this.cachedWoodCanvas &&
      this.cachedSapLayers.length === 2 &&
      this.cachedWoodKey === woodKey
    ) {
      return
    }
    let minX = w
    let minY = h
    let maxX = 0
    let maxY = 0
    for (const br of branches) {
      const pad = Math.max(br.w1, br.w2) * 0.7 + 4
      const xMin = Math.min(br.x1, br.cx, br.x2) - pad
      const xMax = Math.max(br.x1, br.cx, br.x2) + pad
      const yMin = Math.min(br.y1, br.cy, br.y2) - pad
      const yMax = Math.max(br.y1, br.cy, br.y2) + pad
      if (xMin < minX) {
        minX = xMin
      }
      if (yMin < minY) {
        minY = yMin
      }
      if (xMax > maxX) {
        maxX = xMax
      }
      if (yMax > maxY) {
        maxY = yMax
      }
    }
    minX = Math.max(0, Math.floor(minX))
    minY = Math.max(0, Math.floor(minY))
    maxX = Math.min(w, Math.ceil(maxX))
    maxY = Math.min(h, Math.ceil(maxY))
    const bw = Math.max(1, maxX - minX)
    const bh = Math.max(1, maxY - minY)
    this.cachedWoodBounds = { x: minX, y: minY, w: bw, h: bh }

    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil(bw * dpr))
    off.height = Math.max(1, Math.ceil(bh * dpr))
    const octx = off.getContext('2d')!
    octx.scale(dpr, dpr)
    octx.translate(-minX, -minY)
    octx.lineCap = 'round'
    octx.lineJoin = 'round'

    const barkOuter = isLight ? '#24160d' : '#100805'
    const barkCore = isLight ? '#382013' : '#1e1109'
    const barkRidge = isLight ? '#54301d' : '#331c10'

    for (const br of branches) {
      const avgW = (br.w1 + br.w2) * 0.5
      octx.beginPath()
      octx.moveTo(br.x1, br.y1)
      octx.quadraticCurveTo(br.cx, br.cy, br.x2, br.y2)
      octx.lineWidth = avgW * 1.15
      octx.strokeStyle = barkOuter
      octx.stroke()

      octx.beginPath()
      octx.moveTo(br.x1, br.y1)
      octx.quadraticCurveTo(br.cx, br.cy, br.x2, br.y2)
      octx.lineWidth = avgW * 0.75
      octx.strokeStyle = barkCore
      octx.stroke()

      octx.beginPath()
      octx.moveTo(br.x1, br.y1)
      octx.quadraticCurveTo(br.cx - avgW * 0.12, br.cy, br.x2, br.y2)
      octx.lineWidth = Math.max(1.0, avgW * 0.22)
      octx.strokeStyle = barkRidge
      octx.stroke()

      if (!br.isRoot && avgW > 4) {
        octx.beginPath()
        octx.moveTo(br.x1, br.y1 - avgW * 0.38)
        octx.quadraticCurveTo(br.cx, br.cy - avgW * 0.38, br.x2, br.y2 - avgW * 0.38)
        octx.lineWidth = Math.max(1.0, avgW * 0.14)
        octx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(224, 242, 254, 0.38)'
        octx.stroke()
      }
    }

    const sapLayers: HTMLCanvasElement[] = []
    const outerSapColor = isLight ? '#0284c7' : '#38bdf8'
    const innerSapColor = isLight ? '#fef08a' : '#e0f2fe'
    for (let layerIdx = 0; layerIdx < 2; layerIdx++) {
      const sapCanvas = document.createElement('canvas')
      sapCanvas.width = Math.max(1, Math.ceil(bw * dpr))
      sapCanvas.height = Math.max(1, Math.ceil(bh * dpr))
      const sctx = sapCanvas.getContext('2d')!
      sctx.scale(dpr, dpr)
      sctx.translate(-minX, -minY)
      sctx.lineCap = 'round'
      sctx.lineJoin = 'round'
      if (!isLight) {
        sctx.globalCompositeOperation = 'lighter'
      }
      for (const br of branches) {
        if ((Math.floor(br.seed) & 1) !== layerIdx) {
          continue
        }
        sctx.beginPath()
        sctx.moveTo(br.x1, br.y1)
        sctx.quadraticCurveTo(br.cx, br.cy, br.x2, br.y2)
        sctx.lineWidth = Math.max(1.3, br.w1 * 0.08)
        sctx.strokeStyle = outerSapColor
        sctx.globalAlpha = 1.0
        sctx.stroke()

        sctx.lineWidth = Math.max(0.6, br.w1 * 0.03)
        sctx.strokeStyle = innerSapColor
        sctx.globalAlpha = isLight ? 0.75 : 0.85
        sctx.stroke()
      }
      sapLayers.push(sapCanvas)
    }

    this.cachedWoodCanvas = off
    this.cachedSapLayers = sapLayers
    this.cachedWoodKey = woodKey
  }

  drawYggdrasilWood(
    ctx: CanvasRenderingContext2D,
    tree: TreeGeometry,
    w: number,
    h: number,
    time: number,
    isLight: boolean,
  ): void {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const branches = tree.sortedBranches
    this.ensureWoodCache(branches, w, h, isLight)
    const wb = this.cachedWoodBounds
    ctx.drawImage(this.cachedWoodCanvas!, wb.x, wb.y, wb.w, wb.h)

    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    const pulseA = Math.min(1, (0.28 + 0.22 * Math.sin(time * 2.0)) * (isLight ? 1.15 : 1.0))
    const pulseB = Math.min(
      1,
      (0.28 + 0.22 * Math.sin(time * 2.0 + Math.PI)) * (isLight ? 1.15 : 1.0),
    )
    ctx.globalAlpha = pulseA
    ctx.drawImage(this.cachedSapLayers[0], wb.x, wb.y, wb.w, wb.h)
    ctx.globalAlpha = pulseB
    ctx.drawImage(this.cachedSapLayers[1], wb.x, wb.y, wb.w, wb.h)
    ctx.globalAlpha = 1.0

    for (const br of branches) {
      const bh = br.hover
      if (bh <= 0.01) {
        continue
      }
      const pulse = 0.28 + 0.22 * Math.sin(time * 2.0 + br.seed) + bh * 0.6
      ctx.beginPath()
      ctx.moveTo(br.x1, br.y1)
      ctx.quadraticCurveTo(br.cx, br.cy, br.x2, br.y2)
      ctx.lineWidth = Math.max(1.3, br.w1 * 0.08) + bh * 3.5
      ctx.strokeStyle = isLight
        ? `rgba(2, 132, 199, ${Math.min(1, pulse * 1.2)})`
        : `rgba(56, 189, 248, ${Math.min(1, pulse)})`
      ctx.stroke()

      ctx.lineWidth = Math.max(0.6, br.w1 * 0.03) + bh * 1.5
      ctx.strokeStyle = isLight
        ? `rgba(254, 240, 138, ${Math.min(1, pulse * 0.9)})`
        : `rgba(224, 242, 254, ${Math.min(1, pulse * 0.85)})`
      ctx.stroke()

      if (bh > 0.1) {
        ctx.lineWidth = Math.max(0.8, br.w1 * 0.03) + bh * 1.8
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + bh * 0.55})`
        ctx.stroke()
      }
    }

    const runes = ['ᛃ', 'ᚷ', 'ᚷ', 'ᛞ', 'ᚱ', 'ᚨ', 'ᛊ', 'ᛁ', 'ᛚ']
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < 9; i++) {
      const t = 0.1 + (i / 9) * 0.8
      const ry = tree.trunkBaseY - t * (tree.trunkBaseY - tree.trunkTopY)
      const rx = tree.trunkCenterX + Math.sin(i * 2.3) * 8
      const wave = Math.sin(time * 2.0 - i * 0.4)
      const alpha = 0.5 + 0.5 * Math.max(0, wave)
      ctx.font = `bold ${18 + (i % 3) * 3}px serif`
      ctx.fillStyle = isLight ? `rgba(2, 132, 199, ${alpha})` : `rgba(125, 211, 252, ${alpha})`
      ctx.fillText(runes[i], rx, ry)
    }
    ctx.restore()
  }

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
  ): void {
    const { tree, waterRipples, w, h, time, isLight } = params
    const poolY = tree.trunkBaseY + h * 0.04
    const poolH = h - poolY
    const waterKey = `${poolY}|${h}|${isLight ? 1 : 0}`
    if (!this.cachedWaterGrad || this.cachedWaterKey !== waterKey) {
      const waterGrad = ctx.createLinearGradient(0, poolY, 0, h)
      if (isLight) {
        waterGrad.addColorStop(0, 'rgba(186, 230, 253, 0.45)')
        waterGrad.addColorStop(1, 'rgba(125, 211, 252, 0.85)')
      } else {
        waterGrad.addColorStop(0, 'rgba(8, 14, 28, 0.45)')
        waterGrad.addColorStop(1, 'rgba(2, 5, 16, 0.95)')
      }
      this.cachedWaterGrad = waterGrad
      this.cachedWaterKey = waterKey
    }
    ctx.fillStyle = this.cachedWaterGrad
    ctx.fillRect(0, poolY, w, poolH)

    if (Math.random() < 0.04 && waterRipples.length < 5) {
      waterRipples.push({
        x: tree.trunkCenterX + (Math.random() - 0.5) * w * 0.22,
        y: poolY + Math.random() * poolH * 0.5,
        r: 2,
        maxR: 24 + Math.random() * 26,
        life: 1.0,
      })
    }

    for (let i = waterRipples.length - 1; i >= 0; i--) {
      const rip = waterRipples[i]
      rip.r += 0.45
      rip.life = 1 - rip.r / rip.maxR
      if (rip.life <= 0) {
        waterRipples.splice(i, 1)
        continue
      }
      ctx.beginPath()
      ctx.ellipse(rip.x, rip.y, rip.r, rip.r * 0.35, 0, 0, Math.PI * 2)
      ctx.strokeStyle = isLight
        ? `rgba(2, 132, 199, ${rip.life * 0.45})`
        : `rgba(56, 189, 248, ${rip.life * 0.35})`
      ctx.lineWidth = 1.2
      ctx.stroke()
    }

    const urdRunes = ['ᚢ', 'ᚱ', 'ᛞ']
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 20px serif'
    for (let i = 0; i < 3; i++) {
      const rx = tree.trunkCenterX + (i - 1) * 65
      const ry = poolY + poolH * 0.5 + Math.sin(time * 1.5 + i) * 2
      const pulse = 0.35 + 0.25 * Math.sin(time * 2 + i * 2)
      ctx.fillStyle = isLight
        ? `rgba(3, 105, 161, ${pulse * 1.2})`
        : `rgba(125, 211, 252, ${pulse})`
      ctx.fillText(urdRunes[i], rx, ry)
    }
    ctx.restore()
  }

  drawTargetedBifrostSurge(
    ctx: CanvasRenderingContext2D,
    branches: Branch[],
    hoveredRealm: RealmNode | null,
    time: number,
    isLight: boolean,
  ): void {
    drawTargetedBifrostSurgeEffect(ctx, branches, hoveredRealm, time, isLight)
  }
}
