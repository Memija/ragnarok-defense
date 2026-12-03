import type { LocationNode } from '@/data/locations'
import { SoundManager } from '@/engine/audio'

import { isPointOnWater, type MapCamera } from './map-camera'
import type { ActiveCardRect, BannerPipHit, WorldLandmark, ZoomControlRects } from './types'

export interface MapInputHost {
  canvas: HTMLCanvasElement
  camera: MapCamera
  locations: LocationNode[]
  landmarks: WorldLandmark[]
  hoveredCity: LocationNode | null
  lastHoveredCityId: string | null
  hoveredCard: boolean
  activeCardRect: ActiveCardRect | null
  hoveredReturn: boolean
  hoveredLandmark: WorldLandmark | null
  hoveredBannerPipIdx: number
  bannerPipHits: BannerPipHit[]
  hoveredZoomBtn: 'out' | 'reset' | 'in' | null
  zoomControlRects: ZoomControlRects | null
  inspectedCity: LocationNode | null
  pointerScreenX: number
  pointerScreenY: number
  pointerInside: boolean
  onSelectCity: (city: string) => void
  onReturn: (() => void) | null
  onThemeChanged: () => void
  updateReturnBtnClearance: () => void
  getPrerequisiteCity: (loc: LocationNode) => LocationNode | null
  highlightPrerequisite: (loc: LocationNode) => void
  triggerLandmark: (lm: WorldLandmark) => void
  spawnRipple: (px: number, py: number, color: string, maxRadius?: number, rings?: number) => void
  spawnBurst: (
    px: number,
    py: number,
    count: number,
    colors: string[],
    opts?: { speedScale?: number; upwardBias?: number; glow?: boolean },
  ) => void
}

export class MapInputController {
  private isDragging = false
  private dragMoved = false
  private suppressNextClick = false
  private dragStartX = 0
  private dragStartY = 0
  private dragOriginPanX = 0
  private dragOriginPanY = 0
  private host: MapInputHost

  constructor(host: MapInputHost) {
    this.host = host
  }

  bind(): void {
    const c = this.host.canvas
    c.addEventListener('mousemove', this.onMouseMove)
    c.addEventListener('mousedown', this.onMouseDown)
    c.addEventListener('wheel', this.onWheel, { passive: false })
    c.addEventListener('dblclick', this.onDoubleClick)
    c.addEventListener('click', this.onClick)
    c.addEventListener('mouseleave', this.onMouseLeave)
    window.addEventListener('mousemove', this.onWindowMouseMove)
    window.addEventListener('mouseup', this.onWindowMouseUp)
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('resize', this.host.updateReturnBtnClearance)
    window.addEventListener('languagechange', this.host.updateReturnBtnClearance)
    window.addEventListener('ragnarok-theme-changed', this.host.onThemeChanged)
  }

  unbind(): void {
    const c = this.host.canvas
    c.removeEventListener('mousemove', this.onMouseMove)
    c.removeEventListener('mousedown', this.onMouseDown)
    c.removeEventListener('wheel', this.onWheel)
    c.removeEventListener('dblclick', this.onDoubleClick)
    c.removeEventListener('click', this.onClick)
    c.removeEventListener('mouseleave', this.onMouseLeave)
    window.removeEventListener('mousemove', this.onWindowMouseMove)
    window.removeEventListener('mouseup', this.onWindowMouseUp)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('resize', this.host.updateReturnBtnClearance)
    window.removeEventListener('languagechange', this.host.updateReturnBtnClearance)
    window.removeEventListener('ragnarok-theme-changed', this.host.onThemeChanged)
  }

  onKeyDown = (e: KeyboardEvent): void => {
    for (const id of ['foreign-worlds-modal', 'settings-modal', 'defender-modal']) {
      const el = document.getElementById(id)
      if (el && !el.classList.contains('hidden')) {
        return
      }
    }
    const h = this.host
    const w = h.canvas.clientWidth
    const ch = h.canvas.clientHeight
    if (e.key === 'Escape') {
      if (
        h.camera.targetZoom > 1.04 ||
        Math.abs(h.camera.targetPanX) > 4 ||
        Math.abs(h.camera.targetPanY) > 4
      ) {
        SoundManager.getInstance().playClick()
        h.camera.reset()
        h.inspectedCity = null
        return
      }
      if (h.onReturn) {
        SoundManager.getInstance().playClick()
        h.onReturn()
      }
      return
    }
    if (w <= 0 || ch <= 0) {
      return
    }
    if (e.key === '+' || e.key === '=') {
      h.camera.zoomAtPoint(h.camera.targetZoom + 0.3, w * 0.5, ch * 0.5, w, ch)
    } else if (e.key === '-' || e.key === '_') {
      h.camera.zoomAtPoint(h.camera.targetZoom - 0.3, w * 0.5, ch * 0.5, w, ch)
    } else if (e.key === '0' || e.key === 'r' || e.key === 'R') {
      h.camera.reset()
      h.inspectedCity = null
    } else if (h.camera.targetZoom > 1.02) {
      const step = 75
      if (e.key === 'ArrowLeft') {
        h.camera.targetPanX += step
        h.camera.clampTargetPan(w, ch)
      } else if (e.key === 'ArrowRight') {
        h.camera.targetPanX -= step
        h.camera.clampTargetPan(w, ch)
      } else if (e.key === 'ArrowUp') {
        h.camera.targetPanY += step
        h.camera.clampTargetPan(w, ch)
      } else if (e.key === 'ArrowDown') {
        h.camera.targetPanY -= step
        h.camera.clampTargetPan(w, ch)
      }
    }
  }

  onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    const h = this.host
    const w = h.canvas.clientWidth
    const ch = h.canvas.clientHeight
    if (w <= 0 || ch <= 0) {
      return
    }
    const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16
    h.camera.zoomAtPoint(h.camera.targetZoom * factor, e.offsetX, e.offsetY, w, ch)
    if (h.camera.targetZoom <= 1.01) {
      h.inspectedCity = null
    }
  }

  onMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0) {
      return
    }
    const h = this.host
    const mx = e.offsetX
    const my = e.offsetY
    if (h.zoomControlRects) {
      const b = h.zoomControlRects.bar
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        return
      }
    }
    if (h.activeCardRect && !h.activeCardRect.loc.locked) {
      const c = h.activeCardRect
      if (mx >= c.x && mx <= c.x + c.w && my >= c.y && my <= c.y + c.h) {
        return
      }
    }
    this.isDragging = true
    this.dragMoved = false
    this.dragStartX = e.clientX
    this.dragStartY = e.clientY
    this.dragOriginPanX = h.camera.targetPanX
    this.dragOriginPanY = h.camera.targetPanY
  }

  onWindowMouseMove = (e: MouseEvent): void => {
    if (!this.isDragging) {
      return
    }
    const dx = e.clientX - this.dragStartX
    const dy = e.clientY - this.dragStartY
    if (!this.dragMoved && Math.hypot(dx, dy) > 5) {
      this.dragMoved = true
      this.host.canvas.style.cursor = 'grabbing'
    }
    if (this.dragMoved) {
      const w = this.host.canvas.clientWidth
      const ch = this.host.canvas.clientHeight
      if (w > 0 && ch > 0) {
        this.host.camera.targetPanX = this.dragOriginPanX + dx
        this.host.camera.targetPanY = this.dragOriginPanY + dy
        this.host.camera.clampTargetPan(w, ch)
      }
    }
  }

  onWindowMouseUp = (): void => {
    if (!this.isDragging) {
      return
    }
    if (this.dragMoved) {
      this.suppressNextClick = true
      setTimeout(() => {
        this.suppressNextClick = false
      }, 40)
    }
    this.isDragging = false
    this.dragMoved = false
  }

  onDoubleClick = (e: MouseEvent): void => {
    const h = this.host
    const w = h.canvas.clientWidth
    const ch = h.canvas.clientHeight
    if (
      w <= 0 ||
      ch <= 0 ||
      h.hoveredCity ||
      h.hoveredCard ||
      h.hoveredZoomBtn ||
      h.hoveredBannerPipIdx >= 0
    ) {
      return
    }
    SoundManager.getInstance().playClick()
    if (h.camera.targetZoom < 1.35) {
      h.camera.zoomAtPoint(1.65, e.offsetX, e.offsetY, w, ch)
    } else {
      h.camera.reset()
      h.inspectedCity = null
    }
  }

  onMouseLeave = (): void => {
    const h = this.host
    h.hoveredCity = null
    h.hoveredCard = false
    h.hoveredReturn = false
    h.hoveredLandmark = null
    h.hoveredBannerPipIdx = -1
    h.hoveredZoomBtn = null
    h.pointerInside = false
    h.lastHoveredCityId = null
    if (!this.isDragging) {
      h.canvas.style.cursor = 'default'
    }
  }

  private hitTestScreenHUD(mx: number, my: number): boolean {
    const h = this.host
    h.hoveredZoomBtn = null
    h.hoveredBannerPipIdx = -1

    if (h.zoomControlRects) {
      const { out, reset, in: zin } = h.zoomControlRects
      if (mx >= out.x && mx <= out.x + out.w && my >= out.y && my <= out.y + out.h) {
        h.hoveredZoomBtn = 'out'
        h.canvas.style.cursor = h.camera.targetZoom > 1.02 ? 'pointer' : 'default'
        return true
      }
      if (mx >= reset.x && mx <= reset.x + reset.w && my >= reset.y && my <= reset.y + reset.h) {
        h.hoveredZoomBtn = 'reset'
        h.canvas.style.cursor = h.camera.targetZoom > 1.02 ? 'pointer' : 'default'
        return true
      }
      if (mx >= zin.x && mx <= zin.x + zin.w && my >= zin.y && my <= zin.y + zin.h) {
        h.hoveredZoomBtn = 'in'
        h.canvas.style.cursor = h.camera.targetZoom < 2.18 ? 'pointer' : 'default'
        return true
      }
    }

    for (let i = 0; i < h.bannerPipHits.length; i++) {
      const pip = h.bannerPipHits[i]
      if (Math.hypot(mx - pip.x, my - pip.y) <= pip.r + 4) {
        h.hoveredBannerPipIdx = i
        h.canvas.style.cursor = 'pointer'
        return true
      }
    }

    if (h.activeCardRect && !h.activeCardRect.loc.locked) {
      const { x, y, w: cw, h: ch } = h.activeCardRect
      if (mx >= x && mx <= x + cw && my >= y && my <= y + ch) {
        h.hoveredCard = true
        h.canvas.style.cursor = 'pointer'
        return true
      }
    }
    return false
  }

  private findCityAtWorldPoint(wx: number, wy: number, w: number, ch: number): LocationNode | null {
    for (const loc of this.host.locations) {
      if (loc.locked) {
        continue
      }
      const pos = this.host.camera.getNodeScreenPos(loc, w, ch)
      if (Math.hypot(wx - pos.x, wy - pos.y) < loc.radius * 1.55) {
        return loc
      }
    }
    for (const loc of this.host.locations) {
      if (!loc.locked) {
        continue
      }
      const pos = this.host.camera.getNodeScreenPos(loc, w, ch)
      if (Math.hypot(wx - pos.x, wy - pos.y) < loc.radius * 1.45) {
        return loc
      }
    }
    return null
  }

  onMouseMove = (e: MouseEvent): void => {
    const h = this.host
    const mx = e.offsetX
    const my = e.offsetY
    const w = h.canvas.clientWidth
    const ch = h.canvas.clientHeight
    if (w <= 0 || ch <= 0) {
      return
    }
    h.pointerScreenX = mx
    h.pointerScreenY = my
    h.pointerInside = true

    if (this.isDragging && this.dragMoved) {
      h.canvas.style.cursor = 'grabbing'
      return
    }

    h.hoveredCity = null
    h.hoveredCard = false
    h.hoveredReturn = false
    h.hoveredLandmark = null
    h.canvas.style.cursor = h.camera.camZoom > 1.02 ? 'grab' : 'default'

    if (this.hitTestScreenHUD(mx, my)) {
      h.lastHoveredCityId = null
      return
    }

    const world = h.camera.screenToWorld(mx, my, w, ch)
    const city = this.findCityAtWorldPoint(world.x, world.y, w, ch)
    if (city) {
      h.hoveredCity = city
      h.canvas.style.cursor = city.locked ? 'not-allowed' : 'pointer'
    } else {
      const { dw, dh } = h.camera.getMapTransform(w, ch)
      const norm = h.camera.screenToMapNorm(mx, my, w, ch)
      for (const lm of h.landmarks) {
        const lmPt = h.camera.projectMapPoint(lm.px, lm.py, w, ch)
        if (Math.hypot(world.x - lmPt.x, world.y - lmPt.y) <= lm.radius * Math.min(dw, dh)) {
          h.hoveredLandmark = lm
          h.canvas.style.cursor = 'pointer'
          break
        }
      }
      if (!h.hoveredLandmark && isPointOnWater(norm.px, norm.py)) {
        h.canvas.style.cursor = h.camera.camZoom > 1.02 ? 'grab' : 'pointer'
      }
    }

    if (h.hoveredCity && h.hoveredCity.id !== h.lastHoveredCityId) {
      SoundManager.getInstance().playClick()
    }
    h.lastHoveredCityId = h.hoveredCity ? h.hoveredCity.id : null
  }

  onClick = (e?: MouseEvent): void => {
    if (this.suppressNextClick) {
      return
    }
    const h = this.host
    const w = h.canvas.clientWidth
    const ch = h.canvas.clientHeight
    if (w <= 0 || ch <= 0) {
      return
    }
    const mx = e ? e.offsetX : h.pointerScreenX
    const my = e ? e.offsetY : h.pointerScreenY

    if (this.handleHudClick(mx, my, w, ch)) {
      return
    }

    const world = h.camera.screenToWorld(mx, my, w, ch)
    const targetCity = this.findCityAtWorldPoint(world.x, world.y, w, ch)
    if (targetCity) {
      if (targetCity.locked) {
        SoundManager.getInstance().playLocked()
        targetCity.shake = 12
        const prereq = h.getPrerequisiteCity(targetCity)
        if (prereq) {
          h.highlightPrerequisite(prereq)
        }
        return
      }
      SoundManager.getInstance().playClick()
      h.onSelectCity(targetCity.id)
      return
    }

    const { dw, dh } = h.camera.getMapTransform(w, ch)
    for (const lm of h.landmarks) {
      const lmPt = h.camera.projectMapPoint(lm.px, lm.py, w, ch)
      if (Math.hypot(world.x - lmPt.x, world.y - lmPt.y) <= lm.radius * Math.min(dw, dh)) {
        h.triggerLandmark(lm)
        return
      }
    }

    const norm = h.camera.screenToMapNorm(mx, my, w, ch)
    if (isPointOnWater(norm.px, norm.py)) {
      SoundManager.getInstance().playShoot('ice')
      h.spawnRipple(norm.px, norm.py, '#38bdf8', 42, 3)
      h.spawnBurst(norm.px, norm.py, 10, ['#e0f2fe', '#7dd3fc', '#38bdf8'], {
        speedScale: 0.75,
        upwardBias: -0.00045,
        glow: false,
      })
    } else {
      h.spawnRipple(norm.px, norm.py, '#fbbf24', 24, 1)
      h.spawnBurst(norm.px, norm.py, 6, ['#fef08a', '#d6b67c'], {
        speedScale: 0.55,
        upwardBias: -0.00025,
        glow: false,
      })
    }
    h.inspectedCity = null
  }

  private handleHudClick(mx: number, my: number, w: number, ch: number): boolean {
    const h = this.host
    if (h.zoomControlRects) {
      const { out, reset, in: zin } = h.zoomControlRects
      if (mx >= out.x && mx <= out.x + out.w && my >= out.y && my <= out.y + out.h) {
        if (h.camera.targetZoom > 1.02) {
          SoundManager.getInstance().playClick()
          h.camera.zoomAtPoint(h.camera.targetZoom - 0.35, w * 0.5, ch * 0.5, w, ch)
          if (h.camera.targetZoom <= 1.02) {
            h.inspectedCity = null
          }
        }
        return true
      }
      if (mx >= reset.x && mx <= reset.x + reset.w && my >= reset.y && my <= reset.y + reset.h) {
        if (
          h.camera.targetZoom > 1.02 ||
          Math.abs(h.camera.targetPanX) > 2 ||
          Math.abs(h.camera.targetPanY) > 2
        ) {
          SoundManager.getInstance().playClick()
          h.camera.reset()
          h.inspectedCity = null
        }
        return true
      }
      if (mx >= zin.x && mx <= zin.x + zin.w && my >= zin.y && my <= zin.y + zin.h) {
        if (h.camera.targetZoom < 2.18) {
          SoundManager.getInstance().playClick()
          h.camera.zoomAtPoint(h.camera.targetZoom + 0.35, w * 0.5, ch * 0.5, w, ch)
        }
        return true
      }
    }

    for (const pip of h.bannerPipHits) {
      if (Math.hypot(mx - pip.x, my - pip.y) <= pip.r + 5) {
        SoundManager.getInstance().playClick()
        h.camera.focusOnLocation(pip.loc, w, ch, 1.48)
        h.inspectedCity = pip.loc
        h.spawnRipple(pip.loc.px, pip.loc.py, pip.loc.gemColor, 44, 2)
        return true
      }
    }

    if (h.activeCardRect && !h.activeCardRect.loc.locked) {
      const { x, y, w: cw, h: rh, loc } = h.activeCardRect
      if (mx >= x && mx <= x + cw && my >= y && my <= y + rh) {
        SoundManager.getInstance().playClick()
        h.onSelectCity(loc.id)
        return true
      }
    }
    return false
  }
}
