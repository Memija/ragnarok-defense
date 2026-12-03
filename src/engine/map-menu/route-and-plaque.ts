import { getEffectiveDpr, PROGRESSION_ORDER } from '@/config'
import { t } from '@/i18n'

import type { MapCamera } from './map-camera'
import { getEmberSprite } from './map-effects'
import { getLocalizedChapter, getLocalizedLocName, type LocationNode } from './types'

const ROUTE_CONTROL_POINTS: Record<string, { cpx: number; cpy: number }> = {
  'althjofs-wheel->andvaris-falls': { cpx: 0.54, cpy: 0.67 },
  'andvaris-falls->ivaldis-workshop': { cpx: 0.51, cpy: 0.52 },
  'ivaldis-workshop->jarnsmida-quarry': { cpx: 0.63, cpy: 0.19 },
  'jarnsmida-quarry->dvalins-depths': { cpx: 0.93, cpy: 0.4 },
  'dvalins-depths->sindris-forge': { cpx: 0.83, cpy: 0.72 },
  'sindris-forge->nidavellir': { cpx: 0.45, cpy: 0.6 },
}

export function drawCampaignRoute(
  ctx: CanvasRenderingContext2D,
  params: {
    camera: MapCamera
    locations: LocationNode[]
    hoveredCity: LocationNode | null
    w: number
    h: number
    time: number
    isLight: boolean
  },
): void {
  const { camera, locations, hoveredCity, w, h, time, isLight } = params
  ctx.save()
  ctx.lineCap = 'round'

  for (let i = 0; i < PROGRESSION_ORDER.length - 1; i++) {
    const fromId = PROGRESSION_ORDER[i]
    const toId = PROGRESSION_ORDER[i + 1]
    const fromLoc = locations.find((l) => l.id === fromId)
    const toLoc = locations.find((l) => l.id === toId)
    if (!fromLoc || !toLoc) {
      continue
    }

    const p0 = camera.getNodeScreenPos(fromLoc, w, h)
    const p2 = camera.getNodeScreenPos(toLoc, w, h)
    const ctrlDef = ROUTE_CONTROL_POINTS[`${fromId}->${toId}`]
    const p1 = ctrlDef
      ? camera.projectMapPoint(ctrlDef.cpx, ctrlDef.cpy, w, h)
      : { x: (p0.x + p2.x) * 0.5, y: (p0.y + p2.y) * 0.5 }

    const sy0 = p0.y + 8
    const sy1 = p1.y + 8
    const sy2 = p2.y + 8
    const isUnlockedPath = !fromLoc.locked && !toLoc.locked
    const isNextUnlockPath = !fromLoc.locked && toLoc.locked
    const isEndpointHovered = hoveredCity === fromLoc || hoveredCity === toLoc

    ctx.save()
    ctx.setLineDash([])
    ctx.strokeStyle = isUnlockedPath
      ? isLight
        ? 'rgba(69, 26, 3, 0.42)'
        : 'rgba(8, 5, 3, 0.72)'
      : isNextUnlockPath
        ? isLight
          ? 'rgba(69, 26, 3, 0.34)'
          : 'rgba(8, 5, 3, 0.65)'
        : isLight
          ? `rgba(69, 26, 3, ${isEndpointHovered ? 0.34 : 0.22})`
          : `rgba(8, 5, 3, ${isEndpointHovered ? 0.62 : 0.46})`
    ctx.lineWidth = isUnlockedPath ? 6.2 : isNextUnlockPath ? 5.2 : isEndpointHovered ? 4.8 : 4.0
    ctx.beginPath()
    ctx.moveTo(p0.x, sy0)
    ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2)
    ctx.stroke()
    ctx.restore()

    ctx.save()
    if (isUnlockedPath) {
      ctx.setLineDash([9, 7])
      ctx.lineDashOffset = -time * 16
      ctx.beginPath()
      ctx.moveTo(p0.x, sy0)
      ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2)
      ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.34)' : 'rgba(251, 191, 36, 0.38)'
      ctx.lineWidth = isLight ? 6.4 : 7.8
      ctx.stroke()
      ctx.strokeStyle = isLight ? '#b45309' : '#fbbf24'
      ctx.lineWidth = 2.7
      ctx.stroke()
    } else if (isNextUnlockPath) {
      const nextPulse = Math.sin(time * 2.4) * 0.14 + 0.86
      ctx.setLineDash([7, 8])
      ctx.lineDashOffset = -time * 10
      ctx.beginPath()
      ctx.moveTo(p0.x, sy0)
      ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2)
      ctx.strokeStyle = isLight
        ? `rgba(217, 119, 6, ${(isEndpointHovered ? 0.34 : 0.22) * nextPulse})`
        : `rgba(251, 191, 36, ${(isEndpointHovered ? 0.36 : 0.24) * nextPulse})`
      ctx.lineWidth = isEndpointHovered ? 6.2 : 5.0
      ctx.stroke()
      ctx.strokeStyle = isLight
        ? `rgba(180, 83, 9, ${(isEndpointHovered ? 0.92 : 0.76) * nextPulse})`
        : `rgba(251, 191, 36, ${(isEndpointHovered ? 0.9 : 0.7) * nextPulse})`
      ctx.lineWidth = isEndpointHovered ? 2.6 : 2.2
      ctx.stroke()
    } else {
      ctx.setLineDash([5, 8])
      ctx.strokeStyle = isLight
        ? `rgba(104, 46, 12, ${isEndpointHovered ? 0.84 : 0.62})`
        : `rgba(231, 213, 185, ${isEndpointHovered ? 0.76 : 0.46})`
      ctx.lineWidth = isEndpointHovered ? 2.4 : 2.0
      ctx.beginPath()
      ctx.moveTo(p0.x, sy0)
      ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2)
      ctx.stroke()
    }
    ctx.restore()

    const mx = 0.25 * p0.x + 0.5 * p1.x + 0.25 * p2.x
    const my = 0.25 * sy0 + 0.5 * sy1 + 0.25 * sy2
    const angle = Math.atan2((sy2 - sy0) * 0.5, (p2.x - p0.x) * 0.5)
    ctx.save()
    ctx.translate(mx, my)
    ctx.rotate(angle)
    ctx.fillStyle = isUnlockedPath
      ? isLight
        ? '#b45309'
        : '#fde047'
      : isNextUnlockPath
        ? isLight
          ? '#b45309'
          : '#fbbf24'
        : isLight
          ? `rgba(104, 46, 12, ${isEndpointHovered ? 0.88 : 0.64})`
          : `rgba(231, 213, 185, ${isEndpointHovered ? 0.82 : 0.5})`
    ctx.strokeStyle = isLight ? 'rgba(255, 251, 235, 0.72)' : 'rgba(8, 5, 3, 0.80)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(5.0, 0)
    ctx.lineTo(-3.2, -3.6)
    ctx.lineTo(-1.4, 0)
    ctx.lineTo(-3.2, 3.6)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    ctx.restore()

    if (isUnlockedPath || isNextUnlockPath) {
      const speed = isUnlockedPath ? 0.36 : 0.24
      const sparkT = (time * speed + i * 0.27) % 1
      const inv = 1 - sparkT
      const sx = inv * inv * p0.x + 2 * inv * sparkT * p1.x + sparkT * sparkT * p2.x
      const sy = inv * inv * sy0 + 2 * inv * sparkT * sy1 + sparkT * sparkT * sy2
      const sparkSprite = getEmberSprite(isLight ? '#ea580c' : '#fef08a')
      ctx.save()
      ctx.globalAlpha = isUnlockedPath ? 0.95 : 0.65
      ctx.drawImage(sparkSprite, sx - 9, sy - 9, 18, 18)
      ctx.restore()
    }
  }

  ctx.restore()
}

export class NamePlaqueRenderer {
  private cachedPlaqueSprites = new Map<
    string,
    { canvas: HTMLCanvasElement; plaqueW: number; plaqueH: number; pad: number }
  >()

  clearCaches(): void {
    this.cachedPlaqueSprites.clear()
  }

  private getPlaqueSprite(
    ctx: CanvasRenderingContext2D,
    loc: LocationNode,
    locName: string,
    subText: string,
    isLight: boolean,
    dpr: number,
  ) {
    const key = `${loc.id}|${loc.locked ? 1 : 0}|${locName}|${subText}|${isLight ? 1 : 0}|${dpr}`
    const existing = this.cachedPlaqueSprites.get(key)
    if (existing) {
      return existing
    }

    ctx.save()
    ctx.font = '700 12.5px "Outfit", "Inter", sans-serif'
    const nameW = ctx.measureText(locName).width
    ctx.font = '600 9.5px "Outfit", "Inter", sans-serif'
    const subW = ctx.measureText(subText).width
    ctx.restore()

    const plaqueW = Math.max(122, Math.ceil(Math.max(nameW, subW) + 26))
    const plaqueH = 34
    const pad = 6
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil((plaqueW + pad * 2) * dpr))
    off.height = Math.max(1, Math.ceil((plaqueH + pad * 2) * dpr))
    const pctx = off.getContext('2d')!
    pctx.scale(dpr, dpr)

    const px = pad
    const py = pad
    const centerX = px + plaqueW * 0.5

    pctx.fillStyle = isLight ? 'rgba(120, 53, 15, 0.22)' : 'rgba(0, 0, 0, 0.68)'
    pctx.beginPath()
    pctx.roundRect(px + 1.5, py + 2, plaqueW, plaqueH, 7)
    pctx.fill()

    pctx.beginPath()
    pctx.roundRect(px, py, plaqueW, plaqueH, 7)
    const pGrad = pctx.createLinearGradient(px, py, px, py + plaqueH)
    if (isLight) {
      if (loc.locked) {
        pGrad.addColorStop(0, 'rgba(255, 253, 245, 0.94)')
        pGrad.addColorStop(1, 'rgba(247, 234, 206, 0.95)')
      } else {
        pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)')
        pGrad.addColorStop(1, 'rgba(254, 243, 199, 0.99)')
      }
    } else if (loc.locked) {
      pGrad.addColorStop(0, 'rgba(24, 19, 15, 0.92)')
      pGrad.addColorStop(1, 'rgba(13, 10, 8, 0.95)')
    } else {
      pGrad.addColorStop(0, 'rgba(34, 24, 16, 0.96)')
      pGrad.addColorStop(1, 'rgba(15, 10, 7, 0.98)')
    }
    pctx.fillStyle = pGrad
    pctx.fill()

    pctx.strokeStyle = isLight
      ? loc.locked
        ? 'rgba(146, 64, 14, 0.50)'
        : '#d97706'
      : loc.locked
        ? 'rgba(166, 134, 86, 0.55)'
        : '#e5be53'
    pctx.lineWidth = loc.locked ? 1.15 : 1.45
    pctx.stroke()

    pctx.fillStyle = isLight
      ? loc.locked
        ? 'rgba(146, 64, 14, 0.55)'
        : '#b45309'
      : loc.locked
        ? 'rgba(180, 142, 82, 0.65)'
        : '#fbbf24'
    for (const rx of [px + 5.5, px + plaqueW - 5.5]) {
      for (const ry of [py + 5.5, py + plaqueH - 5.5]) {
        pctx.beginPath()
        pctx.arc(rx, ry, 1.15, 0, Math.PI * 2)
        pctx.fill()
      }
    }

    pctx.textAlign = 'center'
    pctx.textBaseline = 'middle'
    pctx.fillStyle = isLight
      ? loc.locked
        ? '#57361a'
        : '#1c1917'
      : loc.locked
        ? '#e7dcc8'
        : '#fef08a'
    pctx.font = '700 12.5px "Outfit", "Inter", sans-serif'
    if (!isLight) {
      pctx.shadowColor = 'rgba(0, 0, 0, 0.9)'
      pctx.shadowBlur = 3
    }
    pctx.fillText(locName, centerX, py + 12)

    pctx.fillStyle = isLight
      ? loc.locked
        ? '#92400e'
        : '#0f766e'
      : loc.locked
        ? '#bfa783'
        : '#5eead4'
    pctx.font = '600 9.5px "Outfit", "Inter", sans-serif'
    pctx.shadowBlur = 0
    pctx.fillText(subText, centerX, py + 24.5)

    const entry = { canvas: off, plaqueW, plaqueH, pad }
    this.cachedPlaqueSprites.set(key, entry)
    return entry
  }

  drawNamePlaque(
    ctx: CanvasRenderingContext2D,
    params: {
      lx: number
      ly: number
      loc: LocationNode
      isLight: boolean
      canvasW: number
      canvasH: number
    },
  ): void {
    const { lx, ly, loc, isLight, canvasW, canvasH } = params
    const locName = getLocalizedLocName(loc)
    const subText = loc.locked
      ? `${getLocalizedChapter(loc)} · ${t('locked')}`
      : `✦ ${t('level')} ${loc.level} · ${t('unlocked')}`
    const sprite = this.getPlaqueSprite(ctx, loc, locName, subText, isLight, getEffectiveDpr())
    const { plaqueW, plaqueH, pad } = sprite
    const px = Math.max(12, Math.min(canvasW - plaqueW - 12, lx - plaqueW * 0.5))
    const py = Math.max(12, Math.min(canvasH - plaqueH - 10, ly + (loc.locked ? 22 : 26)))

    if (loc.hover <= 0.05) {
      ctx.drawImage(sprite.canvas, px - pad, py - pad, plaqueW + pad * 2, plaqueH + pad * 2)
      return
    }

    ctx.save()
    const scale = 1 + loc.hover * 0.045
    ctx.translate(px + plaqueW * 0.5, py + plaqueH * 0.5)
    ctx.scale(scale, scale)
    ctx.drawImage(
      sprite.canvas,
      -plaqueW * 0.5 - pad,
      -plaqueH * 0.5 - pad,
      plaqueW + pad * 2,
      plaqueH + pad * 2,
    )
    ctx.beginPath()
    ctx.roundRect(-plaqueW * 0.5, -plaqueH * 0.5, plaqueW, plaqueH, 7)
    ctx.strokeStyle = loc.locked
      ? isLight
        ? `rgba(146, 64, 14, ${0.28 * loc.hover})`
        : `rgba(198, 162, 102, ${0.32 * loc.hover})`
      : isLight
        ? `rgba(217, 119, 6, ${0.35 * loc.hover})`
        : `rgba(212, 175, 55, ${0.42 * loc.hover})`
    ctx.lineWidth = 4.5
    ctx.stroke()
    ctx.strokeStyle = loc.locked
      ? isLight
        ? '#92400e'
        : '#d6b67c'
      : isLight
        ? '#b45309'
        : '#fde047'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.restore()
  }
}
