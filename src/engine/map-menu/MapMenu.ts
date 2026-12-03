import {
  getEffectiveDpr,
  getNextUnlockedCity,
  getUnlockedCities,
  INITIAL_UNLOCKED_CITY,
  isCityUnlocked,
  PROGRESSION_ORDER,
} from '@/config'
import { createSvartalfheimLocations, type LocationNode } from '@/data/locations'
import { SoundManager } from '@/engine/audio'
import { SvartalfheimWorld3D } from '@/engine/world3d'

import { MapCamera } from './map-camera'
import { MapEffectsRenderer } from './map-effects'
import { MapHudRenderer } from './map-hud'
import { MapInputController } from './map-input'
import { drawMapWorldOverlays } from './map-world-render'
import { MapNodeSpriteRenderer } from './node-sprites'
import { NamePlaqueRenderer } from './route-and-plaque'
import {
  type ActiveCardRect,
  type BannerPipHit,
  type BurstParticle,
  createDefaultLandmarks,
  type MapRipple,
  type WorldLandmark,
  type WorldToast,
  type ZoomControlRects,
} from './types'

export class MapMenu {
  static readonly PROGRESSION_ORDER = PROGRESSION_ORDER
  static readonly INITIAL_UNLOCKED_CITY = INITIAL_UNLOCKED_CITY
  static getUnlockedCities = getUnlockedCities
  static isCityUnlocked = isCityUnlocked
  static getNextUnlockedCity = getNextUnlockedCity

  static unlockNextCity(_currentCityId: string): void {
    // Progression unlocking beyond the first level in Svartalfheim is currently disabled.
  }

  static prewarmWorld(): void {
    const world = SvartalfheimWorld3D.get(
      createSvartalfheimLocations().map((l) => [l.px, l.py] as [number, number]),
    )
    world?.buildInBackground()
  }

  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  realmId: string
  onSelectCity: (city: string) => void
  onReturn: (() => void) | null = null
  animationId = 0
  isActive = false
  isPaused = false

  locations: LocationNode[] = createSvartalfheimLocations()
  landmarks: WorldLandmark[] = createDefaultLandmarks()
  camera = new MapCamera()

  hoveredCity: LocationNode | null = null
  lastHoveredCityId: string | null = null
  hoveredCard = false
  activeCardRect: ActiveCardRect | null = null
  hoveredReturn = false
  lastHoveredReturn = false
  hoveredLandmark: WorldLandmark | null = null
  hoveredBannerPipIdx = -1
  bannerPipHits: BannerPipHit[] = []
  hoveredZoomBtn: 'out' | 'reset' | 'in' | null = null
  zoomControlRects: ZoomControlRects | null = null
  inspectedCity: LocationNode | null = null
  pointerScreenX = -999
  pointerScreenY = -999
  pointerInside = false
  themeLightWeight = 0
  returnBtnClearance = 258

  private world3d: SvartalfheimWorld3D | null = null
  private worldAnchorsApplied = false
  private effects = new MapEffectsRenderer()
  private nodeSprites = new MapNodeSpriteRenderer()
  private plaques = new NamePlaqueRenderer()
  private hud = new MapHudRenderer()
  private input: MapInputController

  private prerequisiteHighlightId: string | null = null
  private prerequisiteHighlightTimer = 0
  private wheelBoost = 0
  private forgeFlare = 0
  private quarryBoost = 0
  private ripples: MapRipple[] = []
  private burstParticles: BurstParticle[] = []
  private activeToast: WorldToast | null = null
  private lastDrawTime = 0

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    realmId: string,
    onSelectCity: (city: string) => void,
    onReturn?: () => void,
  ) {
    this.canvas = canvas
    this.ctx = ctx
    this.realmId = realmId
    this.onSelectCity = onSelectCity
    this.onReturn = onReturn || null
    this.themeLightWeight = document.body.dataset.activeTheme === 'light' ? 1 : 0
    this.input = new MapInputController(this)

    this.initProgression()
    this.initWorld3D()
    this.input.bind()
    this.updateReturnBtnClearance()
  }

  private clearRenderCaches(): void {
    this.effects.clearCaches()
    this.nodeSprites.clearCaches()
    this.plaques.clearCaches()
    this.hud.clearCaches()
  }

  initProgression(): void {
    const unlocked = MapMenu.getUnlockedCities()
    for (const loc of this.locations) {
      loc.locked = !unlocked.includes(loc.id)
      loc.shake = 0
    }
  }

  spawnRipple = (px: number, py: number, color: string, maxRadius = 34, rings = 2): void => {
    this.ripples.push({ px, py, age: 0, maxAge: 0.95, maxRadius, color, rings })
    if (this.ripples.length > 24) {
      this.ripples.shift()
    }
  }

  spawnBurst = (
    px: number,
    py: number,
    count: number,
    colors: string[],
    opts: { speedScale?: number; upwardBias?: number; glow?: boolean } = {},
  ): void => {
    const { speedScale = 1, upwardBias = -0.00055, glow = true } = opts
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = (0.00035 + Math.random() * 0.0011) * speedScale
      this.burstParticles.push({
        px: px + (Math.random() - 0.5) * 0.012,
        py: py + (Math.random() - 0.5) * 0.012,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + upwardBias,
        size: 1.6 + Math.random() * 2.8,
        age: 0,
        maxAge: 0.7 + Math.random() * 0.85,
        color: colors[Math.floor(Math.random() * colors.length)],
        glow,
      })
    }
    if (this.burstParticles.length > 140) {
      this.burstParticles.splice(0, this.burstParticles.length - 140)
    }
  }

  highlightPrerequisite = (prereq: LocationNode): void => {
    this.prerequisiteHighlightId = prereq.id
    this.prerequisiteHighlightTimer = 2.2
    this.spawnRipple(prereq.px, prereq.py, '#fbbf24', 52, 2)
  }

  triggerLandmark = (lm: WorldLandmark): void => {
    lm.flare = 1
    const sfx = SoundManager.getInstance()
    switch (lm.id) {
      case 'lava_vein':
        sfx.playShoot('fire')
        this.forgeFlare = Math.min(1, this.forgeFlare + 0.75)
        this.spawnRipple(lm.px, lm.py, '#fb923c', 44, 2)
        this.spawnBurst(lm.px, lm.py, 22, ['#ff5722', '#ff9100', '#ffd54f'], {
          speedScale: 1.25,
          upwardBias: -0.0009,
        })
        break
      case 'mushroom_grove':
        sfx.playSun()
        this.spawnRipple(lm.px, lm.py, '#c084fc', 38, 2)
        this.spawnBurst(lm.px, lm.py, 20, ['#38bdf8', '#c084fc', '#e9d5ff', '#67e8f9'], {
          speedScale: 0.85,
          upwardBias: -0.0007,
        })
        break
      case 'crystal_cavern':
        sfx.playSun()
        this.spawnRipple(lm.px, lm.py, '#38bdf8', 52, 3)
        this.spawnBurst(lm.px, lm.py, 22, ['#e0f2fe', '#7dd3fc', '#38bdf8', '#a5f3fc'], {
          speedScale: 1.1,
          upwardBias: -0.00045,
        })
        break
      case 'guardian_statues':
        sfx.playArmorHit(true)
        this.spawnRipple(lm.px, lm.py, '#fbbf24', 44, 2)
        this.spawnBurst(lm.px, lm.py, 18, ['#fef08a', '#fbbf24', '#f59e0b'], {
          speedScale: 0.95,
          upwardBias: -0.00065,
        })
        break
      case 'ore_railway':
        sfx.playArmorHit(false)
        this.forgeFlare = 1
        this.world3d?.dispatchTrain()
        this.spawnRipple(lm.px, lm.py, '#fbbf24', 38, 2)
        this.spawnBurst(lm.px, lm.py, 16, ['#fef08a', '#f59e0b', '#fb923c'], {
          speedScale: 0.9,
          upwardBias: -0.0004,
        })
        break
      case 'canal_bridge':
        sfx.playShoot('ice')
        this.spawnRipple(lm.px, lm.py + 0.02, '#38bdf8', 46, 3)
        this.spawnBurst(lm.px, lm.py + 0.02, 16, ['#e0f2fe', '#67e8f9', '#2dd4bf'], {
          speedScale: 0.9,
          glow: false,
        })
        break
      case 'waterwheel_sluice': {
        sfx.playShoot('ice')
        this.wheelBoost = 1
        const wheel = this.world3d?.anchors.wheel ?? [0.655, 0.46]
        this.spawnRipple(wheel[0], wheel[1] + 0.03, '#67e8f9', 50, 3)
        this.spawnBurst(wheel[0], wheel[1] + 0.02, 20, ['#ffffff', '#bae6fd', '#38bdf8'], {
          speedScale: 1.1,
          upwardBias: -0.00075,
          glow: false,
        })
        break
      }
      case 'quarry_mine':
        sfx.playArmorHit(true)
        this.quarryBoost = 1
        this.spawnRipple(lm.px, lm.py, '#fbbf24', 42, 2)
        this.spawnBurst(lm.px, lm.py, 18, ['#fef08a', '#fbbf24', '#ea580c'], {
          speedScale: 0.95,
          upwardBias: -0.0006,
        })
        break
    }

    this.activeToast = {
      px: lm.px,
      py: lm.py,
      title: lm.name,
      subtitle: lm.whisper,
      accent: lm.accent,
      lightAccent: lm.lightAccent,
      age: 0,
      maxAge: 3.1,
    }
  }

  getFrontierCity(): LocationNode | null {
    const unlocked = this.locations.filter((l) => !l.locked)
    return unlocked.length > 0 ? unlocked[unlocked.length - 1] : null
  }

  getPrerequisiteCity = (loc: LocationNode): LocationNode | null => {
    const idx = MapMenu.PROGRESSION_ORDER.indexOf(loc.id)
    if (idx <= 0) {
      return null
    }
    const prevId = MapMenu.PROGRESSION_ORDER[idx - 1]
    return this.locations.find((l) => l.id === prevId) || null
  }

  getActiveInspectedCity(): LocationNode | null {
    if (this.hoveredCity) {
      return this.hoveredCity
    }
    if (this.hoveredBannerPipIdx >= 0 && this.bannerPipHits[this.hoveredBannerPipIdx]) {
      return this.bannerPipHits[this.hoveredBannerPipIdx].loc
    }
    if (this.hoveredCard && this.activeCardRect && !this.activeCardRect.loc.locked) {
      return this.activeCardRect.loc
    }
    return this.inspectedCity || this.getFrontierCity()
  }

  private initWorld3D(): void {
    this.world3d = SvartalfheimWorld3D.get(
      this.locations.map((l) => [l.px, l.py] as [number, number]),
    )
    this.worldAnchorsApplied = false
  }

  private applyWorldAnchors(): void {
    if (!this.world3d || !this.world3d.ready || this.worldAnchorsApplied) {
      return
    }
    this.worldAnchorsApplied = true
    const anchorFor: Partial<Record<WorldLandmark['id'], string>> = {
      lava_vein: 'lava',
      mushroom_grove: 'mushroom',
      crystal_cavern: 'crystal',
      guardian_statues: 'statues',
      canal_bridge: 'canalBridge',
      waterwheel_sluice: 'sluice',
      quarry_mine: 'quarryRail',
    }
    for (const lm of this.landmarks) {
      const key = anchorFor[lm.id]
      const a = key ? this.world3d.anchors[key] : undefined
      if (a) {
        lm.px = a[0]
        lm.py = a[1]
      }
    }
  }

  onThemeChanged = (): void => {
    this.clearRenderCaches()
  }

  updateReturnBtnClearance = (): void => {
    const returnBtnEl = document.getElementById('return-from-map-btn')
    if (returnBtnEl) {
      const btnRect = returnBtnEl.getBoundingClientRect()
      const canvasRect = this.canvas.getBoundingClientRect()
      if (btnRect.width > 0 && canvasRect.width > 0) {
        this.returnBtnClearance = Math.max(248, Math.ceil(btnRect.right - canvasRect.left + 16))
      }
    }
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (w > 0 && h > 0) {
      this.camera.clampTargetPan(w, h)
    }
  }

  start(): void {
    this.isActive = true
    this.isPaused = false
    this.camera.reset(true)
    this.inspectedCity = null
    this.activeToast = null
    this.lastDrawTime = 0
    this.initProgression()
    if (!this.world3d) {
      this.initWorld3D()
    }
    this.input.unbind()
    this.input.bind()
    this.updateReturnBtnClearance()
    cancelAnimationFrame(this.animationId)
    this.loop()
  }

  pause(): void {
    if (!this.isActive || this.isPaused) {
      return
    }
    this.isPaused = true
    cancelAnimationFrame(this.animationId)
    this.animationId = 0
  }

  resume(): void {
    if (!this.isActive || !this.isPaused) {
      return
    }
    this.isPaused = false
    cancelAnimationFrame(this.animationId)
    this.loop()
  }

  stop(): void {
    this.isActive = false
    this.isPaused = false
    cancelAnimationFrame(this.animationId)
    this.animationId = 0
    this.input.unbind()
    this.clearRenderCaches()
  }

  loop = (): void => {
    if (!this.isActive || this.isPaused) {
      return
    }
    this.draw()
    this.animationId = requestAnimationFrame(this.loop)
  }

  draw(): void {
    const dpr = getEffectiveDpr()
    const w = this.canvas.clientWidth || this.canvas.width / dpr
    const h = this.canvas.clientHeight || this.canvas.height / dpr
    const ctx = this.ctx
    const time = performance.now() / 1000
    const dt =
      this.lastDrawTime > 0 ? Math.min(0.05, Math.max(0.001, time - this.lastDrawTime)) : 0.016
    this.lastDrawTime = time

    const isLight = document.body.dataset.activeTheme === 'light'
    this.themeLightWeight = Math.max(
      0,
      Math.min(1, this.themeLightWeight + ((isLight ? 1 : 0) - this.themeLightWeight) * 0.08),
    )
    this.camera.step(dt, this.pointerInside, this.pointerScreenX, this.pointerScreenY, w, h)

    if (this.prerequisiteHighlightTimer > 0) {
      this.prerequisiteHighlightTimer = Math.max(0, this.prerequisiteHighlightTimer - dt)
      if (this.prerequisiteHighlightTimer === 0) {
        this.prerequisiteHighlightId = null
      }
    }
    for (const lm of this.landmarks) {
      lm.hover += ((this.hoveredLandmark === lm ? 1 : 0) - lm.hover) * Math.min(1, dt * 10)
      if (lm.flare > 0) {
        lm.flare = Math.max(0, lm.flare - dt * 0.85)
      }
    }
    this.wheelBoost = Math.max(0, this.wheelBoost - dt * 0.35)
    this.forgeFlare = Math.max(0, this.forgeFlare - dt * 0.45)
    this.quarryBoost = Math.max(0, this.quarryBoost - dt * 0.4)

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.scale(dpr, dpr)

    const cam = this.camera.getCameraOffset()
    const bounds = this.camera.getMapTransform(w, h)
    if (!this.world3d) {
      this.initWorld3D()
    }
    const worldFrame = this.world3d
      ? this.world3d.render(
          {
            w,
            h,
            dpr,
            mapDw: bounds.dw,
            zoom: cam.zoom,
            panX: cam.panX,
            panY: cam.panY,
            time,
            dt,
            light: this.themeLightWeight,
          },
          {
            lavaFlare: this.landmarks[0]?.flare || 0,
            mushroomFlare: this.landmarks[1]?.flare || 0,
            crystalFlare: this.landmarks[2]?.flare || 0,
            statueFlare: this.landmarks[3]?.flare || 0,
            bridgeFlare: this.landmarks[5]?.flare || 0,
            wheelBoost: this.wheelBoost,
            forgeFlare: this.forgeFlare,
            quarryBoost: this.quarryBoost,
          },
        )
      : null
    const reveal = worldFrame && this.world3d ? this.world3d.reveal : 0
    if (reveal < 1) {
      this.effects.drawWorldBackdrop(ctx, w, h, time, isLight, !this.world3d || this.world3d.ready)
    }
    if (worldFrame && reveal > 0) {
      ctx.save()
      ctx.globalAlpha = reveal
      ctx.drawImage(worldFrame, 0, 0, w, h)
      ctx.restore()
    }
    this.applyWorldAnchors()

    drawMapWorldOverlays(ctx, {
      w,
      h,
      time,
      dt,
      isLight,
      camera: this.camera,
      bounds,
      pointerInside: this.pointerInside,
      pointerScreenX: this.pointerScreenX,
      pointerScreenY: this.pointerScreenY,
      hoveredCard: this.hoveredCard,
      hoveredZoomBtn: this.hoveredZoomBtn,
      hoveredBannerPipIdx: this.hoveredBannerPipIdx,
      landmarks: this.landmarks,
      ripples: this.ripples,
      burstParticles: this.burstParticles,
      locations: this.locations,
      hoveredCity: this.hoveredCity,
      frontierCity: this.getFrontierCity(),
      prerequisiteHighlightId: this.prerequisiteHighlightId,
      prerequisiteHighlightTimer: this.prerequisiteHighlightTimer,
      effects: this.effects,
      nodeSprites: this.nodeSprites,
      plaques: this.plaques,
    })

    this.effects.drawScreenAtmosphere(ctx, w, h, isLight)
    this.activeToast = this.effects.drawWorldToast(ctx, this.camera, this.activeToast, {
      w,
      h,
      dt,
      isLight,
    })

    const activeLoc = this.getActiveInspectedCity()
    this.activeCardRect = activeLoc
      ? this.hud.drawMissionIntelCard(ctx, {
          loc: activeLoc,
          prevCity: activeLoc.locked ? this.getPrerequisiteCity(activeLoc) : null,
          w,
          h,
          isLight,
          time,
          hoveredCard: this.hoveredCard,
        })
      : null

    this.bannerPipHits = this.hud.drawRealmBanner(ctx, {
      w,
      isLight,
      returnBtnClearance: this.returnBtnClearance,
      locations: this.locations,
      hoveredBannerPipIdx: this.hoveredBannerPipIdx,
      inspectedCity: this.inspectedCity,
    })

    this.zoomControlRects = this.hud.drawMapControls(ctx, {
      w,
      h,
      isLight,
      camZoom: this.camera.camZoom,
      targetZoom: this.camera.targetZoom,
      hoveredZoomBtn: this.hoveredZoomBtn,
    })
  }
}
