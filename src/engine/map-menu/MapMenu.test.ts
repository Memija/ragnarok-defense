import { describe, expect, it, vi } from 'vitest'

import { createSvartalfheimLocations } from '@/data/locations'
import { distToPolyline, isPointOnWater, MapCamera, MapMenu } from '@/engine/map-menu'
import { mountAppDom } from '@/test/dom-fixture'

describe('MapMenu (Svartalfheim Tactical Map)', () => {
  it('computes MapCamera transforms, clamping, zoom, focus, and coordinate conversion', () => {
    const cam = new MapCamera()
    const b1 = cam.getMapTransform(1280, 720)
    expect(b1.dw).toBeGreaterThan(0)
    expect(b1.dh).toBeGreaterThan(0)

    const bTall = cam.getMapTransform(600, 900)
    expect(bTall.dw).toBeGreaterThan(0)

    cam.zoomAtPoint(2.0, 640, 360, 1280, 720)
    cam.step(0.15, true, 640, 360, 1280, 720)
    expect(cam.camZoom).toBeGreaterThan(1)

    const norm = cam.screenToMapNorm(640, 360, 1280, 720)
    expect(norm.px).toBeGreaterThanOrEqual(0)
    expect(norm.py).toBeGreaterThanOrEqual(0)

    const scr = cam.worldToScreen(640, 360, 1280, 720)
    expect(typeof scr.x).toBe('number')

    const locs = createSvartalfheimLocations()
    cam.focusOnLocation(locs[0], 1280, 720, 1.5)
    cam.step(0.5, false, 0, 0, 1280, 720)

    cam.reset(true)
    expect(cam.camZoom).toBe(1)
    cam.reset(false)

    expect(
      distToPolyline(0.5, 0.5, [
        [0, 0],
        [1, 1],
      ]),
    ).toBeLessThan(0.01)
    expect(typeof isPointOnWater(0.5, 0.5)).toBe('boolean')
  })

  it('renders Svartalfheim map in dark and light themes and handles full pointer/keyboard interaction', () => {
    mountAppDom()
    const canvas = document.getElementById('map-canvas') as HTMLCanvasElement
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 1280 })
    Object.defineProperty(canvas, 'clientHeight', { configurable: true, value: 720 })
    const ctx = canvas.getContext('2d')!
    const onSelectCity = vi.fn()
    const onReturn = vi.fn()

    const mapMenu = new MapMenu(canvas, ctx, 'svartalfheim', onSelectCity, onReturn)
    expect(MapMenu.PROGRESSION_ORDER.length).toBe(7)
    expect(MapMenu.isCityUnlocked('althjofs-wheel')).toBe(true)
    MapMenu.unlockNextCity('althjofs-wheel')
    MapMenu.prewarmWorld()

    mapMenu.start()
    expect(mapMenu.isActive).toBe(true)

    // Render dark & light frames (exercises fallback terrain, crests, plaques, HUD, mission card)
    document.body.dataset.activeTheme = 'dark'
    mapMenu.draw()
    mapMenu.draw()

    document.body.dataset.activeTheme = 'light'
    mapMenu.draw()
    mapMenu.draw()

    // Hover and inspect unlocked stronghold (Althjof's Wheel)
    const althjof = mapMenu.locations.find((l) => l.id === 'althjofs-wheel')!
    const apos = mapMenu.camera.getNodeScreenPos(althjof, 1280, 720)

    canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: apos.x, clientY: apos.y }))
    mapMenu.draw()
    expect(mapMenu.hoveredCity?.id).toBe('althjofs-wheel')

    // Click stronghold -> selects city
    canvas.dispatchEvent(new MouseEvent('click', { clientX: apos.x, clientY: apos.y, button: 0 }))
    mapMenu.draw()
    expect(onSelectCity).toHaveBeenCalledWith('althjofs-wheel')

    // Hover and click a locked stronghold -> shakes + prerequisite highlight + toast
    const locked = mapMenu.locations.find((l) => l.locked)!
    const lpos = mapMenu.camera.getNodeScreenPos(locked, 1280, 720)
    canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: lpos.x, clientY: lpos.y }))
    canvas.dispatchEvent(new MouseEvent('click', { clientX: lpos.x, clientY: lpos.y, button: 0 }))
    mapMenu.draw()
    expect(locked.shake).toBeGreaterThan(0)

    // Click a landmark for interactive lore toast & animation boost
    const lm = mapMenu.landmarks[0]
    if (lm) {
      const lmpos = mapMenu.camera.projectMapPoint(lm.px, lm.py, 1280, 720)
      canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: lmpos.x, clientY: lmpos.y }))
      canvas.dispatchEvent(
        new MouseEvent('click', { clientX: lmpos.x, clientY: lmpos.y, button: 0 }),
      )
      mapMenu.draw()
    }

    // Zoom controls & wheel & drag pan & keyboard shortcuts
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, clientX: 640, clientY: 360 }))
    canvas.dispatchEvent(new MouseEvent('dblclick', { clientX: 640, clientY: 360 }))
    mapMenu.draw()

    // Click zoom HUD buttons if populated
    if (mapMenu.zoomControlRects) {
      const { in: zoomIn, out: zoomOut, reset } = mapMenu.zoomControlRects
      for (const rect of [zoomIn, zoomOut, reset]) {
        const cx = rect.x + rect.w * 0.5
        const cy = rect.y + rect.h * 0.5
        canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: cx, clientY: cy }))
        canvas.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, button: 0 }))
        mapMenu.draw()
      }
    }

    // Click a banner progression pip
    if (mapMenu.bannerPipHits.length > 0) {
      const pip = mapMenu.bannerPipHits[0]
      canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: pip.x, clientY: pip.y }))
      canvas.dispatchEvent(new MouseEvent('click', { clientX: pip.x, clientY: pip.y, button: 0 }))
      mapMenu.draw()
    }

    // Keyboard zoom & reset & Escape
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '+' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '0' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    // Pause, resume, mouseleave, stop
    canvas.dispatchEvent(new MouseEvent('mouseleave'))
    mapMenu.pause()
    expect(mapMenu.isPaused).toBe(true)
    mapMenu.resume()
    expect(mapMenu.isPaused).toBe(false)
    mapMenu.stop()
    expect(mapMenu.isActive).toBe(false)
  })
})
