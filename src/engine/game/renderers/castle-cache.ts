import type { Grid } from '@/engine/Grid'

import { isDwarvenForgeCity, isDwarvenWaterwayCity } from '../weather'
import { drawNonSvartalfheimKeep } from './castle-keep'
import {
  computeWaterwayBastionGeometry,
  drawWaterwayBalcony,
  drawWaterwayBasaltAndWing,
} from './castle-waterway-a'
import { drawWaterwayArtilleryQuay, drawWaterwaySluiceArch } from './castle-waterway-b'

export interface CastleCacheRequest {
  dpr: number
  wallW: number
  height: number
  viewportWidth: number
  realm: string
  city?: string
  isLight: boolean
  grid: Grid
}

export class CastleCacheRenderer {
  private cachedCanvas: HTMLCanvasElement | null = null
  private cachedDpr = 0
  private cachedRealm = ''
  private cachedCity?: string
  private cachedWidth = 0
  private cachedHeight = 0
  private cachedTheme = ''

  clear(): void {
    this.cachedCanvas = null
  }

  getCanvas(req: CastleCacheRequest): HTMLCanvasElement | null {
    const currentTheme = req.isLight ? 'light' : 'dark'
    if (
      !this.cachedCanvas ||
      this.cachedTheme !== currentTheme ||
      this.cachedDpr !== req.dpr ||
      this.cachedRealm !== req.realm ||
      this.cachedCity !== req.city ||
      this.cachedWidth !== req.wallW ||
      this.cachedHeight !== req.height
    ) {
      this.build(req)
    }
    return this.cachedCanvas
  }

  private build(req: CastleCacheRequest): void {
    const { dpr, wallW, height, viewportWidth, realm, city, isLight, grid } = req
    const offscreen = document.createElement('canvas')
    offscreen.width = Math.ceil(wallW * dpr)
    offscreen.height = Math.ceil(height * dpr)
    const ctx = offscreen.getContext('2d')
    if (!ctx) {
      return
    }

    ctx.scale(dpr, dpr)
    ctx.save()

    const waterway = isDwarvenWaterwayCity(realm, city)
    const forge = isDwarvenForgeCity(realm, city)

    drawBaseWallGradient(ctx, { wallW, height, realm, city, isLight, waterway, forge })

    if (!waterway) {
      drawStandardBrickPattern(ctx, wallW, height, isLight)
    }

    if (waterway) {
      ctx.save()
      const geo = computeWaterwayBastionGeometry(wallW, height)
      drawWaterwayBasaltAndWing(ctx, geo, isLight, city)
      drawWaterwayBalcony(ctx, geo, isLight)
      drawWaterwaySluiceArch(ctx, geo, isLight, city)
      drawWaterwayArtilleryQuay(ctx, { geo, grid, viewportWidth, isLight, city })
      ctx.restore()
    } else if (forge) {
      drawForgeCastleStatic(ctx, wallW, height, grid.startX, isLight)
    } else if (realm === 'jotunheim') {
      drawJotunheimWallOverlay(ctx, wallW, height, isLight)
    } else if (realm === 'asgard') {
      drawAsgardWallOverlay(ctx, wallW, height, isLight)
    }

    if (realm !== 'svartalfheim') {
      drawNonSvartalfheimKeep(ctx, wallW, height, realm, isLight)
    }

    ctx.restore()

    this.cachedCanvas = offscreen
    this.cachedDpr = dpr
    this.cachedRealm = realm
    this.cachedCity = city
    this.cachedWidth = wallW
    this.cachedHeight = height
    this.cachedTheme = isLight ? 'light' : 'dark'
  }
}

function drawBaseWallGradient(
  ctx: CanvasRenderingContext2D,
  opts: {
    wallW: number
    height: number
    realm: string
    city?: string
    isLight: boolean
    waterway: boolean
    forge: boolean
  },
): void {
  const { wallW, height, realm, city, isLight, waterway, forge } = opts
  const wallGrad = ctx.createLinearGradient(0, 0, wallW, 0)
  if (isLight) {
    if (realm === 'jotunheim' || realm === 'niflheim' || realm === 'helheim') {
      wallGrad.addColorStop(0, '#e0f2fe')
      wallGrad.addColorStop(0.7, '#bae6fd')
      wallGrad.addColorStop(1, '#93c5fd')
    } else if (realm === 'asgard' || realm === 'alfheim') {
      wallGrad.addColorStop(0, '#fef9c3')
      wallGrad.addColorStop(0.7, '#fde68a')
      wallGrad.addColorStop(1, '#fcd34d')
    } else if (waterway) {
      if (city === 'andvaris-falls') {
        wallGrad.addColorStop(0, '#e0f2fe')
        wallGrad.addColorStop(0.4, '#bae6fd')
        wallGrad.addColorStop(0.75, '#7dd3fc')
        wallGrad.addColorStop(1, '#38bdf8')
      } else {
        wallGrad.addColorStop(0, '#f1f5f9')
        wallGrad.addColorStop(0.45, '#e2e8f0')
        wallGrad.addColorStop(0.8, '#cbd5e1')
        wallGrad.addColorStop(1, '#94a3b8')
      }
    } else if (forge) {
      wallGrad.addColorStop(0, '#fef3c7')
      wallGrad.addColorStop(0.5, '#fde68a')
      wallGrad.addColorStop(0.85, '#fcd34d')
      wallGrad.addColorStop(1, '#fbbf24')
    } else if (realm === 'muspelheim') {
      wallGrad.addColorStop(0, '#ffedd5')
      wallGrad.addColorStop(0.7, '#fed7aa')
      wallGrad.addColorStop(1, '#fdba74')
    } else {
      wallGrad.addColorStop(0, '#f1f5f9')
      wallGrad.addColorStop(0.7, '#e2e8f0')
      wallGrad.addColorStop(1, '#cbd5e1')
    }
  } else {
    if (realm === 'jotunheim' || realm === 'niflheim' || realm === 'helheim') {
      wallGrad.addColorStop(0, '#102030')
      wallGrad.addColorStop(0.7, '#1b334a')
      wallGrad.addColorStop(1, '#2c4d68')
    } else if (realm === 'asgard' || realm === 'alfheim') {
      wallGrad.addColorStop(0, '#3a2d12')
      wallGrad.addColorStop(0.7, '#5c481e')
      wallGrad.addColorStop(1, '#8c6d2d')
    } else if (waterway) {
      wallGrad.addColorStop(0, '#0c151a')
      wallGrad.addColorStop(0.4, '#152229')
      wallGrad.addColorStop(0.75, '#1c2d36')
      wallGrad.addColorStop(1, '#243b47')
    } else if (forge) {
      wallGrad.addColorStop(0, '#1a1510')
      wallGrad.addColorStop(0.5, '#2e2618')
      wallGrad.addColorStop(0.85, '#3a301e')
      wallGrad.addColorStop(1, '#4a3c24')
    } else if (realm === 'muspelheim') {
      wallGrad.addColorStop(0, '#21100c')
      wallGrad.addColorStop(0.7, '#381c15')
      wallGrad.addColorStop(1, '#542b20')
    } else {
      wallGrad.addColorStop(0, '#263238')
      wallGrad.addColorStop(0.7, '#37474f')
      wallGrad.addColorStop(1, '#455a64')
    }
  }
  ctx.fillStyle = wallGrad
  ctx.fillRect(0, 0, wallW, height)
}

function drawStandardBrickPattern(
  ctx: CanvasRenderingContext2D,
  wallW: number,
  height: number,
  isLight: boolean,
): void {
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(0, 0, 0, 0.35)'
  ctx.lineWidth = 1.5
  const brickH = 32
  for (let y = 0; y < height; y += brickH) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(wallW, y)
    ctx.stroke()
    const rowIdx = Math.floor(y / brickH)
    const shift = (rowIdx % 2) * 35
    for (let x = shift; x < wallW; x += 70) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y + brickH)
      ctx.stroke()
    }
  }
}

function drawForgeCastleStatic(
  ctx: CanvasRenderingContext2D,
  wallW: number,
  height: number,
  wallX: number,
  isLight: boolean,
): void {
  ctx.save()
  const forgeSeep = ctx.createLinearGradient(wallW - 10, 0, 0, 0)
  forgeSeep.addColorStop(0, 'rgba(200,120,20,0.22)')
  forgeSeep.addColorStop(0.4, 'rgba(160,90,10,0.10)')
  forgeSeep.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = forgeSeep
  ctx.fillRect(0, 0, wallW, height)

  ctx.fillStyle = isLight ? '#92400e' : '#2a2218'
  ctx.fillRect(wallW - 10, 0, 10, height)
  ctx.fillStyle = '#c8a050'
  ctx.shadowColor = '#ffa000'
  ctx.shadowBlur = 4
  for (let ri = 0; ri < Math.floor(height / 28); ri++) {
    ctx.beginPath()
    ctx.arc(wallW - 5, 14 + ri * 28, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.shadowBlur = 0

  const torchX = wallW - 30
  const torchPositions = [50, height * 0.28, height * 0.54, height * 0.8]
  for (let ti = 0; ti < torchPositions.length; ti++) {
    const ty = torchPositions[ti]
    ctx.fillStyle = isLight ? '#78350f' : '#3a3028'
    ctx.fillRect(torchX - 30, ty - 4, 30, 8)
    ctx.fillRect(torchX - 5, ty - 16, 6, 16)
  }

  const gateTop = height * 0.3
  const gateH = height * 0.4
  const gateX = 150
  const gateW2 = 80
  ctx.fillStyle = isLight ? '#cbd5e1' : '#1e1812'
  ctx.beginPath()
  ctx.moveTo(gateX, gateTop + 28)
  ctx.arc(gateX + gateW2 / 2, gateTop + 28, gateW2 / 2, Math.PI, 0)
  ctx.lineTo(gateX + gateW2, gateTop + gateH)
  ctx.lineTo(gateX, gateTop + gateH)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = isLight ? '#d97706' : '#4a3c24'
  ctx.beginPath()
  ctx.moveTo(gateX + gateW2 / 2 - 10, gateTop)
  ctx.lineTo(gateX + gateW2 / 2 + 10, gateTop)
  ctx.lineTo(gateX + gateW2 / 2 + 6, gateTop + 22)
  ctx.lineTo(gateX + gateW2 / 2 - 6, gateTop + 22)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = isLight ? '#78350f' : '#2e2820'
  ctx.lineWidth = 5
  ctx.lineCap = 'square'
  for (let bar = 0; bar < 4; bar++) {
    const bx = gateX + 10 + bar * 20
    ctx.beginPath()
    ctx.moveTo(bx, gateTop + 28)
    ctx.lineTo(bx, gateTop + gateH)
    ctx.stroke()
  }
  ctx.lineWidth = 3
  for (let rail = 0; rail < 3; rail++) {
    const ry2 = gateTop + 50 + rail * (gateH * 0.28)
    ctx.beginPath()
    ctx.moveTo(gateX + 4, ry2)
    ctx.lineTo(gateX + gateW2 - 4, ry2)
    ctx.stroke()
  }

  ctx.fillStyle = isLight ? '#e2e8f0' : '#1e241c'
  ctx.beginPath()
  ctx.moveTo(wallX - 60, 0)
  ctx.lineTo(wallX, 0)
  ctx.lineTo(wallX, height)
  ctx.lineTo(wallX - 60, height)
  ctx.fill()
  const railGrad = ctx.createLinearGradient(wallX - 60, 0, wallX, 0)
  if (isLight) {
    railGrad.addColorStop(0, '#e2e8f0')
    railGrad.addColorStop(0.5, '#cbd5e1')
    railGrad.addColorStop(1, '#94a3b8')
  } else {
    railGrad.addColorStop(0, '#3a4a35')
    railGrad.addColorStop(0.5, '#6a7860')
    railGrad.addColorStop(1, '#2a3525')
  }
  ctx.fillStyle = railGrad
  ctx.fillRect(wallX - 60, 0, 60, height)
  for (let y = 0; y < height; y += 45) {
    ctx.fillStyle = isLight ? '#94a3b8' : '#1e241c'
    ctx.fillRect(wallX - 40, y, 40, 20)
    ctx.fillStyle = isLight ? '#cbd5e1' : '#4a5545'
    ctx.fillRect(wallX - 43, y, 43, 6)
  }
  ctx.restore()
}

function drawJotunheimWallOverlay(
  ctx: CanvasRenderingContext2D,
  wallW: number,
  height: number,
  isLight: boolean,
): void {
  ctx.save()
  const frostGrad = ctx.createLinearGradient(0, 0, wallW, 0)
  frostGrad.addColorStop(0, 'rgba(0, 229, 255, 0.15)')
  frostGrad.addColorStop(1, 'rgba(129, 212, 250, 0.40)')
  ctx.fillStyle = frostGrad
  ctx.fillRect(0, 0, wallW, height)

  ctx.fillStyle = isLight ? 'rgba(186, 230, 253, 0.85)' : 'rgba(224, 247, 250, 0.90)'
  ctx.shadowColor = isLight ? 'rgba(2, 132, 199, 0.4)' : '#00e5ff'
  ctx.shadowBlur = 10
  const icicleCount = Math.max(3, Math.floor((wallW - 30) / 20))
  for (let i = 0; i < icicleCount; i++) {
    const ix = 15 + i * 20
    const iLen = 22 + (i % 5) * 14
    ctx.beginPath()
    ctx.moveTo(ix - 7, 0)
    ctx.lineTo(ix + 7, 0)
    ctx.lineTo(ix, iLen)
    ctx.closePath()
    ctx.fill()
    if (isLight) {
      ctx.strokeStyle = '#0284c7'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  const jRunes = ['ᛃ', 'ᛟ', 'ᛏ', 'ᚢ', 'ᚾ', 'ᚺ', 'ᛖ']
  ctx.font = 'bold 20px serif'
  ctx.fillStyle = isLight ? '#0284c7' : '#e0f7fa'
  ctx.shadowColor = isLight ? 'rgba(2, 132, 199, 0.35)' : '#00e5ff'
  ctx.shadowBlur = 14
  for (let i = 0; i < jRunes.length; i++) {
    ctx.fillText(jRunes[i], wallW - 28, 60 + i * 65)
  }
  ctx.restore()
}

function drawAsgardWallOverlay(
  ctx: CanvasRenderingContext2D,
  wallW: number,
  height: number,
  isLight: boolean,
): void {
  ctx.fillStyle = 'rgba(255, 215, 0, 0.18)'
  ctx.fillRect(0, 0, wallW, height)
  const aRunes = ['ᚨ', 'ᛊ', 'ᚷ', 'ᚨ', 'ᚱ', 'ᛞ']
  ctx.font = 'bold 20px serif'
  ctx.fillStyle = isLight ? '#b45309' : '#fff9c4'
  ctx.shadowColor = isLight ? 'rgba(217, 119, 6, 0.4)' : '#ffd54f'
  ctx.shadowBlur = 14
  for (let i = 0; i < aRunes.length; i++) {
    ctx.fillText(aRunes[i], wallW - 28, 70 + i * 70)
  }
}
