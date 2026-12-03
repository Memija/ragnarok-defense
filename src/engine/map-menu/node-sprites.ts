import { getEffectiveDpr } from '@/config'
import { t } from '@/i18n'

import {
  drawCrestInteriorDynamic,
  drawCrestInteriorStatic,
  drawMiniPadlockIcon,
} from './crest-art-b'
import type { LocationNode } from './types'

export class MapNodeSpriteRenderer {
  private cachedPedestalSprites = new Map<
    string,
    { canvas: HTMLCanvasElement; w: number; h: number; ox: number; oy: number }
  >()
  private cachedCrestBaseSprites = new Map<
    string,
    { canvas: HTMLCanvasElement; size: number; hasStaticInterior: boolean }
  >()
  private cachedBadgeSprites = new Map<
    string,
    { canvas: HTMLCanvasElement; w: number; h: number }
  >()

  clearCaches(): void {
    this.cachedPedestalSprites.clear()
    this.cachedCrestBaseSprites.clear()
    this.cachedBadgeSprites.clear()
  }

  private getPedestalSprite(loc: LocationNode, r: number, isLight: boolean, dpr: number) {
    const key = `${loc.id}|${loc.locked ? 1 : 0}|${r}|${isLight ? 1 : 0}|${dpr}`
    const existing = this.cachedPedestalSprites.get(key)
    if (existing) {
      return existing
    }

    const activeGemColor = isLight ? loc.lightGemColor || loc.gemColor : loc.gemColor
    const w = Math.ceil(r * 3.2) + 16
    const h = Math.ceil(r * 1.6) + 32
    const ox = w * 0.5
    const oy = h * 0.5 - 4
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil(w * dpr))
    off.height = Math.max(1, Math.ceil(h * dpr))
    const pctx = off.getContext('2d')!
    pctx.scale(dpr, dpr)

    pctx.beginPath()
    pctx.ellipse(ox, oy + 14, r * 1.35, r * 0.44, 0, 0, Math.PI * 2)
    const shadowGrad = pctx.createRadialGradient(ox, oy + 14, 2, ox, oy + 14, r * 1.35)
    shadowGrad.addColorStop(0, isLight ? 'rgba(69, 26, 3, 0.48)' : 'rgba(0, 0, 0, 0.70)')
    shadowGrad.addColorStop(0.6, isLight ? 'rgba(69, 26, 3, 0.22)' : 'rgba(0, 0, 0, 0.40)')
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    pctx.fillStyle = shadowGrad
    pctx.fill()

    if (loc.locked) {
      pctx.beginPath()
      pctx.ellipse(ox, oy + 12, r * 1.15, r * 0.42, 0, 0, Math.PI * 2)
      pctx.strokeStyle = isLight ? 'rgba(120, 53, 15, 0.35)' : 'rgba(120, 113, 108, 0.30)'
      pctx.lineWidth = 1.2
      pctx.stroke()
    }

    const plinthW = r * 1.15
    const plinthH = r * 0.42
    const plinthDepth = 9

    pctx.beginPath()
    pctx.ellipse(ox, oy + 12, plinthW, plinthH, 0, 0, Math.PI)
    pctx.lineTo(ox - plinthW, oy + 12 - plinthDepth)
    pctx.ellipse(ox, oy + 12 - plinthDepth, plinthW, plinthH, 0, Math.PI, 0, true)
    pctx.closePath()
    const rimGrad = pctx.createLinearGradient(ox, oy, ox, oy + 16)
    rimGrad.addColorStop(0, isLight ? '#785f4e' : '#231812')
    rimGrad.addColorStop(1, isLight ? '#45352b' : '#120d09')
    pctx.fillStyle = rimGrad
    pctx.fill()
    pctx.strokeStyle = '#b45309'
    pctx.lineWidth = 1
    pctx.stroke()

    pctx.beginPath()
    pctx.ellipse(ox, oy + 12 - plinthDepth, plinthW, plinthH, 0, 0, Math.PI * 2)
    const topGrad = pctx.createRadialGradient(
      ox,
      oy + 12 - plinthDepth,
      2,
      ox,
      oy + 12 - plinthDepth,
      plinthW,
    )
    topGrad.addColorStop(0, isLight ? '#e7dac6' : '#3a2b22')
    topGrad.addColorStop(1, isLight ? '#a88c72' : '#1e140e')
    pctx.fillStyle = topGrad
    pctx.fill()
    pctx.strokeStyle = isLight ? '#b45309' : '#d4af37'
    pctx.lineWidth = 1.4
    pctx.stroke()

    pctx.beginPath()
    pctx.ellipse(ox, oy + 12 - plinthDepth, plinthW * 0.65, plinthH * 0.65, 0, 0, Math.PI * 2)
    pctx.strokeStyle = activeGemColor
    pctx.lineWidth = 1.3
    pctx.stroke()

    const entry = { canvas: off, w, h, ox, oy }
    this.cachedPedestalSprites.set(key, entry)
    return entry
  }

  drawGroundedPedestal(
    ctx: CanvasRenderingContext2D,
    params: {
      lx: number
      ly: number
      r: number
      loc: LocationNode
      time: number
      isLight: boolean
    },
  ): void {
    const { lx, ly, r, loc, time, isLight } = params
    const activeGemColor = isLight ? loc.lightGemColor || loc.gemColor : loc.gemColor
    const ped = this.getPedestalSprite(loc, r, isLight, getEffectiveDpr())
    ctx.drawImage(ped.canvas, lx - ped.ox, ly - ped.oy, ped.w, ped.h)

    if (!loc.locked) {
      const pingPhase = (time * 0.7 + loc.px * 6) % 1
      const pingR = r * 1.1 + pingPhase * (r * 0.9)
      const pingAlpha = (1 - pingPhase) * (0.4 + loc.hover * 0.45)
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(lx, ly + 12, pingR * 1.3, pingR * 0.46, 0, 0, Math.PI * 2)
      ctx.strokeStyle = activeGemColor
      ctx.globalAlpha = pingAlpha
      ctx.lineWidth = isLight ? 2.1 : 1.8
      ctx.stroke()
      ctx.restore()
    }
  }

  private getCrestBaseSprite(
    loc: LocationNode,
    r: number,
    isLight: boolean,
    isFrontier: boolean,
    dpr: number,
  ) {
    const key = `${loc.id}|${loc.locked ? 1 : 0}|${isFrontier ? 1 : 0}|${r}|${isLight ? 1 : 0}|${dpr}`
    const existing = this.cachedCrestBaseSprites.get(key)
    if (existing) {
      return existing
    }

    const activeGemColor = isLight ? loc.lightGemColor || loc.gemColor : loc.gemColor
    const pad = 20
    const size = Math.ceil((r + pad) * 2)
    const half = size * 0.5
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil(size * dpr))
    off.height = Math.max(1, Math.ceil(size * dpr))
    const sctx = off.getContext('2d')!
    sctx.scale(dpr, dpr)

    sctx.beginPath()
    sctx.arc(half, half, r + 4, 0, Math.PI * 2)
    sctx.fillStyle = loc.locked
      ? isLight
        ? '#dfd0b8'
        : '#191411'
      : isLight
        ? '#f3e5c7'
        : '#241911'
    sctx.fill()
    sctx.strokeStyle = loc.locked
      ? isLight
        ? '#9a7b56'
        : '#8a7253'
      : isLight
        ? '#b45309'
        : '#e5be53'
    sctx.lineWidth = loc.locked ? 2.0 : 2.6
    sctx.shadowColor = loc.locked
      ? isLight
        ? 'rgba(69, 26, 3, 0.25)'
        : 'rgba(0, 0, 0, 0.7)'
      : activeGemColor
    sctx.shadowBlur = isFrontier && !loc.locked ? 13 : loc.locked ? 4 : 8
    sctx.stroke()
    sctx.shadowBlur = 0

    sctx.fillStyle = loc.locked
      ? isLight
        ? '#8c6d4a'
        : '#9c8364'
      : isLight
        ? '#b45309'
        : '#fbbf24'
    for (let rv = 0; rv < 8; rv++) {
      const rva = (rv * Math.PI * 2) / 8
      sctx.beginPath()
      sctx.arc(
        half + Math.cos(rva) * (r + 4),
        half + Math.sin(rva) * (r + 4),
        loc.locked ? 1.5 : 1.9,
        0,
        Math.PI * 2,
      )
      sctx.fill()
    }

    sctx.beginPath()
    sctx.arc(half, half, r, 0, Math.PI * 2)
    const coreGrad = sctx.createRadialGradient(half, half - r * 0.3, 2, half, half, r)
    if (loc.type === 'capital') {
      coreGrad.addColorStop(0, isLight ? '#fef08a' : '#78350f')
      coreGrad.addColorStop(1, isLight ? '#ca8a04' : '#2e1065')
    } else if (loc.type === 'waterfall') {
      coreGrad.addColorStop(0, isLight ? '#e0f2fe' : '#0369a1')
      coreGrad.addColorStop(1, isLight ? '#38bdf8' : '#0c4a6e')
    } else if (loc.id === 'sindris-forge') {
      coreGrad.addColorStop(0, isLight ? '#fed7aa' : '#9a3412')
      coreGrad.addColorStop(1, isLight ? '#ea580c' : '#18181b')
    } else if (loc.id === 'ivaldis-workshop') {
      coreGrad.addColorStop(0, isLight ? '#f3e8ff' : '#6b21a8')
      coreGrad.addColorStop(1, isLight ? '#c084fc' : '#1e1b4b')
    } else {
      coreGrad.addColorStop(0, isLight ? '#fef3c7' : '#92400e')
      coreGrad.addColorStop(1, isLight ? '#b45309' : '#1c1917')
    }
    sctx.fillStyle = coreGrad
    sctx.fill()

    const hasStaticInterior = loc.id === 'nidavellir' || loc.id === 'jarnsmida-quarry'
    sctx.save()
    sctx.beginPath()
    sctx.arc(half, half, r - 0.5, 0, Math.PI * 2)
    sctx.clip()
    if (loc.locked) {
      sctx.globalAlpha = 0.88
    }
    drawCrestInteriorStatic(sctx, loc.id, half, half, r, isLight)
    if (loc.locked) {
      sctx.globalAlpha = 1
      sctx.fillStyle = isLight ? 'rgba(69, 39, 14, 0.14)' : 'rgba(12, 9, 7, 0.30)'
      sctx.fillRect(0, 0, size, size)
    }
    sctx.restore()

    const entry = { canvas: off, size, hasStaticInterior }
    this.cachedCrestBaseSprites.set(key, entry)
    return entry
  }

  private getWaypointBadgeSprite(
    ctx: CanvasRenderingContext2D,
    text: string,
    locked: boolean,
    isLight: boolean,
    dpr: number,
  ) {
    const key = `${text}|${locked ? 1 : 0}|${isLight ? 1 : 0}|${dpr}`
    const existing = this.cachedBadgeSprites.get(key)
    if (existing) {
      return existing
    }

    ctx.save()
    ctx.font = '600 9.5px "Outfit", "Inter", sans-serif'
    const textW = Math.ceil(ctx.measureText(text).width)
    ctx.restore()

    const iconSlot = locked ? 12 : 0
    const badgeW = Math.max(52, textW + 14 + iconSlot)
    const badgeH = 18
    const pad = 10
    const w = badgeW + pad * 2
    const h = badgeH + pad * 2
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil(w * dpr))
    off.height = Math.max(1, Math.ceil(h * dpr))
    const bctx = off.getContext('2d')!
    bctx.scale(dpr, dpr)
    bctx.translate(w * 0.5, h * 0.5)

    if (locked) {
      bctx.fillStyle = isLight ? 'rgba(255, 252, 242, 0.95)' : 'rgba(22, 16, 12, 0.94)'
      bctx.beginPath()
      bctx.roundRect(-badgeW * 0.5, -badgeH * 0.5, badgeW, badgeH, 9)
      bctx.fill()
      bctx.strokeStyle = isLight ? 'rgba(146, 64, 14, 0.62)' : 'rgba(180, 142, 82, 0.72)'
      bctx.lineWidth = 1.15
      bctx.stroke()

      const startX = -(iconSlot + textW) * 0.5
      drawMiniPadlockIcon(
        bctx,
        startX + 4.5,
        0.4,
        0.72,
        isLight ? '#92400e' : '#e5c17b',
        isLight ? '#f59e0b' : '#785626',
      )

      bctx.font = '600 9.5px "Outfit", "Inter", sans-serif'
      bctx.textAlign = 'left'
      bctx.textBaseline = 'middle'
      bctx.fillStyle = isLight ? '#78350f' : '#e7d5b5'
      bctx.fillText(text, startX + iconSlot, 0.5)
    } else {
      bctx.fillStyle = isLight ? 'rgba(236, 253, 245, 0.96)' : 'rgba(12, 28, 22, 0.95)'
      bctx.beginPath()
      bctx.roundRect(-badgeW * 0.5, -badgeH * 0.5, badgeW, badgeH, 9)
      bctx.fill()
      bctx.strokeStyle = isLight ? '#0f766e' : '#2dd4bf'
      bctx.lineWidth = 1.2
      bctx.stroke()

      bctx.font = '600 9.5px "Outfit", "Inter", sans-serif'
      bctx.textAlign = 'center'
      bctx.textBaseline = 'middle'
      bctx.fillStyle = isLight ? '#115e59' : '#99f6e4'
      bctx.fillText(text, 0, 0.5)
    }

    const entry = { canvas: off, w, h }
    this.cachedBadgeSprites.set(key, entry)
    return entry
  }

  drawElevatedCrest(
    ctx: CanvasRenderingContext2D,
    params: {
      lx: number
      ly: number
      r: number
      loc: LocationNode
      time: number
      isLight: boolean
      isFrontier: boolean
    },
  ): void {
    const { lx, ly, r, loc, time, isLight, isFrontier } = params
    ctx.save()
    const dpr = getEffectiveDpr()
    const activeGemColor = isLight ? loc.lightGemColor || loc.gemColor : loc.gemColor
    const nodeScale = loc.locked ? 0.86 + loc.hover * 0.1 : 1.0 + loc.hover * 0.06
    const visualR = r * nodeScale
    const floatY = -loc.hover * 9 + Math.sin(time * 2.2 + loc.px * 10) * (loc.locked ? 1.6 : 2.6)
    const cy = ly + floatY

    ctx.beginPath()
    ctx.ellipse(
      lx,
      ly + 3 + loc.hover * 2,
      (visualR - 2) * 1.05,
      (visualR - 2) * 0.35,
      0,
      0,
      Math.PI * 2,
    )
    ctx.fillStyle = isLight ? 'rgba(69, 26, 3, 0.28)' : 'rgba(0, 0, 0, 0.42)'
    ctx.fill()

    if (isFrontier && !loc.locked) {
      const frontierPulse = Math.sin(time * 2.8) * 0.18 + 0.82
      ctx.save()
      ctx.translate(lx, cy)
      ctx.rotate(time * 0.25)
      ctx.beginPath()
      ctx.arc(0, 0, visualR + 10, 0, Math.PI * 2)
      ctx.strokeStyle = isLight
        ? `rgba(180, 83, 9, ${0.42 * frontierPulse})`
        : `rgba(251, 191, 36, ${0.48 * frontierPulse})`
      ctx.setLineDash([6, 8])
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.restore()
    }

    if (loc.hover > 0.05) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(lx, cy, visualR + 4, 0, Math.PI * 2)
      ctx.strokeStyle = loc.locked ? (isLight ? '#b45309' : '#d4af37') : activeGemColor
      ctx.globalAlpha = loc.hover * (loc.locked ? 0.24 : 0.34)
      ctx.lineWidth = 9 + loc.hover * 5
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.translate(lx, cy)
      ctx.rotate(time * 0.65)
      const reticleR = visualR + 14 + loc.hover * 4
      ctx.beginPath()
      ctx.arc(0, 0, reticleR, 0, Math.PI * 2)
      ctx.strokeStyle = loc.locked ? (isLight ? '#b45309' : '#d6b67c') : activeGemColor
      ctx.globalAlpha = loc.hover * 0.85
      ctx.setLineDash([7, 10])
      ctx.lineWidth = 1.8
      ctx.stroke()

      const runeSymbols = loc.locked
        ? ['ᛚ', 'ᛟ', 'ᚲ', 'ᚨ', 'ᛚ', 'ᛟ', 'ᚲ', 'ᚨ']
        : ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ']
      ctx.font = 'bold 9.5px "Segoe UI Historic", "Segoe UI Symbol", serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.setLineDash([])
      ctx.lineWidth = 2.4
      ctx.strokeStyle = isLight ? 'rgba(255, 251, 235, 0.9)' : 'rgba(10, 6, 4, 0.85)'
      ctx.fillStyle = loc.locked ? (isLight ? '#92400e' : '#e5c17b') : activeGemColor
      for (let ri = 0; ri < runeSymbols.length; ri++) {
        const ra = (ri * Math.PI * 2) / runeSymbols.length
        const rx = Math.cos(ra) * (reticleR + 7)
        const ry = Math.sin(ra) * (reticleR + 7)
        ctx.strokeText(runeSymbols[ri], rx, ry)
        ctx.fillText(runeSymbols[ri], rx, ry)
      }
      ctx.restore()
    }

    ctx.save()
    ctx.translate(lx, cy)
    ctx.scale(nodeScale, nodeScale)
    const crestBase = this.getCrestBaseSprite(loc, r, isLight, isFrontier, dpr)
    ctx.drawImage(
      crestBase.canvas,
      -crestBase.size * 0.5,
      -crestBase.size * 0.5,
      crestBase.size,
      crestBase.size,
    )

    if (!crestBase.hasStaticInterior) {
      if (loc.locked) {
        ctx.globalAlpha = 0.72
      }
      drawCrestInteriorDynamic(ctx, { id: loc.id, r, time, hover: loc.hover, isLight })
      if (loc.locked) {
        ctx.globalAlpha = 1.0
      }
    }

    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.strokeStyle = loc.locked
      ? isLight
        ? '#8c6d4a'
        : '#9c8364'
      : isLight
        ? '#92400e'
        : '#e5be53'
    ctx.lineWidth = 1.25
    ctx.stroke()
    ctx.restore()

    if (loc.locked) {
      const lockY = cy - visualR - 14
      const badge = this.getWaypointBadgeSprite(
        ctx,
        `${t('level_abbr')} ${loc.level}`,
        true,
        isLight,
        dpr,
      )
      ctx.drawImage(badge.canvas, lx - badge.w * 0.5, lockY - badge.h * 0.5, badge.w, badge.h)
    } else if (isFrontier) {
      const beaconY = cy - visualR - 15
      const beaconPulse = Math.sin(time * 3.5 + loc.px * 8) * 0.25 + 0.75
      ctx.save()
      ctx.translate(lx, beaconY)
      ctx.scale(1 + loc.hover * 0.25, 1 + loc.hover * 0.25)

      ctx.beginPath()
      ctx.arc(0, 0, 10 * beaconPulse, 0, Math.PI * 2)
      ctx.fillStyle = isLight
        ? `rgba(217, 119, 6, ${0.38 * beaconPulse + loc.hover * 0.28})`
        : `rgba(245, 158, 11, ${0.48 * beaconPulse + loc.hover * 0.3})`
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(0, -7.5)
      ctx.lineTo(6.5, 0)
      ctx.lineTo(0, 7.5)
      ctx.lineTo(-6.5, 0)
      ctx.closePath()
      ctx.fillStyle = loc.hover > 0.1 ? '#fef08a' : isLight ? '#f59e0b' : '#fbbf24'
      ctx.fill()
      ctx.strokeStyle = isLight ? '#78350f' : '#ffd700'
      ctx.lineWidth = 1.2
      ctx.stroke()

      ctx.strokeStyle = '#451a03'
      ctx.lineWidth = 1.7
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(-2.6, -1.6)
      ctx.lineTo(0, 1.8)
      ctx.lineTo(2.6, -1.6)
      ctx.stroke()
      ctx.restore()
    } else {
      const badgeY = cy - visualR - 14
      const badge = this.getWaypointBadgeSprite(
        ctx,
        `✦ ${t('level_abbr')} ${loc.level}`,
        false,
        isLight,
        dpr,
      )
      ctx.drawImage(badge.canvas, lx - badge.w * 0.5, badgeY - badge.h * 0.5, badge.w, badge.h)
    }

    ctx.restore()
  }
}
