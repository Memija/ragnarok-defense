import { getEffectiveDpr } from '@/config'
import { t } from '@/i18n'

import { drawMiniPadlockIcon } from './crest-art-b'
import {
  type ActiveCardRect,
  getLocalizedChapter,
  getLocalizedDesc,
  getLocalizedLocName,
  getLocalizedObjective,
  getLocalizedSubtitle,
  getLocalizedThreat,
  type LocationNode,
} from './types'

const THREAT_COLORS: Record<LocationNode['threat'], { dark: string; light: string }> = {
  Normal: { dark: '#2dd4bf', light: '#0f766e' },
  Hard: { dark: '#fbbf24', light: '#b45309' },
  Extreme: { dark: '#fb923c', light: '#c2410c' },
  Nightmare: { dark: '#f87171', light: '#b91c1c' },
}

export interface WrappedTextDrawParams {
  text: string
  x: number
  y: number
  maxWidth: number
  lineHeight: number
  paragraphSpacing?: number
}

export class MapMissionCardRenderer {
  private wrapCache = new Map<string, string[][]>()
  private cachedCard: {
    canvas: HTMLCanvasElement
    key: string
    cardW: number
    cardH: number
    boxY: number
    boxH: number
    pad: number
  } | null = null

  clearCache(): void {
    this.cachedCard = null
  }

  private buildCardCache(
    ctx: CanvasRenderingContext2D,
    params: {
      loc: LocationNode
      cardW: number
      dpr: number
      isLight: boolean
      prevCity: LocationNode | null
      cardKey: string
    },
  ): void {
    const { loc, cardW, dpr, isLight, prevCity, cardKey } = params
    const locName = getLocalizedLocName(loc)
    const locChapter = getLocalizedChapter(loc)
    const locDesc = getLocalizedDesc(loc)
    const locObjective = getLocalizedObjective(loc)
    const locSubtitle = getLocalizedSubtitle(loc)
    const locThreat = getLocalizedThreat(loc)
    const mandateTitle = t('defense_mandate')
    const levelLabel = t('level')
    const sealedMsg = loc.locked
      ? prevCity
        ? t('sealed_prerequisite').replace('{city}', getLocalizedLocName(prevCity))
        : t('locked')
      : ''

    const activeGemColor = isLight ? loc.lightGemColor || '#b45309' : loc.gemColor
    const pad = 32
    ctx.save()
    ctx.font = '12px "Outfit", "Inter", sans-serif'
    const textH = this.measureWrappedTextHeight(ctx, locDesc, cardW - 40, 16.5, 6)
    ctx.font = '500 11px "Outfit", "Inter", sans-serif'
    const objH = loc.locked
      ? 0
      : this.measureWrappedTextHeight(ctx, locObjective, cardW - 56, 15, 0)
    ctx.restore()

    const headerTopOffset = 78
    const boxH = loc.locked ? 0 : Math.max(44, 26 + objH)
    const footerH = 38
    const cardH = loc.locked
      ? Math.ceil(Math.max(198, headerTopOffset + textH + 14 + footerH + 16))
      : Math.ceil(Math.max(264, headerTopOffset + textH + 10 + boxH + 12 + footerH + 16))

    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.ceil((cardW + pad * 2) * dpr))
    off.height = Math.max(1, Math.ceil((cardH + pad * 2) * dpr))
    const cctx = off.getContext('2d')!
    cctx.scale(dpr, dpr)

    const cx = pad
    const cy = pad
    cctx.shadowColor = isLight ? 'rgba(120, 53, 15, 0.28)' : 'rgba(0, 0, 0, 0.88)'
    cctx.shadowBlur = 22
    cctx.shadowOffsetY = 6
    cctx.fillStyle = isLight ? '#fefce8' : 'rgba(10, 8, 7, 0.96)'
    cctx.beginPath()
    cctx.roundRect(cx, cy, cardW, cardH, 14)
    cctx.fill()
    cctx.shadowBlur = 0
    cctx.shadowOffsetY = 0

    const cardGrad = cctx.createLinearGradient(cx, cy, cx, cy + cardH)
    if (isLight) {
      if (loc.locked) {
        cardGrad.addColorStop(0, 'rgba(255, 253, 246, 0.97)')
        cardGrad.addColorStop(1, 'rgba(246, 232, 202, 0.97)')
      } else {
        cardGrad.addColorStop(0, 'rgba(255, 254, 248, 0.98)')
        cardGrad.addColorStop(0.55, 'rgba(254, 246, 214, 0.98)')
        cardGrad.addColorStop(1, 'rgba(253, 232, 180, 0.98)')
      }
    } else if (loc.locked) {
      cardGrad.addColorStop(0, 'rgba(24, 19, 16, 0.96)')
      cardGrad.addColorStop(1, 'rgba(12, 9, 7, 0.97)')
    } else {
      cardGrad.addColorStop(0, 'rgba(28, 21, 16, 0.96)')
      cardGrad.addColorStop(0.6, 'rgba(18, 13, 10, 0.97)')
      cardGrad.addColorStop(1, 'rgba(11, 8, 6, 0.98)')
    }
    cctx.fillStyle = cardGrad
    cctx.beginPath()
    cctx.roundRect(cx, cy, cardW, cardH, 14)
    cctx.fill()

    const borderColor = loc.locked
      ? isLight
        ? 'rgba(146, 64, 14, 0.58)'
        : 'rgba(180, 142, 82, 0.65)'
      : isLight
        ? '#b45309'
        : '#d4af37'
    cctx.lineWidth = 1.8
    cctx.strokeStyle = borderColor
    if (!loc.locked) {
      cctx.shadowColor = activeGemColor || borderColor
      cctx.shadowBlur = 9
    }
    cctx.stroke()
    cctx.shadowBlur = 0

    cctx.lineWidth = 0.85
    cctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.24)' : 'rgba(212, 175, 55, 0.24)'
    cctx.beginPath()
    cctx.roundRect(cx + 5, cy + 5, cardW - 10, cardH - 10, 10)
    cctx.stroke()

    cctx.fillStyle = loc.locked
      ? isLight
        ? 'rgba(146, 64, 14, 0.55)'
        : 'rgba(198, 162, 102, 0.65)'
      : isLight
        ? '#b45309'
        : '#f59e0b'
    for (const rx of [cx + 11, cx + cardW - 11]) {
      for (const ry of [cy + 11, cy + cardH - 11]) {
        cctx.beginPath()
        cctx.arc(rx, ry, 1.5, 0, Math.PI * 2)
        cctx.fill()
      }
    }

    cctx.textAlign = 'left'
    cctx.textBaseline = 'middle'
    cctx.fillStyle = loc.locked
      ? isLight
        ? '#92400e'
        : '#cbb082'
      : isLight
        ? '#b45309'
        : '#fbbf24'
    cctx.font = '700 11px "Outfit", "Inter", sans-serif'
    cctx.fillText(`✦ ${locChapter}`, cx + 20, cy + 21)

    const threatTint = THREAT_COLORS[loc.threat] || THREAT_COLORS.Normal
    const pillLabel = `${levelLabel} ${loc.level} · ${locThreat}`
    cctx.font = '600 10px "Outfit", "Inter", sans-serif'
    const pillW = cctx.measureText(pillLabel).width + 16
    const pillX = cx + cardW - 20 - pillW
    const pillY = cy + 12
    cctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 255, 255, 0.06)'
    cctx.beginPath()
    cctx.roundRect(pillX, pillY, pillW, 18, 9)
    cctx.fill()
    cctx.strokeStyle = isLight ? threatTint.light : threatTint.dark
    cctx.lineWidth = 0.95
    cctx.stroke()
    cctx.textAlign = 'center'
    cctx.fillStyle = isLight ? threatTint.light : threatTint.dark
    cctx.fillText(pillLabel, pillX + pillW * 0.5, pillY + 9.5)

    cctx.textAlign = 'left'
    cctx.textBaseline = 'alphabetic'
    const maxTitleW = cardW - 40
    let titleFontSize = 20
    cctx.font = `700 ${titleFontSize}px "Outfit", "Inter", sans-serif`
    while (titleFontSize > 14 && cctx.measureText(locName).width > maxTitleW) {
      titleFontSize -= 0.5
      cctx.font = `700 ${titleFontSize}px "Outfit", "Inter", sans-serif`
    }
    cctx.fillStyle = isLight ? '#1c1917' : '#ffffff'
    cctx.fillText(locName, cx + 20, cy + 45)

    cctx.fillStyle = isLight ? '#78350f' : 'rgba(253, 230, 138, 0.78)'
    cctx.font = '500 11px "Outfit", "Inter", sans-serif'
    cctx.fillText(locSubtitle, cx + 20, cy + 60, maxTitleW)

    const divY = cy + 68
    const divGrad = cctx.createLinearGradient(cx + 20, divY, cx + cardW - 20, divY)
    divGrad.addColorStop(0, 'rgba(212, 175, 55, 0.08)')
    divGrad.addColorStop(0.5, isLight ? 'rgba(180, 83, 9, 0.55)' : 'rgba(212, 175, 55, 0.65)')
    divGrad.addColorStop(1, 'rgba(212, 175, 55, 0.08)')
    cctx.strokeStyle = divGrad
    cctx.lineWidth = 1
    cctx.beginPath()
    cctx.moveTo(cx + 20, divY)
    cctx.lineTo(cx + cardW - 20, divY)
    cctx.stroke()

    cctx.textAlign = 'left'
    cctx.fillStyle = isLight ? '#451a03' : '#f3e7d3'
    cctx.font = '12px "Outfit", "Inter", sans-serif'
    const textEndY = this.drawWrappedText(cctx, {
      text: locDesc,
      x: cx + 20,
      y: cy + headerTopOffset + 4,
      maxWidth: cardW - 40,
      lineHeight: 16.5,
      paragraphSpacing: 6,
    })
    const boxRelY = textEndY - cy + 10

    if (!loc.locked) {
      const boxW = cardW - 36
      const boxX = cx + 18
      const boxY = cy + boxRelY
      cctx.fillStyle = isLight ? 'rgba(217, 119, 6, 0.12)' : 'rgba(245, 158, 11, 0.09)'
      cctx.beginPath()
      cctx.roundRect(boxX, boxY, boxW, boxH, 8)
      cctx.fill()
      cctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.38)' : 'rgba(245, 158, 11, 0.34)'
      cctx.lineWidth = 1
      cctx.stroke()

      cctx.fillStyle = isLight ? '#92400e' : '#fde047'
      cctx.font = '700 10.5px "Outfit", "Inter", sans-serif'
      cctx.fillText(`✦ ${mandateTitle}`, boxX + 12, boxY + 16)
      cctx.fillStyle = isLight ? '#292524' : '#e2e8f0'
      cctx.font = '500 11px "Outfit", "Inter", sans-serif'
      this.drawWrappedText(cctx, {
        text: locObjective,
        x: boxX + 12,
        y: boxY + 31,
        maxWidth: boxW - 24,
        lineHeight: 14.5,
        paragraphSpacing: 0,
      })
    } else {
      const sealW = cardW - 36
      const sealX = cx + 18
      const sealY = cy + boxRelY + 2
      cctx.fillStyle = isLight ? 'rgba(146, 64, 14, 0.10)' : 'rgba(180, 142, 82, 0.10)'
      cctx.beginPath()
      cctx.roundRect(sealX, sealY, sealW, footerH, 8)
      cctx.fill()
      cctx.strokeStyle = isLight ? 'rgba(146, 64, 14, 0.38)' : 'rgba(180, 142, 82, 0.40)'
      cctx.lineWidth = 1
      cctx.stroke()

      cctx.font = '600 11.5px "Outfit", "Inter", sans-serif'
      const msgW = Math.min(sealW - 44, cctx.measureText(sealedMsg).width)
      const startX = sealX + (sealW - (18 + msgW)) * 0.5
      drawMiniPadlockIcon(
        cctx,
        startX + 6,
        sealY + footerH * 0.5 + 0.5,
        0.9,
        isLight ? '#92400e' : '#e5c17b',
        isLight ? '#d97706' : '#785626',
      )
      cctx.textAlign = 'left'
      cctx.textBaseline = 'middle'
      cctx.fillStyle = isLight ? '#78350f' : '#e7d5b5'
      cctx.fillText(sealedMsg, startX + 18, sealY + footerH * 0.5 + 0.5, sealW - 42)
    }

    this.cachedCard = { canvas: off, key: cardKey, cardW, cardH, boxY: boxRelY, boxH, pad }
  }

  drawMissionIntelCard(
    ctx: CanvasRenderingContext2D,
    params: {
      loc: LocationNode
      prevCity: LocationNode | null
      w: number
      h: number
      isLight: boolean
      time: number
      hoveredCard: boolean
    },
  ): ActiveCardRect | null {
    const { loc, prevCity, w, h, isLight, time, hoveredCard } = params
    const dpr = getEffectiveDpr()
    const cardW = Math.round(Math.min(390, Math.max(296, Math.min(w * 0.285, w - 40))))
    const sealedMsg = loc.locked
      ? prevCity
        ? t('sealed_prerequisite').replace('{city}', getLocalizedLocName(prevCity))
        : t('locked')
      : ''
    const cardKey = [
      loc.id,
      loc.locked ? 1 : 0,
      cardW,
      dpr,
      isLight ? 1 : 0,
      getLocalizedLocName(loc),
      getLocalizedChapter(loc),
      getLocalizedDesc(loc),
      getLocalizedObjective(loc),
      getLocalizedSubtitle(loc),
      getLocalizedThreat(loc),
      t('defense_mandate'),
      t('level'),
      sealedMsg,
    ].join('|')

    if (!this.cachedCard || this.cachedCard.key !== cardKey) {
      this.buildCardCache(ctx, { loc, cardW, dpr, isLight, prevCity, cardKey })
    }

    const cc = this.cachedCard!
    const cardX = 20
    const cardY = Math.max(76, h - cc.cardH - 18)
    ctx.drawImage(
      cc.canvas,
      cardX - cc.pad,
      cardY - cc.pad,
      cardW + cc.pad * 2,
      cc.cardH + cc.pad * 2,
    )

    if (!loc.locked) {
      ctx.save()
      const btnW = cardW - 36
      const btnH = 38
      const btnX = cardX + 18
      const btnY = cardY + cc.boxY + cc.boxH + 12
      const pulse = Math.sin(time * 3.5) * 0.25 + 0.75

      const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH)
      if (isLight) {
        btnGrad.addColorStop(0, hoveredCard ? '#f59e0b' : '#d97706')
        btnGrad.addColorStop(1, hoveredCard ? '#b45309' : '#92400e')
      } else {
        btnGrad.addColorStop(
          0,
          hoveredCard ? 'rgba(217, 119, 6, 0.85)' : `rgba(180, 83, 9, ${0.42 + pulse * 0.14})`,
        )
        btnGrad.addColorStop(
          1,
          hoveredCard ? 'rgba(120, 53, 15, 0.92)' : `rgba(92, 38, 8, ${0.52 + pulse * 0.14})`,
        )
      }
      ctx.fillStyle = btnGrad
      ctx.beginPath()
      ctx.roundRect(btnX, btnY, btnW, btnH, 8)
      ctx.fill()

      ctx.strokeStyle = isLight
        ? `rgba(180, 83, 9, ${hoveredCard ? 0.34 : 0.18 * pulse})`
        : hoveredCard
          ? 'rgba(253, 224, 71, 0.42)'
          : `rgba(212, 175, 55, ${0.28 * pulse})`
      ctx.lineWidth = hoveredCard ? 6.5 : 4.2
      ctx.stroke()

      ctx.strokeStyle = isLight
        ? hoveredCard
          ? '#78350f'
          : '#92400e'
        : hoveredCard
          ? '#fef08a'
          : '#e5be53'
      ctx.lineWidth = hoveredCard ? 1.9 : 1.4
      ctx.stroke()

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = isLight ? '#ffffff' : hoveredCard ? '#ffffff' : '#fef08a'
      ctx.font = '700 13.5px "Outfit", "Inter", sans-serif'
      ctx.fillText(t('commence_defense'), btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5)
      ctx.restore()
    }

    return loc.locked ? null : { x: cardX, y: cardY, w: cardW, h: cc.cardH, loc }
  }

  private getWrappedParagraphs(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
  ): string[][] {
    const quantizedWidth = Math.round(maxWidth * 2) * 0.5
    const cacheKey = `${ctx.font}|${quantizedWidth}|${text}`
    const cached = this.wrapCache.get(cacheKey)
    if (cached) {
      return cached
    }

    const paragraphs = text.split('\n\n')
    const result: string[][] = []
    for (const para of paragraphs) {
      const words = para.replace(/\n/g, ' ').split(/\s+/)
      const lines: string[] = []
      let line = ''
      for (const word of words) {
        if (!word) {
          continue
        }
        const testLine = line ? `${line} ${word}` : word
        if (line && ctx.measureText(testLine).width > quantizedWidth) {
          lines.push(line)
          line = word
        } else {
          line = testLine
        }
      }
      if (line) {
        lines.push(line)
      }
      result.push(lines)
    }

    if (this.wrapCache.size > 64) {
      this.wrapCache.clear()
    }
    this.wrapCache.set(cacheKey, result)
    return result
  }

  measureWrappedTextHeight(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    lineHeight: number,
    paragraphSpacing = 6,
  ): number {
    const wrapped = this.getWrappedParagraphs(ctx, text, maxWidth)
    let totalH = 0
    for (let p = 0; p < wrapped.length; p++) {
      totalH += wrapped[p].length * lineHeight
      if (p < wrapped.length - 1) {
        totalH += paragraphSpacing
      }
    }
    return totalH
  }

  drawWrappedText(ctx: CanvasRenderingContext2D, params: WrappedTextDrawParams): number {
    const { text, x, y, maxWidth, lineHeight, paragraphSpacing = 8 } = params
    const wrapped = this.getWrappedParagraphs(ctx, text, maxWidth)
    let currY = y
    for (let p = 0; p < wrapped.length; p++) {
      for (const line of wrapped[p]) {
        ctx.fillText(line, x, currY)
        currY += lineHeight
      }
      if (p < wrapped.length - 1) {
        currY += paragraphSpacing
      }
    }
    return currY
  }
}
