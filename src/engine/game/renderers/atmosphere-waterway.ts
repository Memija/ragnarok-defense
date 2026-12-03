import { getEffectiveDpr } from '@/config'
import type { Grid } from '@/engine/Grid'

import type { WeatherParticle } from '../types'
import { getAlthjofMillLayout } from '../weather'
import {
  drawAndvariLiveAtmosphere,
  drawWaterwayRightThreshold,
} from './atmosphere-waterway-andvari'
import type { GameSpriteCacheStore } from './sprite-caches'
import { MOTE_SPRITE_LOGICAL } from './sprite-caches'
import { buildAlthjofAtmosCanvases } from './waterway-atmos-althjof'
import { buildAndvariAtmosCanvases } from './waterway-atmos-andvari'

const TAU = Math.PI * 2

export interface WaterwayAtmosDrawOpts {
  width: number
  height: number
  isLight: boolean
  city?: string
  grid: Grid
  weatherParticles: readonly WeatherParticle[]
  sprites: GameSpriteCacheStore
}

export class WaterwayAtmosRenderer {
  private cachedAtmosKey = ''
  private cachedAtmosBackCanvas: HTMLCanvasElement | null = null
  private cachedAtmosFrontCanvas: HTMLCanvasElement | null = null
  private cachedWaterwheelCanvas: HTMLCanvasElement | null = null
  private cachedWaterwheelRadius = 0
  private cachedPinionCanvas: HTMLCanvasElement | null = null
  private cachedPinionRadius = 0

  clear(): void {
    this.cachedAtmosKey = ''
    this.cachedAtmosBackCanvas = null
    this.cachedAtmosFrontCanvas = null
    this.cachedWaterwheelCanvas = null
    this.cachedPinionCanvas = null
  }

  private ensureCache(dpr: number, opts: WaterwayAtmosDrawOpts): void {
    const isAlthjof = opts.city === 'althjofs-wheel'
    const gridX = opts.grid.startX
    const key = `ww2|${dpr}|${opts.width}|${opts.height}|${gridX}|${opts.city || ''}|${opts.isLight ? 1 : 0}`
    if (
      this.cachedAtmosKey === key &&
      this.cachedAtmosBackCanvas &&
      this.cachedAtmosFrontCanvas &&
      this.cachedWaterwheelCanvas &&
      (!isAlthjof || this.cachedPinionCanvas)
    ) {
      return
    }
    this.cachedAtmosKey = key

    const buildOpts = {
      dpr,
      w: opts.width,
      h: opts.height,
      gridX,
      isLight: opts.isLight,
      grid: opts.grid,
      city: opts.city,
    }
    const built = isAlthjof
      ? buildAlthjofAtmosCanvases(buildOpts)
      : buildAndvariAtmosCanvases(buildOpts)

    this.cachedAtmosBackCanvas = built.backCanvas
    this.cachedAtmosFrontCanvas = built.frontCanvas
    this.cachedWaterwheelCanvas = built.waterwheelCanvas
    this.cachedWaterwheelRadius = built.waterwheelRadius
    this.cachedPinionCanvas = built.pinionCanvas
    this.cachedPinionRadius = built.pinionRadius
  }

  drawRightThreshold(ctx: CanvasRenderingContext2D, opts: WaterwayAtmosDrawOpts): void {
    drawWaterwayRightThreshold(ctx, {
      width: opts.width,
      height: opts.height,
      city: opts.city,
      grid: opts.grid,
      frontCanvas: this.cachedAtmosFrontCanvas,
      sprites: opts.sprites,
    })
  }

  drawAtmosphere(ctx: CanvasRenderingContext2D, opts: WaterwayAtmosDrawOpts): void {
    ctx.save()
    const dpr = getEffectiveDpr()
    this.ensureCache(dpr, opts)
    if (this.cachedAtmosBackCanvas) {
      ctx.drawImage(this.cachedAtmosBackCanvas, 0, 0, opts.width, opts.height)
    }

    const time = performance.now() / 1000
    if (opts.city === 'althjofs-wheel') {
      drawAlthjofLiveAtmosphere(ctx, {
        opts,
        time,
        waterwheelCanvas: this.cachedWaterwheelCanvas,
        waterwheelRadius: this.cachedWaterwheelRadius,
        pinionCanvas: this.cachedPinionCanvas,
        pinionRadius: this.cachedPinionRadius,
      })
    } else {
      drawAndvariLiveAtmosphere(ctx, {
        opts,
        time,
        waterwheelCanvas: this.cachedWaterwheelCanvas,
        waterwheelRadius: this.cachedWaterwheelRadius,
      })
    }
    ctx.restore()
  }
}

function drawAlthjofLiveAtmosphere(
  ctx: CanvasRenderingContext2D,
  params: {
    opts: WaterwayAtmosDrawOpts
    time: number
    waterwheelCanvas: HTMLCanvasElement | null
    waterwheelRadius: number
    pinionCanvas: HTMLCanvasElement | null
    pinionRadius: number
  },
): void {
  const { opts, time, waterwheelCanvas, waterwheelRadius, pinionCanvas, pinionRadius } = params
  const { width: w, height: h, isLight, grid, weatherParticles, sprites } = opts
  const gridX = grid.startX
  const { spanW, wheelR, wheelX, wheelY, pinionR, pinionX, pinionY } = getAlthjofMillLayout(
    w,
    h,
    gridX,
  )

  for (let wi = 0; wi < 18; wi++) {
    const laneIdx = wi % grid.rows
    const laneY = laneIdx * grid.cellHeight
    const wy = laneY + 12 + ((wi * 29) % Math.max(16, grid.cellHeight - 24))
    const streamT = 1 - ((time * (0.28 + (wi % 3) * 0.06) + wi * 0.19) % 1)
    const wxStart = gridX + streamT * Math.max(40, spanW - 90)
    const wLen = 65 + (wi % 4) * 28
    const streamSprite = sprites.getCanalStreamSprite(isLight, wi % 3)
    const waveShift = Math.sin(time * 3.2 + wi) * 2.2
    ctx.drawImage(streamSprite, wxStart, wy - 8 + waveShift, wLen, 16)
  }

  const crystalStalactites = [
    { x: gridX + spanW * 0.16, len: 36, idx: 0 },
    { x: gridX + spanW * 0.28, len: 52, idx: 1 },
    { x: gridX + spanW * 0.47, len: 42, idx: 2 },
    { x: gridX + spanW * 0.62, len: 56, idx: 3 },
    { x: gridX + spanW * 0.77, len: 38, idx: 4 },
    { x: gridX + spanW * 0.9, len: 48, idx: 5 },
  ]
  for (let ci = 0; ci < crystalStalactites.length; ci++) {
    const st = crystalStalactites[ci]
    const cPulse = Math.sin(time * 2.1 + st.idx * 1.4) * 0.24 + 0.76
    ctx.fillStyle = `rgba(20, 184, 166, ${(0.24 * cPulse).toFixed(2)})`
    ctx.beginPath()
    ctx.arc(st.x, st.len + 6, 9, 0, TAU)
    ctx.fill()
    ctx.fillStyle = `rgba(94, 234, 212, ${(0.82 * cPulse).toFixed(2)})`
    ctx.beginPath()
    ctx.moveTo(st.x, st.len - 2)
    ctx.lineTo(st.x + 3.5, st.len + 8)
    ctx.lineTo(st.x, st.len + 13)
    ctx.lineTo(st.x - 3.5, st.len + 8)
    ctx.closePath()
    ctx.fill()
  }

  const rawWheelRot = time * 0.52
  const wheelRot = rawWheelRot % TAU
  const pinionRot = (-rawWheelRot * (wheelR / Math.max(18, pinionR))) % TAU
  const idlerScale = 0.62
  const idlerR = Math.max(14, pinionR * idlerScale)
  const idlerRot = (rawWheelRot * (wheelR / idlerR)) % TAU

  ctx.save()
  ctx.globalAlpha = isLight ? 0.58 : 0.68

  const shaftSpan = Math.max(0, pinionX - gridX)
  if (shaftSpan > 20) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.68)'
    for (let sb = 0; sb < 4; sb++) {
      const sFrac = 1 - ((time * 0.65 + sb * 0.25) % 1)
      const sx = gridX + sFrac * shaftSpan
      ctx.fillRect(sx - 4, pinionY - 3, 8, 2)
    }
  }

  if (pinionCanvas) {
    const pr = pinionRadius
    ctx.save()
    ctx.translate(pinionX - pinionR * 0.34, pinionY + pinionR + idlerR - 5)
    ctx.rotate(idlerRot)
    const ir = pr * idlerScale
    ctx.drawImage(pinionCanvas, -ir, -ir, ir * 2, ir * 2)
    ctx.restore()

    ctx.save()
    ctx.translate(pinionX, pinionY)
    ctx.rotate(pinionRot)
    ctx.drawImage(pinionCanvas, -pr, -pr, pr * 2, pr * 2)
    ctx.restore()
  }

  ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(0, 0, 0, 0.55)'
  ctx.beginPath()
  ctx.arc(wheelX + 5, wheelY + 6, wheelR + 10, 0, TAU)
  ctx.fill()

  ctx.save()
  ctx.translate(wheelX, wheelY)
  ctx.rotate(wheelRot)
  if (waterwheelCanvas) {
    const wr = waterwheelRadius
    ctx.drawImage(waterwheelCanvas, -wr, -wr, wr * 2, wr * 2)
  }
  ctx.restore()

  const flumeEndX = wheelX + wheelR * 0.14
  const flumeY = Math.max(18, wheelY - wheelR - 20)
  const pourImpactY = wheelY - wheelR * 0.86
  const pourGrad = ctx.createLinearGradient(flumeEndX, flumeY + 8, flumeEndX + 18, pourImpactY + 18)
  pourGrad.addColorStop(0, 'rgba(240, 253, 250, 0.96)')
  pourGrad.addColorStop(0.45, 'rgba(94, 234, 212, 0.88)')
  pourGrad.addColorStop(1, 'rgba(14, 165, 233, 0.72)')
  ctx.fillStyle = pourGrad
  ctx.beginPath()
  ctx.moveTo(flumeEndX + 14, flumeY + 11)
  ctx.quadraticCurveTo(flumeEndX + 2, flumeY + 24, wheelX + wheelR * 0.24, pourImpactY + 12)
  ctx.lineTo(wheelX + wheelR * 0.38, pourImpactY + 18)
  ctx.quadraticCurveTo(flumeEndX + 16, flumeY + 26, flumeEndX + 26, flumeY + 11)
  ctx.closePath()
  ctx.fill()

  for (let si = 0; si < 6; si++) {
    const sPhase = (time * 3.6 + si * 0.18) % 1
    const spX = wheelX + wheelR * 0.28 + Math.cos(si * 1.9) * 20 * sPhase
    const spY = pourImpactY + 12 - sPhase * 15 + sPhase * sPhase * 22
    ctx.fillStyle = `rgba(240, 253, 250, ${((1 - sPhase) * 0.88).toFixed(2)})`
    ctx.beginPath()
    ctx.arc(spX, spY, 2 + (1 - sPhase) * 2.2, 0, TAU)
    ctx.fill()
  }

  for (let wDrop = 0; wDrop < 11; wDrop++) {
    const dropPhase = (time * 2.1 + wDrop * 0.27) % 1
    const arcAng = -0.55 + dropPhase * 1.65
    const dropX = wheelX + Math.cos(arcAng) * (wheelR + 6) + Math.sin(wDrop * 2.4) * 5
    const dropY = wheelY + Math.sin(arcAng) * (wheelR + 6) + dropPhase * 18
    ctx.fillStyle = `rgba(204, 251, 241, ${((1 - dropPhase * 0.75) * 0.82).toFixed(2)})`
    ctx.beginPath()
    ctx.ellipse(dropX, dropY, 2.2, 4.5 + dropPhase * 4, 0.15, 0, TAU)
    ctx.fill()
  }

  const foamBaseY = wheelY + wheelR + 2
  const foamSprite = sprites.getRadialHaloSprite(
    'tailrace-foam',
    'rgba(255, 255, 255, 0.92)',
    'rgba(153, 246, 228, 0.65)',
    0.45,
  )
  ctx.drawImage(foamSprite, wheelX + 10 - wheelR * 0.88, foamBaseY - 22, wheelR * 1.76, 44)

  const sluiceX = wheelX - wheelR * 0.85
  const sluiceW = wheelR * 1.65
  const sluiceY = Math.min(h - 24, wheelY + wheelR + 4)
  for (let gi = 1; gi <= 5; gi += 2) {
    const gPulse = Math.max(0, Math.sin(time * 3.1 + gi * 2.1))
    if (gPulse > 0.25) {
      const gx = sluiceX + (sluiceW * gi) / 7 + 7
      ctx.fillStyle = `rgba(254, 240, 138, ${(gPulse * 0.95).toFixed(2)})`
      ctx.beginPath()
      ctx.arc(gx, sluiceY + 7, 2.8 * gPulse, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()

  const mistSprite = sprites.getRadialHaloSprite(
    isLight ? 'canal-mist-light' : 'canal-mist-dark',
    isLight ? 'rgba(20, 184, 166, 0.08)' : 'rgba(45, 212, 191, 0.10)',
    isLight ? 'rgba(14, 165, 233, 0.03)' : 'rgba(20, 184, 166, 0.04)',
    0.55,
  )
  for (let f = 0; f < 3; f++) {
    const fX = gridX + ((time * 20 + f * 290) % spanW)
    const fY = h * (0.28 + f * 0.28)
    ctx.drawImage(mistSprite, fX - 175, fY - 60, 350, 120)
  }

  const spraySprite = sprites.getMoteSprite(isLight ? '#0d9488' : '#5eead4', '#14b8a6', 6)
  const goldSprite = sprites.getMoteSprite(isLight ? '#d97706' : '#fde047', '#f59e0b', 6)
  const moteScale = MOTE_SPRITE_LOGICAL * 0.25
  const sprayAlphaScale = isLight ? 0.55 : 0.82
  const goldAlphaScale = isLight ? 0.55 : 0.78
  for (let i = 0; i < weatherParticles.length; i++) {
    if (i % 5 === 0) {
      continue
    }
    const p = weatherParticles[i]
    ctx.globalAlpha = p.alpha * sprayAlphaScale
    const drawSz = p.size * moteScale
    ctx.drawImage(spraySprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
  }
  for (let i = 0; i < weatherParticles.length; i += 5) {
    const p = weatherParticles[i]
    ctx.globalAlpha = p.alpha * goldAlphaScale
    const drawSz = p.size * moteScale
    ctx.drawImage(goldSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
  }
  ctx.globalAlpha = 1
}
