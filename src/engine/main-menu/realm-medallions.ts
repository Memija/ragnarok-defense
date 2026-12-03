import { getEffectiveDpr } from '@/config'
import { t } from '@/i18n'

import { type RealmNode, sr } from './types'

export class RealmMedallionRenderer {
  private cachedMedallionSprites = new Map<string, HTMLCanvasElement>()
  private cachedPillSprites = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number }>()

  clearCaches(): void {
    this.cachedMedallionSprites.clear()
    this.cachedPillSprites.clear()
  }

  drawRealmParticleAmbience(
    ctx: CanvasRenderingContext2D,
    realms: RealmNode[],
    w: number,
    h: number,
    time: number,
    isLight: boolean,
  ): void {
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    for (const r of realms) {
      const rx = r.x * w
      const ry = r.y * h
      for (let k = 0; k < 4; k++) {
        const orbitAngle = time * 1.2 + (k * Math.PI * 2) / 4 + r.x * 10
        const orbitRadius = r.radius * w * 0.6 + Math.sin(time * 2 + k) * 6
        const ox = rx + Math.cos(orbitAngle) * orbitRadius
        const oy = ry + Math.sin(orbitAngle) * orbitRadius * 0.7
        ctx.fillStyle = r.color
        ctx.globalAlpha = 0.4 + 0.3 * Math.sin(time * 3 + k)
        ctx.beginPath()
        ctx.arc(ox, oy, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  private getMedallionCoreSprite(
    r: RealmNode,
    baseR: number,
    isLight: boolean,
    dpr: number,
  ): HTMLCanvasElement {
    const roundedR = Math.round(baseR * 2) / 2
    const key = `${r.id}|${r.locked ? 1 : 0}|${roundedR}|${isLight ? 1 : 0}|${dpr}`
    const existing = this.cachedMedallionSprites.get(key)
    if (existing) {
      return existing
    }

    const pad = 16
    const size = Math.ceil((roundedR + pad) * 2)
    const half = size * 0.5
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil(size * dpr))
    off.height = Math.max(1, Math.ceil(size * dpr))
    const sctx = off.getContext('2d')!
    sctx.scale(dpr, dpr)

    sctx.save()
    if (r.locked) {
      sctx.globalAlpha = 0.82
    }

    const rimGrad = sctx.createLinearGradient(
      half - roundedR,
      half - roundedR,
      half + roundedR,
      half + roundedR,
    )
    rimGrad.addColorStop(0, '#fef08a')
    rimGrad.addColorStop(0.5, '#ca8a04')
    rimGrad.addColorStop(1, '#582d09')
    sctx.beginPath()
    sctx.arc(half, half, Math.max(1, roundedR + 2), 0, Math.PI * 2)
    sctx.fillStyle = rimGrad
    sctx.fill()

    const safeRadius = Math.max(1, roundedR)
    const coreGrad = sctx.createRadialGradient(
      half - roundedR * 0.3,
      half - roundedR * 0.3,
      0,
      half,
      half,
      safeRadius,
    )
    coreGrad.addColorStop(0, '#ffffff')
    coreGrad.addColorStop(0.38, r.color)
    coreGrad.addColorStop(0.85, isLight ? '#1e293b' : '#0f172a')
    coreGrad.addColorStop(1, isLight ? '#0f172a' : '#020617')
    sctx.beginPath()
    sctx.arc(half, half, Math.max(0.5, roundedR - 1), 0, Math.PI * 2)
    sctx.fillStyle = coreGrad
    sctx.fill()

    sctx.font = `bold ${Math.round(roundedR * 0.95)}px serif`
    sctx.textAlign = 'center'
    sctx.textBaseline = 'middle'
    sctx.lineWidth = 2.5
    sctx.strokeStyle = 'rgba(15, 23, 42, 0.72)'
    sctx.strokeText(r.rune, half, half)
    sctx.fillStyle = '#ffffff'
    sctx.fillText(r.rune, half, half)
    sctx.restore()

    if (r.locked) {
      const lockY = half + roundedR * 0.34
      const lR = Math.max(7, Math.round(roundedR * 0.26))
      sctx.save()
      sctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.78)' : 'rgba(15, 23, 42, 0.85)'
      sctx.beginPath()
      sctx.roundRect(half - lR * 1.25, lockY - lR * 1.15, lR * 2.5, lR * 2.3, lR * 0.5)
      sctx.fill()
      sctx.strokeStyle = 'rgba(253, 224, 71, 0.35)'
      sctx.lineWidth = 3.2
      sctx.stroke()
      sctx.strokeStyle = '#ffd700'
      sctx.lineWidth = 1.2
      sctx.stroke()

      sctx.beginPath()
      sctx.arc(half, lockY - lR * 0.35, lR * 0.45, Math.PI, 0)
      sctx.strokeStyle = '#ffffff'
      sctx.lineWidth = 2.2
      sctx.stroke()

      const lGrad = sctx.createLinearGradient(
        half - lR * 0.7,
        lockY - lR * 0.25,
        half + lR * 0.7,
        lockY + lR * 0.75,
      )
      lGrad.addColorStop(0, '#ffffff')
      lGrad.addColorStop(0.3, '#fef08a')
      lGrad.addColorStop(0.7, '#f59e0b')
      lGrad.addColorStop(1, '#b45309')
      sctx.fillStyle = lGrad
      sctx.beginPath()
      sctx.roundRect(half - lR * 0.7, lockY - lR * 0.25, lR * 1.4, lR * 1.0, 2.5)
      sctx.fill()
      sctx.strokeStyle = '#ffd700'
      sctx.lineWidth = 1.0
      sctx.stroke()

      sctx.fillStyle = '#78350f'
      sctx.beginPath()
      sctx.arc(half, lockY + lR * 0.15, 1.4, 0, Math.PI * 2)
      sctx.fill()
      sctx.fillRect(half - 0.7, lockY + lR * 0.15, 1.4, 2.2)
      sctx.restore()
    }

    this.cachedMedallionSprites.set(key, off)
    return off
  }

  private getRealmPillSprite(
    ctx: CanvasRenderingContext2D,
    r: RealmNode,
    labelText: string,
    isHovered: boolean,
    isLight: boolean,
    dpr: number,
  ): { canvas: HTMLCanvasElement; w: number; h: number } {
    const key = `${r.id}|${labelText}|${r.locked ? 1 : 0}|${isHovered ? 1 : 0}|${isLight ? 1 : 0}|${dpr}`
    const existing = this.cachedPillSprites.get(key)
    if (existing) {
      return existing
    }

    ctx.save()
    ctx.font = 'bold 13px "Outfit", "Inter", sans-serif'
    const labelW = ctx.measureText(labelText).width
    ctx.restore()

    const pillW = Math.max(88, Math.ceil(labelW + 20))
    const pillH = 22
    const pad = 4
    const cw = pillW + pad * 2
    const ch = pillH + pad * 2
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil(cw * dpr))
    off.height = Math.max(1, Math.ceil(ch * dpr))
    const pctx = off.getContext('2d')!
    pctx.scale(dpr, dpr)

    pctx.beginPath()
    pctx.roundRect(pad, pad, pillW, pillH, 11)
    if (isLight) {
      pctx.fillStyle = r.locked
        ? 'rgba(248, 250, 252, 0.90)'
        : isHovered
          ? 'rgba(255, 251, 235, 0.98)'
          : 'rgba(255, 255, 255, 0.92)'
      pctx.strokeStyle = r.locked
        ? 'rgba(148, 163, 184, 0.75)'
        : isHovered
          ? '#d97706'
          : 'rgba(217, 119, 6, 0.65)'
    } else {
      pctx.fillStyle = r.locked
        ? 'rgba(8, 13, 23, 0.80)'
        : isHovered
          ? 'rgba(24, 15, 8, 0.95)'
          : 'rgba(8, 13, 23, 0.88)'
      pctx.strokeStyle = r.locked
        ? 'rgba(148, 163, 184, 0.38)'
        : isHovered
          ? '#fbbf24'
          : 'rgba(249, 115, 22, 0.65)'
    }
    pctx.lineWidth = isHovered ? 1.6 : 1.2
    pctx.fill()
    pctx.stroke()

    pctx.font = 'bold 13px "Outfit", "Inter", sans-serif'
    pctx.textAlign = 'center'
    pctx.textBaseline = 'middle'
    pctx.fillStyle = r.locked
      ? isLight
        ? '#334155'
        : 'rgba(226, 232, 240, 0.92)'
      : isHovered
        ? isLight
          ? '#78350f'
          : '#fef08a'
        : isLight
          ? '#9a3412'
          : r.color
    pctx.fillText(labelText, cw * 0.5, pad + pillH * 0.5 + 0.5)

    const entry = { canvas: off, w: cw, h: ch }
    this.cachedPillSprites.set(key, entry)
    return entry
  }

  prewarmSprites(
    ctx: CanvasRenderingContext2D,
    params: {
      realms: RealmNode[]
      w: number
      h: number
      isLight: boolean
      startIdx?: number
      endIdx?: number
    },
  ): void {
    const { realms, w, h, isLight, startIdx = 0, endIdx = realms.length } = params
    const dpr = w <= 520 ? 1 : Math.min(getEffectiveDpr(), 1.5)
    const bR = Math.max(6, Math.min(w, h) * 0.042)
    const baseR = Math.round(bR * 2) / 2
    const end = Math.min(realms.length, endIdx)
    for (let i = Math.max(0, startIdx); i < end; i++) {
      const r = realms[i]
      this.getMedallionCoreSprite(r, baseR, isLight, dpr)
      const labelText = t('world_' + r.id) || r.name
      this.getRealmPillSprite(ctx, r, labelText, false, isLight, dpr)
    }
  }

  drawRealmMedallion(
    ctx: CanvasRenderingContext2D,
    params: {
      realm: RealmNode
      rx: number
      ry: number
      bR: number
      oR: number
      time: number
      isLight: boolean
      isHovered: boolean
      dpr?: number
    },
  ): void {
    const { realm: r, rx, ry, bR, oR, time, isLight, isHovered } = params
    const p = r.pulse
    const dpr = params.dpr ?? Math.min(getEffectiveDpr(), 1.5)

    ctx.save()
    if (r.locked) {
      ctx.globalAlpha = 0.82
    }

    if (isHovered || p > 0.04) {
      ctx.save()
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
      ctx.fillStyle = r.color
      ctx.globalAlpha = (isLight ? 0.18 : 0.22) + p * 0.45
      ctx.beginPath()
      ctx.arc(rx, ry, oR * 1.85, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    ctx.save()
    ctx.translate(rx, ry)
    ctx.rotate(time * 0.3 * (r.id === 'jotunheim' || r.id === 'muspelheim' ? -1 : 1))
    ctx.beginPath()
    ctx.arc(0, 0, oR + 6, 0, Math.PI * 2)
    ctx.strokeStyle = r.color
    ctx.lineWidth = 1.8
    ctx.setLineDash([6, 8])
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    for (let k = 0; k < 4; k++) {
      const ka = (k * Math.PI) / 2
      const kx = Math.cos(ka) * (oR + 6)
      const ky = Math.sin(ka) * (oR + 6)
      ctx.moveTo(kx + 2.2, ky)
      ctx.arc(kx, ky, 2.2, 0, Math.PI * 2)
    }
    ctx.fill()
    ctx.restore()
    ctx.restore()

    const baseR = Math.round(bR * 2) / 2
    const sprite = this.getMedallionCoreSprite(r, baseR, isLight, dpr)
    const spriteLogicalSize = Math.ceil((baseR + 16) * 2)
    const scale = baseR > 0 ? oR / baseR : 1
    const drawSize = spriteLogicalSize * scale
    ctx.drawImage(sprite, rx - drawSize * 0.5, ry - drawSize * 0.5, drawSize, drawSize)

    const labelText = t('world_' + r.id) || r.name
    const pill = this.getRealmPillSprite(ctx, r, labelText, isHovered, isLight, dpr)
    const pillY = ry + oR + 9
    ctx.drawImage(pill.canvas, rx - pill.w * 0.5, pillY - 4, pill.w, pill.h)

    if (isHovered) {
      ctx.save()
      const realmTitle = t('realm_' + r.id)
      const singleSub = r.locked ? `🔒 ${t('locked')}` : `✦ ${realmTitle} ✦`
      ctx.font = '600 11px "Outfit", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const subW = ctx.measureText(singleSub).width + 16
      const subH = 18
      const subY = pillY + 26

      ctx.beginPath()
      ctx.roundRect(rx - subW * 0.5, subY, subW, subH, 9)
      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(8, 13, 23, 0.90)'
      ctx.strokeStyle = r.locked
        ? isLight
          ? 'rgba(220, 38, 38, 0.5)'
          : 'rgba(248, 113, 113, 0.5)'
        : isLight
          ? 'rgba(217, 119, 6, 0.5)'
          : 'rgba(251, 191, 36, 0.45)'
      ctx.lineWidth = 1
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = r.locked ? (isLight ? '#b91c1c' : '#fca5a5') : isLight ? '#0f172a' : '#f8fafc'
      ctx.fillText(singleSub, rx, subY + subH * 0.5 + 0.5)
      ctx.restore()
    }
  }

  drawBifrostWarp(
    ctx: CanvasRenderingContext2D,
    realm: RealmNode,
    progress: number,
    w: number,
    h: number,
    time: number,
  ): void {
    const rx = realm.x * w
    const ry = realm.y * h
    ctx.save()
    const maxRadius = Math.max(w, h) * 1.5
    const vortexR = progress * maxRadius

    ctx.fillStyle = realm.color
    ctx.globalAlpha = 1 - progress * 0.45
    ctx.beginPath()
    ctx.arc(rx, ry, Math.max(0, vortexR), 0, Math.PI * 2)
    ctx.fill()

    ctx.globalCompositeOperation = 'lighter'
    ctx.save()
    ctx.translate(rx, ry)
    ctx.rotate(time * 3)
    const rayCount = 20
    for (let i = 0; i < rayCount; i++) {
      const ang = (i * Math.PI * 2) / rayCount
      const rayLen = vortexR * (0.7 + sr(i * 13) * 0.5)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(ang) * rayLen, Math.sin(ang) * rayLen)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.5
      ctx.stroke()
    }
    ctx.restore()

    if (progress > 0.8) {
      const flashAlpha = (progress - 0.8) / 0.2
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`
      ctx.fillRect(0, 0, w, h)
    }
    ctx.restore()
  }
}
