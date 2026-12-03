import type { LocationNode } from '@/data/locations'

import type { MapCamera } from './map-camera'
import { getSoftGlowSprite, type MapEffectsRenderer } from './map-effects'
import type { MapNodeSpriteRenderer } from './node-sprites'
import { drawCampaignRoute, type NamePlaqueRenderer } from './route-and-plaque'
import type { BurstParticle, MapRipple, WorldLandmark } from './types'

export interface MapWorldOverlayParams {
  w: number
  h: number
  time: number
  dt: number
  isLight: boolean
  camera: MapCamera
  bounds: { dx: number; dy: number; dw: number; dh: number }
  pointerInside: boolean
  pointerScreenX: number
  pointerScreenY: number
  hoveredCard: boolean
  hoveredZoomBtn: string | null
  hoveredBannerPipIdx: number
  landmarks: WorldLandmark[]
  ripples: MapRipple[]
  burstParticles: BurstParticle[]
  locations: LocationNode[]
  hoveredCity: LocationNode | null
  frontierCity: LocationNode | null
  prerequisiteHighlightId: string | null
  prerequisiteHighlightTimer: number
  effects: MapEffectsRenderer
  nodeSprites: MapNodeSpriteRenderer
  plaques: NamePlaqueRenderer
}

export function drawMapWorldOverlays(
  ctx: CanvasRenderingContext2D,
  p: MapWorldOverlayParams,
): void {
  const { w, h, time, dt, isLight, camera, bounds } = p
  const cam = camera.getCameraOffset()
  const cx = w * 0.5
  const cy = h * 0.5

  ctx.save()
  ctx.translate(cx + cam.panX, cy + cam.panY)
  ctx.scale(cam.zoom, cam.zoom)
  ctx.translate(-cx, -cy)

  if (
    !isLight &&
    p.pointerInside &&
    !p.hoveredCard &&
    !p.hoveredZoomBtn &&
    p.hoveredBannerPipIdx < 0
  ) {
    const gateSprite = getSoftGlowSprite(
      'gate',
      'rgba(251, 191, 36, 1)',
      'rgba(217, 119, 6, 0.34)',
      0.55,
    )
    const worldCursor = camera.screenToWorld(p.pointerScreenX, p.pointerScreenY, w, h)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 0.08
    ctx.drawImage(gateSprite, worldCursor.x - 110, worldCursor.y - 110, 220, 220)
    ctx.restore()
  }

  p.effects.drawLandmarkIndicators(ctx, {
    camera,
    landmarks: p.landmarks,
    w,
    h,
    time,
    isLight,
  })
  p.effects.drawRipples(ctx, p.ripples, bounds, dt)
  p.effects.drawBurstParticles(ctx, p.burstParticles, bounds, dt)
  drawCampaignRoute(ctx, {
    camera,
    locations: p.locations,
    hoveredCity: p.hoveredCity,
    w,
    h,
    time,
    isLight,
  })

  for (const loc of p.locations) {
    const shakeOffset = loc.shake && loc.shake > 0 ? Math.sin(loc.shake * 3) * (loc.shake * 0.4) : 0
    if (loc.shake && loc.shake > 0) {
      loc.shake -= 1
    }
    const pos = camera.getNodeScreenPos(loc, w, h)
    const lx = pos.x + shakeOffset
    const ly = pos.y
    loc.hover = Math.max(0, Math.min(1, loc.hover + (p.hoveredCity === loc ? 1 : -1) * 0.15))

    if (p.prerequisiteHighlightId === loc.id && p.prerequisiteHighlightTimer > 0) {
      const pAlpha = Math.min(1, p.prerequisiteHighlightTimer) * (Math.sin(time * 9) * 0.25 + 0.75)
      ctx.save()
      ctx.beginPath()
      ctx.arc(lx, ly, loc.radius + 14 + Math.sin(time * 7) * 4, 0, Math.PI * 2)
      ctx.strokeStyle = isLight
        ? `rgba(217, 119, 6, ${0.85 * pAlpha})`
        : `rgba(253, 224, 71, ${0.9 * pAlpha})`
      ctx.lineWidth = 3.2
      ctx.stroke()
      ctx.restore()
    }

    p.nodeSprites.drawGroundedPedestal(ctx, { lx, ly, r: loc.radius, loc, time, isLight })
    p.nodeSprites.drawElevatedCrest(ctx, {
      lx,
      ly,
      r: loc.radius,
      loc,
      time,
      isLight,
      isFrontier: p.frontierCity?.id === loc.id,
    })
    p.plaques.drawNamePlaque(ctx, { lx, ly, loc, isLight, canvasW: w, canvasH: h })
  }

  ctx.restore()
}
