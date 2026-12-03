import type { Grid } from '@/engine/Grid'

import { getAlthjofMillLayout } from '../weather'
import type { WaterwayBastionGeometry } from './castle-waterway-a'

export interface WaterwaySluiceQuayOpts {
  geo: WaterwayBastionGeometry
  grid: Grid
  viewportWidth: number
  isLight: boolean
  city?: string
}

export function drawWaterwaySluiceArch(
  ctx: CanvasRenderingContext2D,
  geo: WaterwayBastionGeometry,
  isLight: boolean,
  city?: string,
): void {
  const { h, bastionLeft, bastionCenterX, embTopY, gateTop, gateH, gateW, gateX } = geo

  ctx.fillStyle = isLight ? '#cbd5e1' : '#0a161c'
  ctx.beginPath()
  ctx.moveTo(gateX - 6, gateTop + 24)
  ctx.arc(bastionCenterX, gateTop + 24, gateW / 2 + 6, Math.PI, 0)
  ctx.lineTo(gateX + gateW + 6, gateTop + gateH)
  ctx.lineTo(gateX - 6, gateTop + gateH)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#0f766e'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#b45309'
  for (let jy = gateTop + 36; jy < gateTop + gateH - 16; jy += 32) {
    ctx.fillRect(gateX - 8, jy, 6, 4)
    ctx.fillRect(gateX + gateW + 2, jy, 6, 4)
  }

  ctx.fillStyle = isLight ? '#475569' : '#020507'
  ctx.beginPath()
  ctx.moveTo(gateX, gateTop + 24)
  ctx.arc(bastionCenterX, gateTop + 24, gateW / 2, Math.PI, 0)
  ctx.lineTo(gateX + gateW, gateTop + gateH)
  ctx.lineTo(gateX, gateTop + gateH)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = isLight ? '#cbd5e1' : '#162830'
  ctx.beginPath()
  ctx.moveTo(bastionCenterX - 10, gateTop - 4)
  ctx.lineTo(bastionCenterX + 10, gateTop - 4)
  ctx.lineTo(bastionCenterX + 7, gateTop + 20)
  ctx.lineTo(bastionCenterX - 7, gateTop + 20)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 1.4
  ctx.stroke()
  ctx.fillStyle = '#2dd4bf'
  ctx.shadowColor = '#14b8a6'
  ctx.shadowBlur = 8
  ctx.font = 'bold 12px serif'
  ctx.textAlign = 'center'
  ctx.fillText('ᚨ', bastionCenterX, gateTop + 14)
  ctx.shadowBlur = 0

  ctx.strokeStyle = isLight ? '#334155' : '#1e293b'
  ctx.lineWidth = 3.5
  ctx.lineCap = 'square'
  const numBars = Math.max(3, Math.floor(gateW / 18))
  for (let bar = 0; bar < numBars; bar++) {
    const bx = gateX + 8 + bar * ((gateW - 16) / Math.max(1, numBars - 1))
    ctx.beginPath()
    ctx.moveTo(bx, gateTop + 24)
    ctx.lineTo(bx, gateTop + gateH - 8)
    ctx.stroke()
  }

  for (let rail = 0; rail < 3; rail++) {
    const ry = gateTop + 45 + rail * (gateH * 0.26)
    ctx.fillStyle = isLight ? '#0f766e' : '#0f272e'
    ctx.fillRect(gateX + 2, ry - 4, gateW - 4, 8)
    ctx.strokeStyle = '#0f766e'
    ctx.lineWidth = 1.2
    ctx.strokeRect(gateX + 2, ry - 4, gateW - 4, 8)

    ctx.fillStyle = '#14b8a6'
    ctx.shadowColor = '#2dd4bf'
    ctx.shadowBlur = 3
    for (let rv = 0; rv < numBars; rv++) {
      const rvx = gateX + 8 + rv * ((gateW - 16) / Math.max(1, numBars - 1))
      ctx.beginPath()
      ctx.arc(rvx, ry, 1.8, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.shadowBlur = 0
  }

  const spillTop = gateTop + gateH - 32
  const spillGrad = ctx.createLinearGradient(
    bastionCenterX,
    spillTop,
    bastionCenterX,
    gateTop + gateH,
  )
  spillGrad.addColorStop(0, 'rgba(13, 148, 136, 0.35)')
  spillGrad.addColorStop(0.5, 'rgba(20, 184, 166, 0.65)')
  spillGrad.addColorStop(1, 'rgba(153, 246, 228, 0.85)')
  ctx.fillStyle = spillGrad
  ctx.fillRect(gateX + 2, spillTop, gateW - 4, 32)

  ctx.fillStyle = isLight ? '#94a3b8' : '#081216'
  ctx.fillRect(gateX - 4, gateTop + gateH - 6, gateW + 8, 10)
  ctx.fillStyle = '#0f766e'
  ctx.fillRect(gateX - 4, gateTop + gateH - 6, gateW + 8, 2)

  if (city === 'althjofs-wheel') {
    const riffleY = gateTop + gateH - 9
    ctx.fillStyle = '#78350f'
    ctx.fillRect(gateX + 4, riffleY, gateW - 8, 7)
    ctx.strokeStyle = '#d97706'
    ctx.lineWidth = 1
    ctx.strokeRect(gateX + 4, riffleY, gateW - 8, 7)

    for (let rf = 1; rf <= 4; rf++) {
      const rx = gateX + 4 + (rf * (gateW - 8)) / 5
      ctx.fillStyle = '#b45309'
      ctx.fillRect(rx - 1, riffleY + 1, 2, 5)
    }
    const goldOffsets = [0.22, 0.48, 0.68, 0.82]
    for (const gf of goldOffsets) {
      const gx = gateX + 6 + (gateW - 12) * gf
      ctx.fillStyle = '#fbbf24'
      ctx.beginPath()
      ctx.arc(gx, riffleY + 3.8, 2.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fef9c3'
      ctx.fillRect(gx - 0.8, riffleY + 2.6, 1.4, 1.4)
    }
  }

  const lanterns = [
    { x: bastionLeft - 4, y: Math.max(42, embTopY + 10) },
    { x: bastionLeft - 4, y: Math.min(h - 55, gateTop + 45) },
  ]
  for (let li = 0; li < lanterns.length; li++) {
    const lt = lanterns[li]
    ctx.fillStyle = isLight ? '#64748b' : '#1e293b'
    ctx.fillRect(lt.x - 14, lt.y - 3, 14, 6)
    ctx.fillRect(lt.x - 3, lt.y - 14, 4, 14)

    ctx.fillStyle = isLight ? '#cbd5e1' : '#081216'
    ctx.beginPath()
    ctx.roundRect(lt.x - 10, lt.y - 24, 18, 18, 3)
    ctx.fill()
    ctx.strokeStyle = '#14b8a6'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }
}

export function drawWaterwayArtilleryQuay(
  ctx: CanvasRenderingContext2D,
  opts: WaterwaySluiceQuayOpts,
): void {
  const { geo, grid, viewportWidth, isLight, city } = opts
  const { h } = geo
  const rows = grid.rows
  const wallX = grid.startX
  const qX = wallX - 60

  const quayGrad = ctx.createLinearGradient(qX, 0, wallX, 0)
  if (isLight) {
    quayGrad.addColorStop(0, 'rgba(226, 232, 240, 0.82)')
    quayGrad.addColorStop(0.5, 'rgba(203, 213, 225, 0.88)')
    quayGrad.addColorStop(1, 'rgba(148, 163, 184, 0.92)')
  } else {
    quayGrad.addColorStop(0, 'rgba(9, 21, 26, 0.78)')
    quayGrad.addColorStop(0.5, 'rgba(16, 34, 41, 0.85)')
    quayGrad.addColorStop(1, 'rgba(7, 16, 20, 0.92)')
  }
  ctx.fillStyle = quayGrad
  ctx.fillRect(qX, 0, 60, h)

  ctx.fillStyle = isLight ? '#64748b' : '#050c0f'
  ctx.fillRect(qX - 2, 0, 4, h)
  ctx.fillStyle = '#0f766e'
  ctx.fillRect(qX + 1, 0, 1.5, h)

  const qCourseH = 28
  for (let qy = 0, qi = 0; qy < h; qy += qCourseH, qi++) {
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(2, 6, 8, 0.72)'
    ctx.fillRect(qX + 2, qy, 46, 2)
    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(45, 212, 191, 0.08)'
    ctx.fillRect(qX + 2, qy + 2, 46, 1)

    const vJointX = qX + 18 + (qi % 2) * 16
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(2, 6, 8, 0.65)'
    ctx.fillRect(vJointX, qy, 2, qCourseH)
  }

  const casemateRunes = ['ᚲ', 'ᚨ', 'ᚾ', 'ᚨ', 'ᛚ']
  for (let r = 0; r < rows; r++) {
    const by = (r + 0.5) * grid.cellHeight
    const bayH = Math.min(64, grid.cellHeight * 0.68)
    const bayTop = by - bayH / 2
    const bayLeft = wallX - 48
    const bayW = 36

    ctx.fillStyle = isLight ? '#cbd5e1' : '#040a0e'
    ctx.beginPath()
    ctx.moveTo(bayLeft + 6, bayTop)
    ctx.lineTo(bayLeft + bayW, bayTop)
    ctx.lineTo(bayLeft + bayW, bayTop + bayH)
    ctx.lineTo(bayLeft + 6, bayTop + bayH)
    ctx.lineTo(bayLeft, bayTop + bayH - 6)
    ctx.lineTo(bayLeft, bayTop + 6)
    ctx.closePath()
    ctx.fill()

    const bayGlow = ctx.createRadialGradient(wallX - 28, by, 3, wallX - 28, by, 26)
    bayGlow.addColorStop(0, 'rgba(20, 184, 166, 0.28)')
    bayGlow.addColorStop(0.6, 'rgba(13, 148, 136, 0.10)')
    bayGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = bayGlow
    ctx.fill()

    ctx.strokeStyle = isLight ? '#0d9488' : '#0f766e'
    ctx.lineWidth = 1.6
    ctx.stroke()

    ctx.fillStyle = '#78350f'
    ctx.fillRect(bayLeft + 8, bayTop - 2, bayW - 10, 4)
    ctx.fillRect(bayLeft + 8, bayTop + bayH - 2, bayW - 10, 4)
    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(bayLeft + 11, bayTop - 1, 3, 2)
    ctx.fillRect(bayLeft + bayW - 7, bayTop - 1, 3, 2)
    ctx.fillRect(bayLeft + 11, bayTop + bayH - 1, 3, 2)
    ctx.fillRect(bayLeft + bayW - 7, bayTop + bayH - 1, 3, 2)
  }

  for (let r = 0; r <= rows; r++) {
    const ly = r * grid.cellHeight
    const pierGrad = ctx.createLinearGradient(qX, ly - 8, wallX, ly + 8)
    if (isLight) {
      pierGrad.addColorStop(0, '#94a3b8')
      pierGrad.addColorStop(0.5, '#cbd5e1')
      pierGrad.addColorStop(1, '#64748b')
    } else {
      pierGrad.addColorStop(0, '#071116')
      pierGrad.addColorStop(0.5, '#132830')
      pierGrad.addColorStop(1, '#050c10')
    }
    ctx.fillStyle = pierGrad
    ctx.beginPath()
    ctx.moveTo(qX - 3, ly - 7)
    ctx.lineTo(wallX, ly - 5)
    ctx.lineTo(wallX, ly + 5)
    ctx.lineTo(qX - 3, ly + 7)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#0f766e'
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.fillStyle = '#b45309'
    ctx.fillRect(wallX - 16, ly - 4, 16, 8)
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 1
    ctx.strokeRect(wallX - 16, ly - 4, 16, 8)

    ctx.fillStyle = '#2dd4bf'
    ctx.shadowColor = '#14b8a6'
    ctx.shadowBlur = 4
    ctx.beginPath()
    ctx.arc(wallX - 24, ly, 2.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0

    if (r < rows) {
      ctx.fillStyle = 'rgba(45, 212, 191, 0.65)'
      ctx.font = 'bold 9px serif'
      ctx.textAlign = 'center'
      ctx.fillText(casemateRunes[r % casemateRunes.length], wallX - 38, ly + 13)
    }
  }

  const pipeX = wallX - 53
  ctx.fillStyle = '#042f2e'
  ctx.fillRect(pipeX - 6, 0, 3, h)
  ctx.fillStyle = 'rgba(45, 212, 191, 0.7)'
  ctx.fillRect(pipeX - 5.5, 0, 1.8, h)

  ctx.fillStyle = '#451a03'
  ctx.fillRect(pipeX - 2, 0, 6, h)
  const pipeG = ctx.createLinearGradient(pipeX - 2, 0, pipeX + 4, 0)
  pipeG.addColorStop(0, '#92400e')
  pipeG.addColorStop(0.45, '#f59e0b')
  pipeG.addColorStop(0.8, '#b45309')
  pipeG.addColorStop(1, '#451a03')
  ctx.fillStyle = pipeG
  ctx.fillRect(pipeX - 1.5, 0, 5, h)

  for (let r = 0; r < rows; r++) {
    const by = (r + 0.5) * grid.cellHeight
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(pipeX - 8, by - 26, 14, 4)
    ctx.fillRect(pipeX - 8, by + 22, 14, 4)
    ctx.strokeStyle = '#14b8a6'
    ctx.lineWidth = 0.8
    ctx.strokeRect(pipeX - 8, by - 26, 14, 4)
    ctx.strokeRect(pipeX - 8, by + 22, 14, 4)

    ctx.fillStyle = pipeG
    ctx.fillRect(pipeX + 3, by - 8, 12, 4)
    ctx.fillRect(pipeX + 3, by + 4, 12, 4)
    ctx.fillStyle = '#b45309'
    ctx.fillRect(pipeX - 3, by - 10, 7, 20)
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 1
    ctx.strokeRect(pipeX - 3, by - 10, 7, 20)
  }

  ctx.fillStyle = isLight ? '#0d9488' : '#061014'
  ctx.fillRect(wallX - 12, 0, 12, h)
  const beamG = ctx.createLinearGradient(wallX - 12, 0, wallX, 0)
  if (isLight) {
    beamG.addColorStop(0, '#0f766e')
    beamG.addColorStop(0.35, '#2dd4bf')
    beamG.addColorStop(0.7, '#0d9488')
    beamG.addColorStop(1, '#115e59')
  } else {
    beamG.addColorStop(0, '#071318')
    beamG.addColorStop(0.35, '#14b8a6')
    beamG.addColorStop(0.7, '#0f766e')
    beamG.addColorStop(1, '#040b0e')
  }
  ctx.fillStyle = beamG
  ctx.fillRect(wallX - 11, 0, 11, h)

  for (let r = 0; r < rows; r++) {
    const by = (r + 0.5) * grid.cellHeight
    const merlonPositions = [by - 28, by + 16]
    for (const my of merlonPositions) {
      ctx.fillStyle = isLight ? '#cbd5e1' : '#0c1c24'
      ctx.fillRect(wallX - 13, my, 13, 12)
      ctx.strokeStyle = '#d97706'
      ctx.lineWidth = 1.2
      ctx.strokeRect(wallX - 13, my, 13, 12)
    }
  }

  ctx.fillStyle = '#2dd4bf'
  ctx.shadowColor = '#2dd4bf'
  ctx.shadowBlur = 5
  for (let ri = 0; ri < Math.floor(h / 24); ri++) {
    ctx.beginPath()
    ctx.arc(wallX - 5.5, 12 + ri * 24, 2.4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.shadowBlur = 0

  if (city === 'althjofs-wheel') {
    const { pinionY } = getAlthjofMillLayout(viewportWidth, h, wallX)
    ctx.fillStyle = isLight ? '#475569' : '#09141a'
    ctx.beginPath()
    ctx.roundRect(wallX - 24, pinionY - 12, 24, 24, 4)
    ctx.fill()
    ctx.strokeStyle = '#d97706'
    ctx.lineWidth = 1.6
    ctx.stroke()

    ctx.fillStyle = '#92400e'
    ctx.fillRect(pipeX, pinionY - 2.5, Math.max(0, wallX - 24 - pipeX), 5)
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(pipeX, pinionY - 1.5, Math.max(0, wallX - 24 - pipeX), 2)
  }
}
