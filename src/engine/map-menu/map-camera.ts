import type { LocationNode } from '@/data/locations'
import { WATER_LINES_2D } from '@/engine/world3d/layout'

export class MapCamera {
  camZoom = 1
  targetZoom = 1
  camPanX = 0
  camPanY = 0
  targetPanX = 0
  targetPanY = 0
  parallaxX = 0
  parallaxY = 0

  getMapTransform(w: number, h: number): { dx: number; dy: number; dw: number; dh: number } {
    const imgRatio = 1376 / 768
    const canvasRatio = w / h
    let dw = w
    let dh = h
    let dx = 0
    let dy = 0

    if (canvasRatio > imgRatio) {
      dh = w / imgRatio
      dy = (h - dh) / 2
    } else {
      dw = h * imgRatio
      dx = (w - dw) / 2
    }
    return { dx, dy, dw, dh }
  }

  projectMapPoint(px: number, py: number, w: number, h: number): { x: number; y: number } {
    const { dx, dy, dw, dh } = this.getMapTransform(w, h)
    return { x: dx + px * dw, y: dy + py * dh }
  }

  getNodeScreenPos(loc: LocationNode, w: number, h: number): { x: number; y: number } {
    const raw = this.projectMapPoint(loc.px, loc.py, w, h)
    const padX = Math.max(56, loc.radius + 20)
    const padTop = Math.max(84, loc.radius + 38)
    const padBottom = Math.max(68, loc.radius + 32)
    return {
      x: Math.max(padX, Math.min(w - padX, raw.x)),
      y: Math.max(padTop, Math.min(h - padBottom, raw.y)),
    }
  }

  getCameraOffset(): { zoom: number; panX: number; panY: number } {
    const parallaxFactor = Math.max(0, 1 - (this.camZoom - 1) * 3.5)
    return {
      zoom: this.camZoom,
      panX: this.camPanX + this.parallaxX * parallaxFactor,
      panY: this.camPanY + this.parallaxY * parallaxFactor,
    }
  }

  screenToWorld(sx: number, sy: number, w: number, h: number): { x: number; y: number } {
    const { zoom, panX, panY } = this.getCameraOffset()
    const cx = w * 0.5
    const cy = h * 0.5
    return {
      x: cx + (sx - cx - panX) / zoom,
      y: cy + (sy - cy - panY) / zoom,
    }
  }

  worldToScreen(wx: number, wy: number, w: number, h: number): { x: number; y: number } {
    const { zoom, panX, panY } = this.getCameraOffset()
    const cx = w * 0.5
    const cy = h * 0.5
    return {
      x: cx + panX + (wx - cx) * zoom,
      y: cy + panY + (wy - cy) * zoom,
    }
  }

  screenToMapNorm(sx: number, sy: number, w: number, h: number): { px: number; py: number } {
    const world = this.screenToWorld(sx, sy, w, h)
    const { dx, dy, dw, dh } = this.getMapTransform(w, h)
    return {
      px: (world.x - dx) / dw,
      py: (world.y - dy) / dh,
    }
  }

  clampTargetPan(w: number, h: number): void {
    const { dw, dh } = this.getMapTransform(w, h)
    const maxPanX = Math.max(0, dw * 0.5 * this.targetZoom - w * 0.5)
    const maxPanY = Math.max(0, dh * 0.5 * this.targetZoom - h * 0.5)
    this.targetPanX = Math.max(-maxPanX, Math.min(maxPanX, this.targetPanX))
    this.targetPanY = Math.max(-maxPanY, Math.min(maxPanY, this.targetPanY))
  }

  zoomAtPoint(
    newZoom: number,
    pivotScreenX: number,
    pivotScreenY: number,
    w: number,
    h: number,
  ): void {
    const clampedZoom = Math.max(1, Math.min(2.2, newZoom))
    const cx = w * 0.5
    const cy = h * 0.5
    const wx = cx + (pivotScreenX - cx - this.targetPanX) / this.targetZoom
    const wy = cy + (pivotScreenY - cy - this.targetPanY) / this.targetZoom
    this.targetZoom = clampedZoom
    this.targetPanX = pivotScreenX - cx - (wx - cx) * clampedZoom
    this.targetPanY = pivotScreenY - cy - (wy - cy) * clampedZoom
    this.clampTargetPan(w, h)
  }

  reset(snap = false): void {
    this.targetZoom = 1
    this.targetPanX = 0
    this.targetPanY = 0
    if (snap) {
      this.camZoom = 1
      this.camPanX = 0
      this.camPanY = 0
    }
  }

  focusOnLocation(loc: LocationNode, w: number, h: number, zoomLevel = 1.48): void {
    const pos = this.getNodeScreenPos(loc, w, h)
    const cx = w * 0.5
    const cy = h * 0.5
    this.targetZoom = Math.max(1, Math.min(2.2, zoomLevel))
    const desiredScreenX = w * 0.56
    const desiredScreenY = h * 0.48
    this.targetPanX = desiredScreenX - cx - (pos.x - cx) * this.targetZoom
    this.targetPanY = desiredScreenY - cy - (pos.y - cy) * this.targetZoom
    this.clampTargetPan(w, h)
  }

  step(
    dt: number,
    pointerInside: boolean,
    pointerScreenX: number,
    pointerScreenY: number,
    w: number,
    h: number,
  ): void {
    const camLerp = 1 - Math.exp(-dt * 11)
    this.camZoom += (this.targetZoom - this.camZoom) * camLerp
    if (Math.abs(this.targetZoom - this.camZoom) < 0.0008) {
      this.camZoom = this.targetZoom
    }
    this.camPanX += (this.targetPanX - this.camPanX) * camLerp
    this.camPanY += (this.targetPanY - this.camPanY) * camLerp
    if (Math.abs(this.targetPanX - this.camPanX) < 0.15) {
      this.camPanX = this.targetPanX
    }
    if (Math.abs(this.targetPanY - this.camPanY) < 0.15) {
      this.camPanY = this.targetPanY
    }

    const targetParX = pointerInside && w > 0 ? (0.5 - pointerScreenX / w) * 10 : 0
    const targetParY = pointerInside && h > 0 ? (0.5 - pointerScreenY / h) * 8 : 0
    const parLerp = 1 - Math.exp(-dt * 4.5)
    this.parallaxX += (targetParX - this.parallaxX) * parLerp
    this.parallaxY += (targetParY - this.parallaxY) * parLerp
  }
}

export function distToPolyline(
  px: number,
  py: number,
  points: ReadonlyArray<[number, number]>,
): number {
  let best = Infinity
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i]
    const [x2, y2] = points[i + 1]
    const dx = x2 - x1
    const dy = y2 - y1
    const lenSq = dx * dx + dy * dy
    const proj = lenSq > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq)) : 0
    const cx = x1 + proj * dx
    const cy = y1 + proj * dy
    const d = Math.hypot(px - cx, py - cy)
    if (d < best) {
      best = d
    }
  }
  return best
}

export function isPointOnWater(px: number, py: number): boolean {
  return (
    distToPolyline(px, py, WATER_LINES_2D[0]) < 0.026 ||
    distToPolyline(px, py, WATER_LINES_2D[1]) < 0.016
  )
}
