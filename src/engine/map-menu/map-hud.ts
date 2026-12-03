import { getEffectiveDpr } from '@/config'
import { t } from '@/i18n'

import { MapMissionCardRenderer } from './map-mission-card'
import type { ActiveCardRect, BannerPipHit, LocationNode, ZoomControlRects } from './types'

export class MapHudRenderer {
  private missionCard = new MapMissionCardRenderer()
  private cachedBanner: {
    canvas: HTMLCanvasElement
    key: string
    x: number
    y: number
    w: number
    h: number
    pad: number
  } | null = null

  clearCaches(): void {
    this.cachedBanner = null
    this.missionCard.clearCache()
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
    return this.missionCard.drawMissionIntelCard(ctx, params)
  }

  drawMapControls(
    ctx: CanvasRenderingContext2D,
    params: {
      w: number
      h: number
      isLight: boolean
      camZoom: number
      targetZoom: number
      hoveredZoomBtn: 'out' | 'reset' | 'in' | null
    },
  ): ZoomControlRects {
    const { w, h, isLight, camZoom, targetZoom, hoveredZoomBtn } = params
    const barW = 132
    const barH = 34
    const bx = w - barW - 18
    const by = h - barH - 18
    const btnW = 34
    const resetW = barW - btnW * 2

    const rects: ZoomControlRects = {
      bar: { x: bx, y: by, w: barW, h: barH },
      out: { x: bx, y: by, w: btnW, h: barH },
      reset: { x: bx + btnW, y: by, w: resetW, h: barH },
      in: { x: bx + btnW + resetW, y: by, w: btnW, h: barH },
    }

    const zoomPct = `${Math.round(camZoom * 100)}%`
    const canZoomOut = targetZoom > 1.02
    const canZoomIn = targetZoom < 2.18

    ctx.save()
    ctx.fillStyle = isLight ? 'rgba(255, 253, 246, 0.95)' : 'rgba(18, 13, 10, 0.94)'
    ctx.beginPath()
    ctx.roundRect(bx, by, barW, barH, 10)
    ctx.fill()
    ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.62)' : 'rgba(212, 175, 55, 0.65)'
    ctx.lineWidth = 1.4
    ctx.stroke()

    if (hoveredZoomBtn) {
      const hr = rects[hoveredZoomBtn]
      const active =
        (hoveredZoomBtn === 'out' && canZoomOut) ||
        (hoveredZoomBtn === 'reset' && canZoomOut) ||
        (hoveredZoomBtn === 'in' && canZoomIn)
      if (active) {
        ctx.fillStyle = isLight ? 'rgba(217, 119, 6, 0.16)' : 'rgba(251, 191, 36, 0.16)'
        ctx.beginPath()
        ctx.roundRect(hr.x + 2, hr.y + 2, hr.w - 4, hr.h - 4, 7)
        ctx.fill()
      }
    }

    ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.25)' : 'rgba(212, 175, 55, 0.25)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(bx + btnW, by + 6)
    ctx.lineTo(bx + btnW, by + barH - 6)
    ctx.moveTo(bx + btnW + resetW, by + 6)
    ctx.lineTo(bx + btnW + resetW, by + barH - 6)
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.font = '700 16px "Outfit", sans-serif'
    ctx.fillStyle = canZoomOut
      ? isLight
        ? '#78350f'
        : '#fef08a'
      : isLight
        ? 'rgba(120, 53, 15, 0.32)'
        : 'rgba(214, 182, 124, 0.32)'
    ctx.fillText('−', bx + btnW * 0.5, by + barH * 0.5)

    ctx.font = '600 11.5px "Outfit", sans-serif'
    ctx.fillStyle = canZoomOut ? (isLight ? '#92400e' : '#fde68a') : isLight ? '#57361a' : '#d6b67c'
    ctx.fillText(zoomPct, bx + btnW + resetW * 0.5, by + barH * 0.5 + 0.5)

    ctx.font = '700 16px "Outfit", sans-serif'
    ctx.fillStyle = canZoomIn
      ? isLight
        ? '#78350f'
        : '#fef08a'
      : isLight
        ? 'rgba(120, 53, 15, 0.32)'
        : 'rgba(214, 182, 124, 0.32)'
    ctx.fillText('+', bx + btnW + resetW + btnW * 0.5, by + barH * 0.5)
    ctx.restore()

    return rects
  }

  drawRealmBanner(
    ctx: CanvasRenderingContext2D,
    params: {
      w: number
      isLight: boolean
      returnBtnClearance: number
      locations: LocationNode[]
      hoveredBannerPipIdx: number
      inspectedCity: LocationNode | null
    },
  ): BannerPipHit[] {
    const { w, isLight, returnBtnClearance, locations, hoveredBannerPipIdx, inspectedCity } = params
    const dpr = getEffectiveDpr()
    const realmSub = t('realm_svartalfheim')
    const worldTitle = t('world_svartalfheim')
    const totalCount = locations.length
    const unlockedCount = locations.filter((l) => !l.locked).length
    const progressLabel = t('strongholds_unsealed')
      .replace('{unlocked}', String(unlockedCount))
      .replace('{total}', String(totalCount))
    const key = `${w}|${dpr}|${isLight ? 1 : 0}|${returnBtnClearance}|${realmSub}|${worldTitle}|${progressLabel}`

    if (!this.cachedBanner || this.cachedBanner.key !== key) {
      const leftSafe = returnBtnClearance
      const rightSafe = Math.max(leftSafe + 280, w - 144)
      const bannerW = Math.min(500, Math.max(280, Math.min(rightSafe - leftSafe, w - 340)))
      const bannerH = 52
      let bannerX = (w - bannerW) / 2
      if (bannerX < leftSafe) {
        bannerX = leftSafe
      }
      if (bannerX + bannerW > rightSafe) {
        bannerX = Math.max(leftSafe, rightSafe - bannerW)
      }
      const bannerY = 14
      const pad = 22

      const off = document.createElement('canvas')
      off.width = Math.max(1, Math.ceil((bannerW + pad * 2) * dpr))
      off.height = Math.max(1, Math.ceil((bannerH + pad * 2) * dpr))
      const bctx = off.getContext('2d')!
      bctx.scale(dpr, dpr)

      const bx = pad
      const by = pad
      bctx.shadowColor = isLight ? 'rgba(120, 53, 15, 0.24)' : 'rgba(0, 0, 0, 0.82)'
      bctx.shadowBlur = 16
      bctx.shadowOffsetY = 4
      const slabGrad = bctx.createLinearGradient(bx, by, bx, by + bannerH)
      if (isLight) {
        slabGrad.addColorStop(0, 'rgba(255, 254, 248, 0.97)')
        slabGrad.addColorStop(1, 'rgba(254, 243, 199, 0.96)')
      } else {
        slabGrad.addColorStop(0, 'rgba(28, 21, 16, 0.96)')
        slabGrad.addColorStop(1, 'rgba(14, 10, 8, 0.97)')
      }
      bctx.fillStyle = slabGrad
      bctx.beginPath()
      bctx.roundRect(bx, by, bannerW, bannerH, 12)
      bctx.fill()
      bctx.shadowBlur = 0
      bctx.shadowOffsetY = 0

      bctx.strokeStyle = isLight ? '#b45309' : '#d4af37'
      bctx.lineWidth = 1.6
      bctx.stroke()

      bctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.24)' : 'rgba(253, 224, 71, 0.20)'
      bctx.lineWidth = 0.9
      bctx.beginPath()
      bctx.roundRect(bx + 3.5, by + 3.5, bannerW - 7, bannerH - 7, 9)
      bctx.stroke()

      bctx.fillStyle = isLight ? '#b45309' : '#f59e0b'
      for (const rx of [bx + 9, bx + bannerW - 9]) {
        for (const ry of [by + 9, by + bannerH - 9]) {
          bctx.beginPath()
          bctx.arc(rx, ry, 1.5, 0, Math.PI * 2)
          bctx.fill()
        }
      }

      const showProgress = bannerW >= 360
      const titleAreaX = showProgress ? bx + 20 : bx + bannerW * 0.5
      const titleMaxW = showProgress ? bannerW * 0.54 : bannerW - 36
      bctx.textAlign = showProgress ? 'left' : 'center'
      bctx.textBaseline = 'middle'
      bctx.fillStyle = isLight ? '#1c1917' : '#fef08a'
      bctx.font = '700 17px "Outfit", "Inter", sans-serif'
      bctx.fillText(worldTitle, titleAreaX, by + 20, titleMaxW)

      bctx.fillStyle = isLight ? '#92400e' : '#d6b67c'
      bctx.font = '600 11px "Outfit", "Inter", sans-serif'
      bctx.fillText(realmSub, titleAreaX, by + 37, titleMaxW)

      if (showProgress) {
        const rightEdge = bx + bannerW - 20
        bctx.textAlign = 'right'
        bctx.fillStyle = isLight ? '#78350f' : '#fde68a'
        bctx.font = '600 11px "Outfit", "Inter", sans-serif'
        bctx.fillText(progressLabel, rightEdge, by + 19, bannerW * 0.4)

        const pipSpacing = 12
        const pipStartX = rightEdge - (totalCount - 1) * pipSpacing - 4
        const pipY = by + 36
        for (let p = 0; p < totalCount; p++) {
          const px = pipStartX + p * pipSpacing
          const isLit = p < unlockedCount
          bctx.beginPath()
          bctx.arc(px, pipY, isLit ? 3.4 : 2.6, 0, Math.PI * 2)
          bctx.fillStyle = isLit
            ? isLight
              ? '#d97706'
              : '#fbbf24'
            : isLight
              ? 'rgba(120, 53, 15, 0.22)'
              : 'rgba(214, 182, 124, 0.22)'
          bctx.fill()
          bctx.strokeStyle = isLit
            ? isLight
              ? '#78350f'
              : '#fef08a'
            : isLight
              ? 'rgba(120, 53, 15, 0.45)'
              : 'rgba(214, 182, 124, 0.42)'
          bctx.lineWidth = isLit ? 1 : 0.9
          bctx.stroke()
        }
      }

      this.cachedBanner = {
        canvas: off,
        key,
        x: bannerX - pad,
        y: bannerY - pad,
        w: bannerW + pad * 2,
        h: bannerH + pad * 2,
        pad,
      }
    }

    const cb = this.cachedBanner
    ctx.drawImage(cb.canvas, cb.x, cb.y, cb.w, cb.h)

    const bannerX = cb.x + cb.pad
    const bannerY = cb.y + cb.pad
    const bannerW = cb.w - cb.pad * 2
    const hits: BannerPipHit[] = []
    if (bannerW >= 360) {
      const rightEdge = bannerX + bannerW - 20
      const pipSpacing = 12
      const pipStartX = rightEdge - (totalCount - 1) * pipSpacing - 4
      const pipY = bannerY + 36
      for (let p = 0; p < totalCount; p++) {
        const loc = locations[p]
        if (!loc) {
          continue
        }
        const px = pipStartX + p * pipSpacing
        hits.push({ x: px, y: pipY, r: 5.5, loc })
        if (hoveredBannerPipIdx === p || inspectedCity === loc) {
          ctx.save()
          ctx.beginPath()
          ctx.arc(px, pipY, 6, 0, Math.PI * 2)
          ctx.strokeStyle = isLight ? '#b45309' : '#fef08a'
          ctx.lineWidth = 1.4
          ctx.stroke()
          ctx.restore()
        }
      }
    }
    return hits
  }
}
