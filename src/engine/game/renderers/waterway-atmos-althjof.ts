import type { Grid } from '@/engine/Grid'

import { getAlthjofMillLayout } from '../weather'
import { buildAlthjofWheelSprite, buildMillPinionSprite } from './waterwheel-sprites'

export interface WaterwayAtmosBuildOpts {
  dpr: number
  w: number
  h: number
  gridX: number
  isLight: boolean
  grid: Grid
  city?: string
}

export interface WaterwayAtmosBuildResult {
  backCanvas: HTMLCanvasElement
  frontCanvas: HTMLCanvasElement
  waterwheelCanvas: HTMLCanvasElement
  waterwheelRadius: number
  pinionCanvas: HTMLCanvasElement | null
  pinionRadius: number
}

export function buildAlthjofAtmosCanvases(opts: WaterwayAtmosBuildOpts): WaterwayAtmosBuildResult {
  const { dpr, w, h, gridX, isLight, grid } = opts
  const { spanW, wheelR, wheelX, wheelY, pinionR, pinionX, pinionY } = getAlthjofMillLayout(
    w,
    h,
    gridX,
  )

  const backCanvas = buildAlthjofBackCanvas(opts, {
    spanW,
    wheelR,
    wheelX,
    wheelY,
    pinionX,
    pinionY,
  })
  const wheelSprite = buildAlthjofWheelSprite(dpr, wheelR, isLight)
  const pinionSprite = buildMillPinionSprite(dpr, pinionR, isLight)
  const frontCanvas = buildAlthjofFrontCanvas({ dpr, w, h, isLight, grid })

  return {
    backCanvas,
    frontCanvas,
    waterwheelCanvas: wheelSprite.canvas,
    waterwheelRadius: wheelSprite.radius,
    pinionCanvas: pinionSprite.canvas,
    pinionRadius: pinionSprite.radius,
  }
}

function buildAlthjofBackCanvas(
  opts: WaterwayAtmosBuildOpts,
  layout: {
    spanW: number
    wheelR: number
    wheelX: number
    wheelY: number
    pinionX: number
    pinionY: number
  },
): HTMLCanvasElement {
  const { dpr, w, h, gridX, isLight, grid } = opts
  const { spanW, wheelR, wheelX, wheelY, pinionX, pinionY } = layout
  const back = document.createElement('canvas')
  back.width = Math.ceil(w * dpr)
  back.height = Math.ceil(h * dpr)
  const bctx = back.getContext('2d')!
  bctx.scale(dpr, dpr)

  const basinGrad = bctx.createLinearGradient(gridX, 0, w, h)
  if (isLight) {
    basinGrad.addColorStop(0, '#dbeafe')
    basinGrad.addColorStop(0.35, '#ccfbf1')
    basinGrad.addColorStop(0.7, '#99f6e4')
    basinGrad.addColorStop(1, '#bae6fd')
  } else {
    basinGrad.addColorStop(0, '#06151b')
    basinGrad.addColorStop(0.35, '#07222b')
    basinGrad.addColorStop(0.7, '#051a22')
    basinGrad.addColorStop(1, '#030e14')
  }
  bctx.fillStyle = basinGrad
  bctx.fillRect(gridX, 0, spanW, h)

  const archCenters = [gridX + spanW * 0.22, gridX + spanW * 0.56, gridX + spanW * 0.85]
  const archHalfW = Math.min(92, spanW * 0.115)
  const archSpringY = h * 0.24
  const archBaseY = h * 0.88
  for (let ai = 0; ai < archCenters.length; ai++) {
    const ax = archCenters[ai]
    bctx.fillStyle = isLight ? 'rgba(148, 163, 184, 0.34)' : 'rgba(10, 24, 31, 0.72)'
    bctx.beginPath()
    bctx.moveTo(ax - archHalfW - 10, archSpringY)
    bctx.arc(ax, archSpringY, archHalfW + 10, Math.PI, 0)
    bctx.lineTo(ax + archHalfW + 10, archBaseY)
    bctx.lineTo(ax - archHalfW - 10, archBaseY)
    bctx.closePath()
    bctx.fill()

    bctx.fillStyle = isLight ? 'rgba(100, 116, 139, 0.20)' : 'rgba(2, 8, 12, 0.78)'
    bctx.beginPath()
    bctx.moveTo(ax - archHalfW, archSpringY)
    bctx.arc(ax, archSpringY, archHalfW, Math.PI, 0)
    bctx.lineTo(ax + archHalfW, archBaseY)
    bctx.lineTo(ax - archHalfW, archBaseY)
    bctx.closePath()
    bctx.fill()

    const fGlow = bctx.createRadialGradient(
      ax,
      archSpringY + 24,
      4,
      ax,
      archSpringY + 28,
      archHalfW * 0.95,
    )
    fGlow.addColorStop(0, isLight ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.19)')
    fGlow.addColorStop(0.55, isLight ? 'rgba(20, 184, 166, 0.14)' : 'rgba(20, 184, 166, 0.12)')
    fGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    bctx.fillStyle = fGlow
    bctx.fill()

    bctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.32)' : 'rgba(217, 119, 6, 0.28)'
    bctx.lineWidth = 2
    bctx.beginPath()
    bctx.arc(ax, archSpringY, archHalfW, Math.PI, 0)
    bctx.stroke()
  }

  const rows = grid.rows
  const cellH = grid.cellHeight
  for (let r = 0; r < rows; r++) {
    const laneTop = r * cellH
    const laneCenter = laneTop + cellH * 0.5
    const chGrad = bctx.createLinearGradient(gridX, laneTop, gridX, laneTop + cellH)
    if (isLight) {
      chGrad.addColorStop(0, 'rgba(13, 148, 136, 0.24)')
      chGrad.addColorStop(0.22, 'rgba(94, 234, 212, 0.36)')
      chGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.28)')
      chGrad.addColorStop(0.78, 'rgba(94, 234, 212, 0.36)')
      chGrad.addColorStop(1, 'rgba(13, 148, 136, 0.24)')
    } else {
      chGrad.addColorStop(0, 'rgba(6, 32, 38, 0.72)')
      chGrad.addColorStop(0.22, 'rgba(15, 78, 88, 0.58)')
      chGrad.addColorStop(0.5, 'rgba(11, 56, 68, 0.48)')
      chGrad.addColorStop(0.78, 'rgba(15, 78, 88, 0.58)')
      chGrad.addColorStop(1, 'rgba(6, 32, 38, 0.72)')
    }
    bctx.fillStyle = chGrad
    bctx.fillRect(gridX, laneTop, spanW, cellH)

    for (let c = 1; c < grid.cols; c += 2) {
      const ribX = gridX + c * grid.cellWidth
      bctx.fillStyle = isLight ? 'rgba(15, 118, 110, 0.10)' : 'rgba(4, 18, 24, 0.45)'
      bctx.fillRect(ribX - 5, laneCenter - cellH * 0.38, 10, cellH * 0.76)
    }
  }

  for (let r = 0; r <= rows; r++) {
    const ly = r * cellH
    const seamG = bctx.createLinearGradient(gridX, ly - 10, gridX, ly + 10)
    seamG.addColorStop(0, 'rgba(20, 184, 166, 0)')
    seamG.addColorStop(0.5, isLight ? 'rgba(20, 184, 166, 0.35)' : 'rgba(45, 212, 191, 0.28)')
    seamG.addColorStop(1, 'rgba(20, 184, 166, 0)')
    bctx.fillStyle = seamG
    bctx.fillRect(gridX, ly - 10, spanW, 20)
  }

  const cradleBotY = Math.min(h - 10, wheelY + wheelR + 26)
  bctx.fillStyle = isLight ? 'rgba(100, 116, 139, 0.48)' : 'rgba(6, 16, 22, 0.88)'
  bctx.beginPath()
  bctx.moveTo(wheelX - 18, wheelY)
  bctx.lineTo(wheelX + 18, wheelY)
  bctx.lineTo(wheelX + wheelR * 0.52, cradleBotY)
  bctx.lineTo(wheelX - wheelR * 0.52, cradleBotY)
  bctx.closePath()
  bctx.fill()
  bctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.45)' : 'rgba(217, 119, 6, 0.42)'
  bctx.lineWidth = 2
  bctx.stroke()

  const pinionPedH = Math.max(40, cradleBotY - pinionY)
  bctx.fillStyle = isLight ? 'rgba(100, 116, 139, 0.44)' : 'rgba(7, 18, 24, 0.84)'
  bctx.fillRect(pinionX - 10, pinionY, 20, pinionPedH)
  bctx.strokeStyle = 'rgba(20, 184, 166, 0.35)'
  bctx.lineWidth = 1.4
  bctx.strokeRect(pinionX - 10, pinionY, 20, pinionPedH)

  const shaftG = bctx.createLinearGradient(0, pinionY - 5, 0, pinionY + 5)
  shaftG.addColorStop(0, '#78350f')
  shaftG.addColorStop(0.4, '#fbbf24')
  shaftG.addColorStop(0.75, '#b45309')
  shaftG.addColorStop(1, '#451a03')
  bctx.fillStyle = shaftG
  bctx.fillRect(gridX, pinionY - 4.5, Math.max(0, pinionX - gridX), 9)

  const shaftLen = Math.max(0, pinionX - gridX)
  const hangerCount = Math.max(2, Math.floor(shaftLen / 130))
  for (let hi = 1; hi <= hangerCount; hi++) {
    const hx = gridX + (shaftLen * hi) / (hangerCount + 1)
    bctx.fillStyle = isLight ? '#94a3b8' : '#0b1820'
    bctx.fillRect(hx - 5, 0, 10, pinionY + 8)
    bctx.fillStyle = '#d97706'
    bctx.fillRect(hx - 7, pinionY - 7, 14, 14)
    bctx.strokeStyle = '#fde68a'
    bctx.lineWidth = 1
    bctx.strokeRect(hx - 7, pinionY - 7, 14, 14)
  }

  const flumeEndX = wheelX + wheelR * 0.14
  const flumeY = Math.max(18, wheelY - wheelR - 20)
  bctx.fillStyle = isLight ? '#78350f' : '#3b1806'
  bctx.fillRect(flumeEndX, flumeY, w - flumeEndX, 15)
  bctx.fillStyle = '#d97706'
  bctx.fillRect(flumeEndX, flumeY, w - flumeEndX, 3)
  bctx.fillRect(flumeEndX, flumeY + 12, w - flumeEndX, 3)
  for (let fx = flumeEndX + 16; fx < w - 20; fx += 44) {
    bctx.fillStyle = '#b45309'
    bctx.fillRect(fx, flumeY - 1, 5, 17)
  }
  bctx.fillStyle = 'rgba(94, 234, 212, 0.78)'
  bctx.fillRect(flumeEndX - 4, flumeY - 3, w - flumeEndX + 4, 4)

  const sluiceX = wheelX - wheelR * 0.85
  const sluiceW = wheelR * 1.65
  const sluiceY = Math.min(h - 24, wheelY + wheelR + 4)
  bctx.fillStyle = isLight ? 'rgba(120, 53, 15, 0.65)' : 'rgba(69, 26, 3, 0.78)'
  bctx.beginPath()
  bctx.roundRect(sluiceX, sluiceY, sluiceW, 13, 3)
  bctx.fill()
  bctx.strokeStyle = 'rgba(217, 119, 6, 0.62)'
  bctx.lineWidth = 1.4
  bctx.stroke()
  for (let sr = 1; sr <= 6; sr++) {
    const srx = sluiceX + (sluiceW * sr) / 7
    bctx.fillStyle = '#b45309'
    bctx.fillRect(srx - 1.5, sluiceY + 2, 3, 9)
    if (sr % 2 === 1) {
      bctx.fillStyle = '#ffd700'
      bctx.beginPath()
      bctx.arc(srx + 7, sluiceY + 7, 2.4, 0, Math.PI * 2)
      bctx.fill()
    }
  }

  bctx.fillStyle = isLight ? 'rgba(148, 163, 184, 0.65)' : '#050c10'
  bctx.beginPath()
  bctx.moveTo(gridX, 0)
  bctx.lineTo(gridX, h * 0.09)
  bctx.quadraticCurveTo(gridX + spanW * 0.22, h * 0.14, gridX + spanW * 0.42, h * 0.07)
  bctx.quadraticCurveTo(gridX + spanW * 0.62, h * 0.15, gridX + spanW * 0.8, h * 0.08)
  bctx.quadraticCurveTo(gridX + spanW * 0.92, h * 0.13, w, h * 0.07)
  bctx.lineTo(w, 0)
  bctx.closePath()
  bctx.fill()

  bctx.lineCap = 'round'
  const rootPaths = [
    {
      x0: gridX + spanW * 0.06,
      y0: 4,
      cx1: gridX + spanW * 0.18,
      cy1: h * 0.13,
      x1: gridX + spanW * 0.31,
      y1: h * 0.05,
      w: 7,
    },
    {
      x0: gridX + spanW * 0.36,
      y0: 2,
      cx1: gridX + spanW * 0.5,
      cy1: h * 0.12,
      x1: gridX + spanW * 0.66,
      y1: h * 0.04,
      w: 6.5,
    },
    {
      x0: gridX + spanW * 0.68,
      y0: 3,
      cx1: gridX + spanW * 0.8,
      cy1: h * 0.11,
      x1: w - 18,
      y1: h * 0.05,
      w: 6,
    },
  ]
  for (const rp of rootPaths) {
    bctx.strokeStyle = isLight ? '#78350f' : '#2c180c'
    bctx.lineWidth = rp.w
    bctx.beginPath()
    bctx.moveTo(rp.x0, rp.y0)
    bctx.quadraticCurveTo(rp.cx1, rp.cy1, rp.x1, rp.y1)
    bctx.stroke()

    bctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.55)' : 'rgba(245, 158, 11, 0.38)'
    bctx.lineWidth = 1.4
    bctx.beginPath()
    bctx.moveTo(rp.x0 + 6, rp.y0 + 1)
    bctx.quadraticCurveTo(rp.cx1, rp.cy1 - 1.5, rp.x1 - 6, rp.y1)
    bctx.stroke()
  }

  const stalactites = [
    { x: gridX + spanW * 0.16, len: 36, w: 13 },
    { x: gridX + spanW * 0.28, len: 52, w: 16 },
    { x: gridX + spanW * 0.47, len: 42, w: 14 },
    { x: gridX + spanW * 0.62, len: 56, w: 17 },
    { x: gridX + spanW * 0.77, len: 38, w: 13 },
    { x: gridX + spanW * 0.9, len: 48, w: 15 },
  ]
  for (const st of stalactites) {
    bctx.fillStyle = isLight ? '#64748b' : '#09151c'
    bctx.beginPath()
    bctx.moveTo(st.x - st.w * 0.5, 0)
    bctx.lineTo(st.x + st.w * 0.5, 0)
    bctx.lineTo(st.x, st.len)
    bctx.closePath()
    bctx.fill()
    bctx.fillStyle = isLight ? '#94a3b8' : '#122631'
    bctx.beginPath()
    bctx.moveTo(st.x, 0)
    bctx.lineTo(st.x + st.w * 0.5, 0)
    bctx.lineTo(st.x, st.len)
    bctx.closePath()
    bctx.fill()
  }

  return back
}

function buildAlthjofFrontCanvas(opts: {
  dpr: number
  w: number
  h: number
  isLight: boolean
  grid: Grid
}): HTMLCanvasElement {
  const { dpr, w, h, isLight, grid } = opts
  const stripW = 46
  const stripLeft = w - stripW
  const front = document.createElement('canvas')
  front.width = Math.ceil(stripW * dpr)
  front.height = Math.ceil(h * dpr)
  const fctx = front.getContext('2d')!
  fctx.scale(dpr, dpr)
  fctx.translate(-stripLeft, 0)

  const gateWallW = 22
  const gateWallX = w - gateWallW
  const rows = grid.rows
  const cellH = grid.cellHeight

  const castG = fctx.createLinearGradient(gateWallX - 18, 0, gateWallX, 0)
  castG.addColorStop(0, 'rgba(0, 0, 0, 0)')
  castG.addColorStop(1, isLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(2, 6, 8, 0.65)')
  fctx.fillStyle = castG
  fctx.fillRect(gateWallX - 18, 0, 18, h)

  for (let r = 0; r < rows; r++) {
    const rowTop = r * cellH
    const rowBot = rowTop + cellH
    const portalTop = rowTop + 7
    const portalBot = rowBot - 7
    const portalH = Math.max(24, portalBot - portalTop)

    fctx.fillStyle = isLight ? '#1e3a46' : '#02070a'
    fctx.fillRect(gateWallX + 2, portalTop, gateWallW - 2, portalH)

    const surgeG = fctx.createLinearGradient(gateWallX, portalBot - 18, gateWallX, portalBot)
    surgeG.addColorStop(0, 'rgba(20, 184, 166, 0.10)')
    surgeG.addColorStop(0.55, 'rgba(45, 212, 191, 0.52)')
    surgeG.addColorStop(1, 'rgba(204, 251, 241, 0.82)')
    fctx.fillStyle = surgeG
    fctx.fillRect(gateWallX + 2, portalBot - 18, gateWallW - 2, 18)

    fctx.fillStyle = isLight ? '#334155' : '#1e293b'
    for (let pf = 0; pf < 3; pf++) {
      const pfx = gateWallX + 5 + pf * 5.5
      fctx.beginPath()
      fctx.moveTo(pfx - 1.6, portalTop)
      fctx.lineTo(pfx + 1.6, portalTop)
      fctx.lineTo(pfx + 1.6, portalTop + 10)
      fctx.lineTo(pfx, portalTop + 14)
      fctx.lineTo(pfx - 1.6, portalTop + 10)
      fctx.closePath()
      fctx.fill()
    }

    fctx.fillStyle = isLight ? '#cbd5e1' : '#0c1c24'
    fctx.fillRect(gateWallX - 2, portalTop - 2, gateWallW + 2, 7)
    fctx.strokeStyle = '#d97706'
    fctx.lineWidth = 1.1
    fctx.strokeRect(gateWallX - 2, portalTop - 2, gateWallW + 2, 7)

    fctx.fillStyle = '#0f766e'
    fctx.fillRect(gateWallX, portalTop + 5, 3.5, portalH - 5)
    fctx.fillStyle = '#2dd4bf'
    fctx.fillRect(gateWallX + 1, portalTop + 7, 1.3, portalH - 9)
  }

  for (let r = 0; r <= rows; r++) {
    const ly = r * cellH
    const pierTop = Math.max(0, ly - 7)
    const pierBot = Math.min(h, ly + 7)
    const pierMid = (pierTop + pierBot) * 0.5

    fctx.fillStyle = isLight ? '#94a3b8' : '#09171e'
    fctx.beginPath()
    fctx.moveTo(gateWallX - 9, pierMid)
    fctx.lineTo(gateWallX - 3, pierTop)
    fctx.lineTo(w, pierTop)
    fctx.lineTo(w, pierBot)
    fctx.lineTo(gateWallX - 3, pierBot)
    fctx.closePath()
    fctx.fill()
    fctx.strokeStyle = '#14b8a6'
    fctx.lineWidth = 1.2
    fctx.stroke()

    fctx.fillStyle = '#b45309'
    fctx.fillRect(gateWallX - 4, pierMid - 3.5, 11, 7)
    fctx.strokeStyle = '#fbbf24'
    fctx.lineWidth = 0.9
    fctx.strokeRect(gateWallX - 4, pierMid - 3.5, 11, 7)

    fctx.fillStyle = '#5eead4'
    fctx.beginPath()
    fctx.arc(gateWallX + 12, pierMid, 2.2, 0, Math.PI * 2)
    fctx.fill()
  }

  return front
}
