import { t } from '@/i18n'

import { getAlthjofMillLayout } from '../weather'
import type { CastleDrawContext } from './castle-live'
import { computeWaterwayBastionGeometry } from './castle-waterway-a'
import { drawWaterwayTowerDwarf } from './waterway-dwarf'

const TAU = Math.PI * 2

export function drawWaterwayCastleMechanisms(
  ctx: CanvasRenderingContext2D,
  dc: CastleDrawContext,
  wallW: number,
  time: number,
): void {
  ctx.save()
  const geo = computeWaterwayBastionGeometry(wallW, dc.height)
  const {
    h,
    bastionLeft,
    bastionW,
    bastionCenterX,
    wingCenterX,
    balconyFloorY,
    embTopY,
    gateTop,
    gateH,
    gateW,
    gateX,
  } = geo
  const spillTop = gateTop + gateH - 32

  const boilerBotY = balconyFloorY + 18
  const boilerFlicker = 0.75 + Math.sin(time * 7.2) * 0.25
  const emberHalo = ctx.createRadialGradient(
    wingCenterX,
    boilerBotY - 12,
    2,
    wingCenterX,
    boilerBotY - 14,
    24 * boilerFlicker,
  )
  emberHalo.addColorStop(0, `rgba(254, 240, 138, ${0.55 * boilerFlicker})`)
  emberHalo.addColorStop(0.5, `rgba(249, 115, 22, ${0.28 * boilerFlicker})`)
  emberHalo.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = emberHalo
  ctx.beginPath()
  ctx.arc(wingCenterX, boilerBotY - 12, 24 * boilerFlicker, 0, TAU)
  ctx.fill()

  const winchTopY = gateTop + 8
  const gears =
    dc.city === 'althjofs-wheel'
      ? [
          {
            x: wingCenterX + 5,
            y: winchTopY + 26,
            r: 12,
            teeth: 8,
            speed: 1.35,
            color: '#d97706',
            rim: '#fbbf24',
          },
          {
            x: wingCenterX - 7,
            y: winchTopY + 45,
            r: 9.5,
            teeth: 7,
            speed: -1.71,
            color: '#b45309',
            rim: '#f59e0b',
          },
          {
            x: wingCenterX + 5,
            y: winchTopY + 62,
            r: 8,
            teeth: 6,
            speed: 2.0,
            color: '#d97706',
            rim: '#fde68a',
          },
        ]
      : [
          {
            x: wingCenterX + 4,
            y: winchTopY + 28,
            r: 11,
            teeth: 8,
            speed: 1.1,
            color: '#d97706',
            rim: '#f59e0b',
          },
          {
            x: wingCenterX - 6,
            y: winchTopY + 46,
            r: 8.5,
            teeth: 6,
            speed: -1.45,
            color: '#b45309',
            rim: '#f59e0b',
          },
        ]
  for (const g of gears) {
    ctx.save()
    ctx.translate(g.x, g.y)
    ctx.rotate((time * g.speed) % TAU)
    ctx.fillStyle = g.color
    for (let ti = 0; ti < g.teeth; ti++) {
      const ta = (ti * TAU) / g.teeth
      ctx.save()
      ctx.rotate(ta)
      ctx.fillRect(g.r - 1.5, -2.2, 4, 4.4)
      ctx.restore()
    }
    ctx.strokeStyle = g.rim
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-(g.r - 2), 0)
    ctx.lineTo(g.r - 2, 0)
    ctx.moveTo(0, -(g.r - 2))
    ctx.lineTo(0, g.r - 2)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(0, 0, g.r - 1, 0, TAU)
    ctx.lineWidth = 2.6
    ctx.strokeStyle = g.rim
    ctx.stroke()

    ctx.fillStyle = '#081319'
    ctx.beginPath()
    ctx.arc(0, 0, 3.6, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#2dd4bf'
    ctx.beginPath()
    ctx.arc(0, 0, 2, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  const pulleyY = gateTop + 14
  ctx.save()
  ctx.translate(wingCenterX + 8, pulleyY)
  ctx.rotate((time * 1.6) % TAU)
  ctx.strokeStyle = '#fde68a'
  ctx.lineWidth = 1.3
  ctx.beginPath()
  ctx.moveTo(-4.5, 0)
  ctx.lineTo(4.5, 0)
  ctx.moveTo(0, -4.5)
  ctx.lineTo(0, 4.5)
  ctx.stroke()
  ctx.restore()

  const embW = Math.min(76, bastionW)
  drawWaterwayTowerDwarf(ctx, {
    bastionCenterX,
    balconyFloorY,
    embW,
    time,
    attackers: dc.attackers,
    gridStartX: dc.grid.startX,
    gridCellWidth: dc.grid.cellWidth,
    gameState: dc.gameState,
    odinCommandTimer: dc.odinCommandTimer,
    waveBannerTimer: dc.waveBannerTimer,
  })

  ctx.strokeStyle = 'rgba(240, 253, 250, 0.85)'
  ctx.lineWidth = 1.4
  for (let wLine = 0; wLine < 3; wLine++) {
    const wY = spillTop + 8 + wLine * 8
    const wPhase = time * 4.5 + wLine * 1.8
    ctx.beginPath()
    ctx.moveTo(gateX + 4, wY)
    for (let wx = gateX + 4; wx <= gateX + gateW - 4; wx += 6) {
      ctx.lineTo(wx, wY + Math.sin(wx * 0.2 + wPhase) * 2.2)
    }
    ctx.stroke()
  }

  if (dc.city === 'althjofs-wheel') {
    const riffleY = gateTop + gateH - 5.5
    const glintOffsets = [0.22, 0.48, 0.68, 0.82]
    for (let gi = 0; gi < glintOffsets.length; gi++) {
      const glAlpha = Math.max(0, Math.sin(time * 3.4 + gi * 1.9))
      if (glAlpha > 0.2) {
        const gx = gateX + 6 + (gateW - 12) * glintOffsets[gi]
        ctx.fillStyle = `rgba(254, 249, 195, ${(glAlpha * 0.9).toFixed(2)})`
        ctx.fillRect(gx - 2.2, riffleY - 0.6, 4.4, 1.2)
        ctx.fillRect(gx - 0.6, riffleY - 2.2, 1.2, 4.4)
      }
    }

    const { wheelR, pinionR, pinionY } = getAlthjofMillLayout(dc.width, h, wallW)
    const rx = wallW - 12
    const bevelRot = (-time * 0.52 * (wheelR / Math.max(18, pinionR))) % TAU
    ctx.save()
    ctx.translate(rx, pinionY)
    ctx.rotate(bevelRot)
    ctx.fillStyle = '#d97706'
    for (let bt = 0; bt < 8; bt++) {
      const ba = (bt * Math.PI) / 4
      ctx.save()
      ctx.rotate(ba)
      ctx.fillRect(7.5, -1.8, 3.6, 3.6)
      ctx.restore()
    }
    ctx.beginPath()
    ctx.arc(0, 0, 8.2, 0, TAU)
    ctx.fillStyle = '#451a03'
    ctx.fill()
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(-7, 0)
    ctx.lineTo(7, 0)
    ctx.moveTo(0, -7)
    ctx.lineTo(0, 7)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 8.2, 0, TAU)
    ctx.lineWidth = 2
    ctx.strokeStyle = '#fbbf24'
    ctx.stroke()
    ctx.fillStyle = '#2dd4bf'
    ctx.beginPath()
    ctx.arc(0, 0, 2.5, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  const lanterns = [
    { x: bastionLeft - 4, y: Math.max(42, embTopY + 10) },
    { x: bastionLeft - 4, y: Math.min(h - 55, gateTop + 45) },
  ]
  const tealHalo = dc.sprites.getRadialHaloSprite(
    'teal-lantern',
    'rgba(45, 212, 191, 0.42)',
    'rgba(13, 148, 136, 0.15)',
    0.5,
  )
  for (let li = 0; li < lanterns.length; li++) {
    const lt = lanterns[li]
    const lFlicker = Math.sin(time * 6.8 + li * 2.5) * 0.2 + 0.8
    const hr = 34 * lFlicker
    ctx.globalAlpha = lFlicker
    ctx.drawImage(tealHalo, lt.x - 1 - hr, lt.y - 15 - hr, hr * 2, hr * 2)
    ctx.globalAlpha = 1

    ctx.fillStyle = `rgba(204, 251, 241, ${0.9 * lFlicker})`
    ctx.beginPath()
    ctx.arc(lt.x - 1, lt.y - 15, 4.5, 0, TAU)
    ctx.fill()
  }

  const aRunes = ['ᚨ', 'ᛚ', 'ᛏ', '·', 'ᚲ', 'ᚨ', 'ᚾ', 'ᚨ', 'ᛚ']
  ctx.font = 'bold 13px serif'
  ctx.textAlign = 'center'
  const runeGlow = 0.55 + Math.sin(time * 1.8) * 0.25
  ctx.fillStyle = `rgba(45, 212, 191, ${runeGlow})`
  const runeYStart = gateTop + 30
  const runeSpacing = Math.min(26, (gateH - 60) / aRunes.length)
  const runeX = bastionLeft + 10
  for (let ri = 0; ri < aRunes.length; ri++) {
    ctx.fillText(aRunes[ri], runeX, runeYStart + ri * runeSpacing)
  }
  ctx.restore()
}

export function drawWaterwayRamLaunchers(
  ctx: CanvasRenderingContext2D,
  dc: CastleDrawContext,
  dpr: number,
  time: number,
): void {
  const { ready: readyCanvas, spent: spentCanvas } = dc.sprites.ensureRamLauncherSprites(
    dpr,
    dc.isLight,
  )
  const rows = dc.grid.rows
  const wallX = dc.grid.startX
  const h = dc.height
  const isLight = dc.isLight

  let hoveredLauncherRow: number | null = null
  if (dc.mouseX >= wallX - 65 && dc.mouseX <= wallX + 35 && dc.mouseY >= 0 && dc.mouseY < h) {
    hoveredLauncherRow = Math.floor(dc.mouseY / dc.grid.cellHeight)
    if (hoveredLauncherRow < 0 || hoveredLauncherRow >= rows) {
      hoveredLauncherRow = null
    }
  }

  for (let r = 0; r < rows; r++) {
    const by = (r + 0.5) * dc.grid.cellHeight
    const isReady = dc.valkyrieAvailable[r]
    const isHovered = hoveredLauncherRow === r

    ctx.fillStyle = isLight ? '#f1f5f9' : '#081319'
    ctx.beginPath()
    ctx.ellipse(wallX - 30, by, 23, 17, 0, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = isReady ? '#0f766e' : isLight ? '#94a3b8' : '#1e293b'
    ctx.lineWidth = 2.2
    ctx.stroke()

    const sponsonSpin = isReady ? (time * 0.55 * (r % 2 === 0 ? 1 : -1)) % TAU : 0
    ctx.fillStyle = isReady ? '#b45309' : isLight ? '#94a3b8' : '#334155'
    for (let gt = 0; gt < 8; gt++) {
      const ga = (gt * Math.PI) / 4 + sponsonSpin
      ctx.fillRect(wallX - 30 + Math.cos(ga) * 19 - 1.5, by + Math.sin(ga) * 13.5 - 1.5, 3, 3)
    }

    ctx.strokeStyle = isReady ? '#d97706' : isLight ? '#cbd5e1' : '#475569'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.ellipse(wallX - 30, by, 18, 12.5, 0, 0, TAU)
    ctx.stroke()

    ctx.fillStyle = isReady
      ? 'rgba(45, 212, 191, 0.85)'
      : isLight
        ? 'rgba(148, 163, 184, 0.4)'
        : 'rgba(71, 85, 105, 0.3)'
    ctx.beginPath()
    ctx.moveTo(wallX - 15, by - 7)
    ctx.lineTo(wallX - 6, by)
    ctx.lineTo(wallX - 15, by + 7)
    ctx.lineTo(wallX - 11.5, by)
    ctx.closePath()
    ctx.fill()

    ctx.save()
    ctx.translate(wallX - 28, by)
    ctx.rotate(isReady ? Math.sin(time * 0.9 + r * 1.4) * 0.06 : 0)

    if (isReady) {
      const beamGlow = 0.25 + Math.sin(time * 3.5 + r) * 0.12
      ctx.strokeStyle = `rgba(45, 212, 191, ${(beamGlow * 1.15).toFixed(2)})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(16, 0)
      ctx.lineTo(74, 0)
      ctx.stroke()

      ctx.drawImage(readyCanvas, -28, -32, 92, 64)

      ctx.save()
      ctx.translate(-6, 0)
      ctx.rotate((time * 5.0 + r * 1.5) % TAU)
      ctx.fillStyle = '#2dd4bf'
      for (let vi = 0; vi < 4; vi++) {
        const va = (vi * Math.PI) / 2
        ctx.fillRect(Math.cos(va) * 2, Math.sin(va) * 2, 4.2, 1.8)
      }
      ctx.restore()

      const needleAng = Math.PI * 0.75 + Math.sin(time * 6.5 + r * 1.8) * 0.35
      ctx.strokeStyle = '#2dd4bf'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(-8, -18)
      ctx.lineTo(-8 + Math.cos(needleAng) * 3.8, -18 + Math.sin(needleAng) * 3.8)
      ctx.stroke()
    } else {
      ctx.drawImage(spentCanvas, -28, -28, 56, 56)
      for (let di = 0; di < 3; di++) {
        const dPhase = (time * 1.5 + di * 0.4 + r) % 1
        ctx.fillStyle = `rgba(224, 242, 254, ${(1 - dPhase) * 0.45})`
        ctx.beginPath()
        ctx.arc(8 + dPhase * 16, (di - 1) * 3 - dPhase * 4, 2 + dPhase * 3, 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()

    if (isHovered) {
      ctx.beginPath()
      ctx.ellipse(wallX - 28, by, 26, 20, 0, 0, TAU)
      ctx.strokeStyle = isReady ? 'rgba(20, 184, 166, 0.32)' : 'rgba(100, 116, 139, 0.25)'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.strokeStyle = isReady ? '#2dd4bf' : isLight ? '#64748b' : '#94a3b8'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }

  if (hoveredLauncherRow !== null) {
    const by = (hoveredLauncherRow + 0.5) * dc.grid.cellHeight
    const isReady = dc.valkyrieAvailable[hoveredLauncherRow]
    ctx.save()
    const tipX = wallX + 18
    const tipY = Math.max(20, Math.min(h - 55, by - 22))
    const headerText = isReady
      ? t('emergency_defense_title_ready')
      : t('emergency_defense_title_discharged')
    const descText = isReady
      ? t('emergency_defense_status_armed')
      : t('emergency_defense_status_spent')

    ctx.font = 'bold 11px sans-serif'
    const headW = ctx.measureText(headerText).width
    ctx.font = '10px sans-serif'
    const descW = ctx.measureText(descText).width
    const tipW = Math.max(195, Math.ceil(Math.max(headW, descW) + 20))
    const tipH = 44

    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.45)'
    ctx.beginPath()
    ctx.roundRect(tipX - 2, tipY + 2, tipW + 4, tipH + 4, 8)
    ctx.fill()

    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(7, 18, 24, 0.95)'
    ctx.beginPath()
    ctx.roundRect(tipX, tipY, tipW, tipH, 6)
    ctx.fill()
    ctx.strokeStyle = isReady ? 'rgba(45, 212, 191, 0.30)' : 'rgba(100, 116, 139, 0.22)'
    ctx.lineWidth = 4.5
    ctx.stroke()
    ctx.strokeStyle = isReady ? '#14b8a6' : isLight ? '#cbd5e1' : '#64748b'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = isReady ? (isLight ? '#0f766e' : '#2dd4bf') : isLight ? '#475569' : '#94a3b8'
    ctx.font = 'bold 11px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(headerText, tipX + 8, tipY + 7)

    ctx.fillStyle = isReady ? (isLight ? '#134e4a' : '#ccfbf1') : isLight ? '#334155' : '#cbd5e1'
    ctx.font = '10px sans-serif'
    ctx.fillText(descText, tipX + 8, tipY + 24)
    ctx.restore()
  }
}
