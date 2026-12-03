import { getEffectiveDpr } from '@/config'
import type { Grid } from '@/engine/Grid'
import type { Attacker } from '@/entities/Attacker'
import type { GameState } from '@/types'

import { getDwarvenWallRunes, isDwarvenForgeCity, isDwarvenWaterwayCity } from '../weather'
import type { CastleCacheRenderer } from './castle-cache'
import { drawWaterwayCastleMechanisms, drawWaterwayRamLaunchers } from './castle-live-waterway'
import type { GameSpriteCacheStore } from './sprite-caches'

const TAU = Math.PI * 2

export interface CastleDrawContext {
  width: number
  height: number
  realm: string
  city?: string
  isLight: boolean
  grid: Grid
  attackers: readonly Attacker[]
  valkyrieAvailable: readonly boolean[]
  gameState: GameState
  odinCommandTimer: number
  waveBannerTimer: number
  mouseX: number
  mouseY: number
  castleCache: CastleCacheRenderer
  sprites: GameSpriteCacheStore
}

export function drawCastle(ctx: CanvasRenderingContext2D, dc: CastleDrawContext): void {
  ctx.save()

  const wallW = dc.grid.startX
  const dpr = getEffectiveDpr()
  const cached = dc.castleCache.getCanvas({
    dpr,
    wallW,
    height: dc.height,
    viewportWidth: dc.width,
    realm: dc.realm,
    city: dc.city,
    isLight: dc.isLight,
    grid: dc.grid,
  })
  if (cached) {
    ctx.drawImage(cached, 0, 0, wallW, dc.height)
  }

  const time = performance.now() / 1000
  if (isDwarvenWaterwayCity(dc.realm, dc.city)) {
    drawWaterwayCastleMechanisms(ctx, dc, wallW, time)
    drawWaterwayRamLaunchers(ctx, dc, dpr, time)
  } else if (isDwarvenForgeCity(dc.realm, dc.city)) {
    drawForgeCastleLive(ctx, dc, wallW, time)
  } else if (dc.realm !== 'svartalfheim') {
    drawOdinSpearLive(ctx, dc, wallW)
  }

  ctx.restore()
}

function drawForgeCastleLive(
  ctx: CanvasRenderingContext2D,
  dc: CastleDrawContext,
  wallW: number,
  time: number,
): void {
  const { height, isLight, grid, valkyrieAvailable, sprites, city } = dc
  ctx.save()

  const torchX = wallW - 30
  const torchPositions = [50, height * 0.28, height * 0.54, height * 0.8]
  const torchHalo = sprites.getRadialHaloSprite(
    'forge-torch',
    'rgba(255, 160, 30, 0.45)',
    'rgba(200, 100, 10, 0.18)',
    0.5,
  )
  for (let ti = 0; ti < torchPositions.length; ti++) {
    const ty = torchPositions[ti]
    const flicker = Math.sin(time * 7.0 + ti * 2.3) * 0.3 + 0.7
    const flicker2 = Math.sin(time * 11.0 + ti * 1.7) * 0.15 + 0.85
    const hr = 55 * flicker

    ctx.globalAlpha = flicker * flicker2
    ctx.drawImage(torchHalo, torchX - hr, ty - 20 - hr, hr * 2, hr * 2)
    ctx.globalAlpha = 1

    ctx.save()
    ctx.translate(torchX, ty - 20)
    const flameGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 10 * flicker)
    flameGrad.addColorStop(0, `rgba(255,240,160,${0.95 * flicker2})`)
    flameGrad.addColorStop(0.4, `rgba(255,140,20,${0.8 * flicker})`)
    flameGrad.addColorStop(1, 'rgba(180,40,0,0)')
    ctx.fillStyle = flameGrad
    ctx.beginPath()
    ctx.moveTo(0, -10 * flicker)
    ctx.bezierCurveTo(5 * flicker2, -4, 6, 4, 0, 7)
    ctx.bezierCurveTo(-6, 4, -5 * flicker2, -4, 0, -10 * flicker)
    ctx.fill()
    ctx.restore()
  }

  const nRunes = getDwarvenWallRunes(city)
  ctx.font = 'bold 18px serif'
  const runeGlow = 0.55 + Math.sin(time * 1.4) * 0.2
  ctx.fillStyle = isLight
    ? `rgba(180, 83, 9, ${Math.min(0.95, runeGlow + 0.22)})`
    : `rgba(220,160,40,${runeGlow})`
  for (let ri = 0; ri < nRunes.length; ri++) {
    ctx.fillText(nRunes[ri], wallW - 85, 55 + ri * 58)
  }

  const gateTop = height * 0.3
  const gateH = height * 0.4
  const gateX = 150
  const gateW2 = 80
  const gateGlowSprite = sprites.getRadialHaloSprite(
    'forge-gate',
    'rgba(255, 180, 40, 0.38)',
    'rgba(255, 140, 20, 0.14)',
    0.5,
  )
  const gr = gateW2 * 0.7
  ctx.globalAlpha = 0.8 + Math.sin(time * 1.8) * 0.2
  ctx.drawImage(gateGlowSprite, gateX + gateW2 / 2 - gr, gateTop + gateH * 0.6 - gr, gr * 2, gr * 2)
  ctx.globalAlpha = 1

  ctx.save()
  for (let sp = 0; sp < 5; sp++) {
    const st = (time * 0.22 + sp * 0.24) % 1
    const sx = 60 + sp * 58
    const sy = -st * 50
    const salpha = (1 - st) * 0.18
    ctx.beginPath()
    ctx.arc(sx + Math.sin(st * 5 + sp) * 8, sy, 6 + st * 14, 0, TAU)
    ctx.fillStyle = `rgba(80,65,45,${salpha})`
    ctx.fill()
  }
  ctx.restore()

  const wallX = grid.startX
  for (let r = 0; r < 5; r++) {
    const by = (r + 0.5) * grid.cellHeight
    const isReady = valkyrieAvailable[r]

    ctx.fillStyle = isLight ? (isReady ? '#78350f' : '#94a3b8') : isReady ? '#2c3528' : '#1a1f18'
    ctx.beginPath()
    ctx.ellipse(wallX - 25, by + 15, 20, 10, 0, 0, TAU)
    ctx.fill()

    ctx.save()
    ctx.translate(wallX - 25, by)
    ctx.rotate(isReady ? Math.sin(time * 0.8 + r) * 0.15 : 0)

    ctx.fillStyle = isLight ? '#451a03' : '#151a14'
    ctx.fillRect(-10, -35, 20, 60)

    ctx.fillStyle = isLight ? (isReady ? '#d97706' : '#64748b') : isReady ? '#6a7860' : '#475569'
    ctx.fillRect(-12, -20, 24, 6)
    ctx.fillRect(-12, 5, 24, 6)

    ctx.strokeStyle = isLight ? (isReady ? '#92400e' : '#475569') : isReady ? '#5a6850' : '#334155'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    if (isReady) {
      ctx.moveTo(-35, -10)
      ctx.quadraticCurveTo(0, -25, 35, -10)
    } else {
      ctx.moveTo(-25, -25)
      ctx.quadraticCurveTo(0, -35, 25, -25)
    }
    ctx.stroke()

    if (isReady) {
      ctx.fillStyle = isLight
        ? `rgba(2, 132, 199, ${0.75 + Math.sin(time * 2 + r) * 0.25})`
        : `rgba(180,220,255,${0.6 + Math.sin(time * 2 + r) * 0.3})`
      ctx.font = 'bold 12px serif'
      ctx.textAlign = 'center'
      ctx.fillText('ᛏ', 0, -5)

      ctx.fillStyle = isLight ? '#0284c7' : '#a0d0ff'
      ctx.beginPath()
      ctx.moveTo(-2, -15)
      ctx.lineTo(2, -15)
      ctx.lineTo(0, -50)
      ctx.fill()
    } else {
      ctx.fillStyle = 'rgba(100, 116, 139, 0.4)'
      ctx.beginPath()
      ctx.arc(0, -30, 4, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  }
  ctx.restore()
}

function drawOdinSpearLive(
  ctx: CanvasRenderingContext2D,
  dc: CastleDrawContext,
  wallW: number,
): void {
  const balW = Math.min(145, Math.max(90, wallW - 24))
  const balX = (wallW - 8 - balW) / 2
  const odinShift = balX + balW / 2 - 245
  const spearHalo = dc.sprites.getRadialHaloSprite(
    'odin-spear',
    'rgba(0, 229, 255, 0.48)',
    'rgba(56, 189, 248, 0.16)',
    0.5,
  )

  ctx.save()
  ctx.translate(odinShift, 0)
  ctx.strokeStyle = '#5d4037'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.beginPath()
  if (dc.odinCommandTimer > 0) {
    ctx.moveTo(255, 330)
    ctx.lineTo(295, 190)
    ctx.stroke()
    ctx.drawImage(spearHalo, 300 - 30, 185 - 30, 60, 60)
    ctx.fillStyle = dc.isLight ? '#0284c7' : '#e0f7fa'
    ctx.beginPath()
    ctx.moveTo(290, 200)
    ctx.lineTo(310, 150)
    ctx.lineTo(300, 210)
    ctx.fill()
    ctx.strokeStyle = '#ffca28'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(250, 290)
    ctx.lineTo(275, 260)
    ctx.stroke()
  } else {
    ctx.moveTo(262, 250)
    ctx.lineTo(262, 410)
    ctx.stroke()
    ctx.drawImage(spearHalo, 262 - 22, 225 - 22, 44, 44)
    ctx.fillStyle = dc.isLight ? '#0284c7' : '#e0f7fa'
    ctx.beginPath()
    ctx.moveTo(256, 250)
    ctx.lineTo(262, 200)
    ctx.lineTo(268, 250)
    ctx.fill()
    ctx.strokeStyle = '#ffca28'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(250, 290)
    ctx.lineTo(262, 320)
    ctx.stroke()
  }
  ctx.restore()
}
