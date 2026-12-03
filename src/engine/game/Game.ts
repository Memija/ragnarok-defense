import {
  getDefaultStartingCurrency,
  getDifficultyProfile,
  getEffectiveDpr,
  getStartingCurrencyForLevel,
} from '@/config'
import { CITY_LEVELS, isDefenderAllowedInRealm } from '@/data'
import { SoundManager } from '@/engine/audio'
import { EntitySpriteCache } from '@/engine/EntitySpriteCache'
import { Grid } from '@/engine/Grid'
import { ParticleSystem } from '@/engine/ParticleSystem'
import type { Attacker } from '@/entities/Attacker'
import type { Defender } from '@/entities/Defender'
import type { Projectile } from '@/entities/Projectile'
import type { ActiveGameHandle, BattleContext, FloatingText, GameState } from '@/types'
import type { Valkyrie } from '@/units/defenders'
import { getSavedLoadout } from '@/utils'

import {
  formatWaveBannerStrings,
  renderBattleSidebar,
  updateBattleUI,
  updateRealmHeaderDom,
} from './battle-dom'
import {
  handleEnemyArmorBreak as resolveEnemyArmorBreak,
  updateRowBuckets as syncRowBuckets,
} from './combat-system'
import {
  handleBattleCanvasClick,
  handleBattleKeyDown,
  handleBattleSidebarClick,
  shouldClampInfiniteGrace,
} from './game-input'
import { placeBattleUnit, resetWaveDirectorState, stepBattleSimulation } from './game-loop-helpers'
import {
  BgGradientCache,
  CastleCacheRenderer,
  drawBattleFrame,
  GameSpriteCacheStore,
  SummoningPreviewCache,
  WaterwayAtmosRenderer,
} from './renderers'
import type {
  BattleDebris,
  DyingEnemyVisual,
  IncomingLaneWarning,
  NextLevelCallback,
  QueuedWaveSpawn,
  WaveKind,
  WaveSpec,
  WeatherParticle,
} from './types'
import {
  computeInterWaveDelayMs,
  computeOrdnanceDamage as calcOrdnanceDamage,
  getInitialSpawnGraceMs,
  getResourceAssessment as calcResourceAssessment,
} from './wave-director'
import { initWeatherParticles } from './weather'

export class Game implements BattleContext, ActiveGameHandle {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  grid: Grid
  lastTime = 0
  animationId = 0
  realm = 'midgard'
  city?: string
  isPaused = false

  get width(): number {
    return this.grid ? this.grid.width : this.canvas.clientWidth || 900
  }

  get height(): number {
    return this.grid ? this.grid.height : this.canvas.clientHeight || 500
  }

  sun: number = getDefaultStartingCurrency(1)
  level = 1
  selectedUnit: string | null = null
  selectedDefenders: string[] = []
  onPrepareNextLevel?: NextLevelCallback

  defenders: Defender[] = []
  attackers: Attacker[] = []
  dyingEnemies: DyingEnemyVisual[] = []
  battleDebris: BattleDebris[] = []
  projectiles: Projectile[] = []
  valkyries: Valkyrie[] = []
  valkyrieAvailable: boolean[] = []
  odinCommandTimer = 0

  particles: ParticleSystem = new ParticleSystem()
  weatherParticles: WeatherParticle[] = []
  floatingTexts: FloatingText[] = []
  floatingTextPool: FloatingText[] = []
  attackersByRow: Attacker[][] = [[], [], [], [], []]
  defendersByRow: Defender[][] = [[], [], [], [], []]

  isLightTheme = false
  private caches = {
    bgCache: new BgGradientCache(),
    castleCache: new CastleCacheRenderer(),
    waterwayAtmos: new WaterwayAtmosRenderer(),
    sprites: new GameSpriteCacheStore(),
    previewCache: new SummoningPreviewCache(),
  }
  sidebarUnitCardEls: HTMLElement[] = []

  shakeTimer = 0
  shakeMagnitude = 0
  hoverCell: { row: number; col: number } | null = null
  mouseX = -1000
  mouseY = -1000

  waveBannerTimer = 0
  waveBannerMaxTimer = 3.2
  waveBannerHeader = ''
  waveBannerText = ''
  waveBannerKind: WaveKind = 'standard'
  activeBannerWaveSpec: WaveSpec | null = null
  waveAnnounced = false

  wavePlan: WaveSpec[] = []
  currentWaveSpec: WaveSpec | null = null
  currentWave = 0
  pendingWaveSpawns: QueuedWaveSpawn[] = []
  nextSpawnTimer = 0
  interWaveTimer = 0
  interWaveDuration = 0
  lastSpawnRow = -1
  laneWarnings: IncomingLaneWarning[] = []
  ordnanceHeat = 0
  totalOrdnanceCast = 0
  peakResourcePower = 0

  gameState: GameState = 'playing'
  zombiesSpawned = 0
  zombiesKilled = 0
  realmEntranceTimer = 2.8
  spawnGraceTimer = 32000
  ambientCurrencyTimer = 4500
  ambientCurrencyInterval = 8500

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    realm = 'midgard',
    city?: string,
    selectedDefenders?: string[],
    opts?: { level?: number; onPrepareNextLevel?: NextLevelCallback },
  ) {
    this.canvas = canvas
    this.ctx = ctx
    this.realm = realm
    this.city = city
    this.level = opts?.level ?? (city && CITY_LEVELS[city] ? CITY_LEVELS[city] : 1)
    this.sun = getStartingCurrencyForLevel(this.level)
    this.onPrepareNextLevel = opts?.onPrepareNextLevel

    const initialSquad =
      selectedDefenders && selectedDefenders.length > 0
        ? [...selectedDefenders]
        : getSavedLoadout(this.level, this.realm)
    this.selectedDefenders = initialSquad.filter((id) => isDefenderAllowedInRealm(id, this.realm))
    if (this.selectedDefenders.length === 0) {
      this.selectedDefenders = getSavedLoadout(this.level, this.realm)
    }

    const cssW = canvas.clientWidth || canvas.width / getEffectiveDpr()
    const cssH = canvas.clientHeight || canvas.height / getEffectiveDpr()
    this.isLightTheme =
      typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'
    this.grid = new Grid(cssW, cssH, realm, city)

    this.initWaveDirector()
    for (let r = 0; r < this.grid.rows; r++) {
      this.valkyrieAvailable.push(true)
    }
    this.initWeather()
    this.bindEvents()
    this.updateRealmHeader()
    this.renderSidebar()
    this.updateUI()
  }

  initWeather(): void {
    this.weatherParticles = initWeatherParticles({
      width: this.width,
      height: this.height,
      realm: this.realm,
      city: this.city,
    })
  }

  updateUI(): void {
    updateBattleUI({
      level: this.level,
      realm: this.realm,
      sun: this.sun,
      sidebarUnitCardEls: this.sidebarUnitCardEls,
      onClearSelected: () => {
        this.selectedUnit = null
      },
    })
  }

  addFloatingText(x: number, y: number, text: string, color: string, isCritical = false): void {
    const ft = this.floatingTextPool.pop() || {
      x: 0,
      y: 0,
      text: '',
      color: '',
      alpha: 1,
      scale: 1,
      life: 0,
      maxLife: 0,
      vy: 0,
      isCritical: false,
    }
    ft.x = x
    ft.y = y
    ft.text = text
    ft.color = color
    ft.alpha = 1
    ft.scale = isCritical ? 1.4 : 1
    ft.life = 0
    ft.maxLife = isCritical ? 1200 : 900
    ft.vy = isCritical ? -1.8 : -1.2
    ft.isCritical = isCritical
    this.floatingTexts.push(ft)
  }

  triggerScreenShake(duration: number, magnitude: number): void {
    this.shakeTimer = duration
    this.shakeMagnitude = magnitude
  }

  triggerWaveBanner(text = '⚔️ Incoming Horde of Invaders ⚔️', kind: WaveKind = 'major'): void {
    this.activeBannerWaveSpec = null
    this.waveBannerKind = kind
    this.waveBannerHeader = 'ᚱ ᚨ ᚷ ᚾ ᚨ ᚱ ᛟ ᚲ   ·   ᚹ ᚨ ᚱ ᚾ ᛁ ᚾ ᚷ'
    this.waveBannerText = text
    this.waveBannerMaxTimer = 3.5
    this.waveBannerTimer = 3.5
    if (kind === 'major' || kind === 'final') {
      this.triggerScreenShake(800, 8)
      SoundManager.getInstance().playWave()
    } else {
      SoundManager.getInstance().playScoutHorn()
    }
  }

  private refreshWaveBannerStrings(spec: WaveSpec): void {
    const formatted = formatWaveBannerStrings(spec)
    this.waveBannerHeader = formatted.header
    this.waveBannerText = formatted.text
  }

  announceWave(spec: WaveSpec): void {
    this.activeBannerWaveSpec = spec
    this.waveBannerKind = spec.kind
    this.refreshWaveBannerStrings(spec)
    const isMajorOrFinal = spec.kind === 'major' || spec.kind === 'final'
    this.waveBannerMaxTimer = isMajorOrFinal ? 3.8 : 3.1
    this.waveBannerTimer = this.waveBannerMaxTimer
    if (isMajorOrFinal) {
      this.waveAnnounced = true
      this.triggerScreenShake(spec.kind === 'final' ? 850 : 600, spec.kind === 'final' ? 8 : 6)
      SoundManager.getInstance().playWave()
    } else {
      SoundManager.getInstance().playScoutHorn()
    }
  }

  pause(): void {
    this.isPaused = true
    cancelAnimationFrame(this.animationId)
  }

  resume(): void {
    this.isPaused = false
    this.lastTime = performance.now()
    cancelAnimationFrame(this.animationId)
    this.animationId = requestAnimationFrame(this.loop)
    this.draw()
    SoundManager.getInstance().resumeContext()
  }

  renderSidebar(): void {
    this.sidebarUnitCardEls = renderBattleSidebar(this.realm, this.selectedDefenders)
    this.updateUI()
  }

  startNextBattle(nextCity: string | undefined, nextLevel: number, defenders: string[]): void {
    this.city = nextCity
    this.level = nextLevel
    this.selectedDefenders = [...defenders]
    this.restartBattle()
  }

  handleKeyDown = (e: KeyboardEvent): void => handleBattleKeyDown(this, e)
  private handleSidebarClick = (e: MouseEvent): void => handleBattleSidebarClick(this, e)
  handleCanvasClick = (e: MouseEvent): void => handleBattleCanvasClick(this, e)

  handleThemeChange = (): void => {
    this.isLightTheme =
      typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'
    this.updateRealmHeader()
    this.updateUI()
    if (this.isPaused) {
      this.draw()
    }
  }

  handleMouseMove = (e: MouseEvent): void => {
    this.mouseX = e.offsetX
    this.mouseY = e.offsetY
    const cell = this.grid.getCellFromCoordinates(this.mouseX, this.mouseY)
    this.hoverCell = cell ? { row: cell.row, col: cell.col } : null
  }

  handleMouseLeave = (): void => {
    this.hoverCell = null
    this.mouseX = -1000
    this.mouseY = -1000
  }

  handleInfiniteResourcesSettingChange = (): void => {
    this.updateUI()
    if (shouldClampInfiniteGrace(this.level, this.gameState)) {
      const infGrace = getInitialSpawnGraceMs(this.level, this.sun)
      if (this.spawnGraceTimer > infGrace) {
        this.spawnGraceTimer = infGrace
      }
      const maxInter = Math.round(15000 * getDifficultyProfile().interWaveMultiplier)
      if (this.interWaveTimer > maxInter) {
        this.interWaveTimer = maxInter
      }
    }
  }

  handleDifficultySettingChange = (): void => {
    if (this.gameState === 'playing') {
      if (this.spawnGraceTimer > 0) {
        this.spawnGraceTimer = Math.min(
          this.spawnGraceTimer,
          getInitialSpawnGraceMs(this.level, this.sun),
        )
      }
      if (this.interWaveTimer > 0 && this.pendingWaveSpawns.length === 0) {
        this.interWaveTimer = Math.min(
          this.interWaveTimer,
          computeInterWaveDelayMs(this, this.currentWave),
        )
      }
    }
    if (this.isPaused) {
      this.draw()
    }
  }

  handleLanguageChange = (): void => {
    this.renderSidebar()
    this.updateRealmHeader()
    this.updateUI()
    if (this.waveBannerTimer > 0 && this.activeBannerWaveSpec) {
      this.refreshWaveBannerStrings(this.activeBannerWaveSpec)
    }
  }

  bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown)
    window.addEventListener('languagechange', this.handleLanguageChange)
    document.getElementById('sidebar')?.addEventListener('click', this.handleSidebarClick)
    this.canvas.addEventListener('mousemove', this.handleMouseMove)
    this.canvas.addEventListener('mouseleave', this.handleMouseLeave)
    this.canvas.addEventListener('click', this.handleCanvasClick)
    window.addEventListener(
      'infiniteresourcessettingchanged',
      this.handleInfiniteResourcesSettingChange,
    )
    window.addEventListener('levelconfigchanged', this.handleInfiniteResourcesSettingChange)
    window.addEventListener('difficultysettingchanged', this.handleDifficultySettingChange)
    window.addEventListener('ragnarok-theme-changed', this.handleThemeChange)
  }

  updateRealmHeader(): void {
    updateRealmHeaderDom(this.realm, this.city)
  }

  computeOrdnanceDamage(baseDamage: number): number {
    return calcOrdnanceDamage(this, baseDamage)
  }

  registerOrdnanceCast(heatAmount: number): void {
    const profile = getDifficultyProfile()
    this.ordnanceHeat += heatAmount * profile.ordnanceDampenScale
    this.totalOrdnanceCast += 1
    if (this.interWaveTimer > 4500 && this.ordnanceHeat >= 3.2) {
      this.interWaveTimer = Math.max(
        4500,
        this.interWaveTimer - Math.round(2400 * profile.ordnanceDampenScale),
      )
    }
  }

  private initWaveDirector(): void {
    resetWaveDirectorState(this)
  }

  restartBattle(): void {
    this.gameState = 'playing'
    this.zombiesKilled = 0
    this.ambientCurrencyTimer = 4500
    this.defenders = []
    this.attackers = []
    this.dyingEnemies = []
    this.battleDebris = []
    this.projectiles = []
    this.valkyries = []
    this.particles.clear()
    for (let i = 0; i < this.floatingTexts.length; i++) {
      this.floatingTextPool.push(this.floatingTexts[i])
    }
    this.floatingTexts.length = 0
    if (typeof document !== 'undefined') {
      document.body.className = this.city
        ? `theme-${this.realm} location-${this.city}`
        : `theme-${this.realm}`
    }
    this.grid = new Grid(this.width, this.height, this.realm, this.city)
    this.sun = getStartingCurrencyForLevel(this.level)
    this.initWaveDirector()
    this.caches.bgCache.clear()
    this.caches.castleCache.clear()
    this.caches.waterwayAtmos.clear()
    this.initWeather()
    for (let r = 0; r < this.grid.rows; r++) {
      this.valkyrieAvailable[r] = true
    }
    this.realmEntranceTimer = 2.8
    this.updateRealmHeader()
    this.renderSidebar()
    this.updateUI()
  }

  placeUnit(row: number, col: number, unitType: string): void {
    placeBattleUnit(this, row, col, unitType)
  }

  deselectUnit(): void {
    document.querySelectorAll('.unit-card').forEach((c) => c.classList.remove('selected'))
    this.selectedUnit = null
  }

  updateRowBuckets(): void {
    syncRowBuckets(this)
  }

  hasAttackerInRow(row: number, minX = -Infinity): boolean {
    const list = this.attackersByRow[row]
    if (!list || list.length === 0) {
      return false
    }
    for (let i = 0; i < list.length; i++) {
      if (!list[i].markedForDeletion && list[i].x > minX) {
        return true
      }
    }
    return false
  }

  handleEnemyArmorBreak(zombie: Attacker): void {
    resolveEnemyArmorBreak(this, zombie)
  }

  update(deltaTime: number): void {
    stepBattleSimulation(this, deltaTime)
  }

  draw(): void {
    drawBattleFrame(this.ctx, this, this.caches, calcResourceAssessment(this).empowerment)
  }

  loop = (timestamp: number): void => {
    if (this.isPaused) {
      return
    }
    const deltaTime = timestamp - this.lastTime
    this.lastTime = timestamp
    this.update(Math.min(deltaTime, 100))
    this.draw()
    if (!this.isPaused) {
      this.animationId = requestAnimationFrame(this.loop)
    }
  }

  start(): void {
    this.isPaused = false
    this.lastTime = performance.now()
    cancelAnimationFrame(this.animationId)
    this.animationId = requestAnimationFrame(this.loop)
  }

  resize(width: number, height: number): void {
    this.grid = new Grid(width, height, this.realm, this.city)
    this.caches.bgCache.clear()
    this.caches.castleCache.clear()
    this.caches.waterwayAtmos.clear()
    this.caches.sprites.clearOnResize()
    EntitySpriteCache.clear()
  }

  stop(): void {
    this.isPaused = true
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('languagechange', this.handleLanguageChange)
    window.removeEventListener(
      'infiniteresourcessettingchanged',
      this.handleInfiniteResourcesSettingChange,
    )
    window.removeEventListener('levelconfigchanged', this.handleInfiniteResourcesSettingChange)
    window.removeEventListener('difficultysettingchanged', this.handleDifficultySettingChange)
    window.removeEventListener('ragnarok-theme-changed', this.handleThemeChange)
    document.getElementById('sidebar')?.removeEventListener('click', this.handleSidebarClick)
    this.canvas.removeEventListener('mousemove', this.handleMouseMove)
    this.canvas.removeEventListener('mouseleave', this.handleMouseLeave)
    this.canvas.removeEventListener('click', this.handleCanvasClick)
    this.particles.clear()
    this.caches.bgCache.clear()
    this.caches.castleCache.clear()
    this.caches.waterwayAtmos.clear()
    this.caches.sprites.clearAll()
    this.sidebarUnitCardEls = []
    EntitySpriteCache.clear()
    cancelAnimationFrame(this.animationId)
  }
}
