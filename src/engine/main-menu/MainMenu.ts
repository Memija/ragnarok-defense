import { getEffectiveDpr } from '@/config'
import { SoundManager } from '@/engine/audio'
import { getRatatoskrQuotes } from '@/i18n'

import { updateAndDrawRatatoskr } from './ratatoskr'
import { RealmMedallionRenderer } from './realm-medallions'
import { buildYggdrasilTree, type TreeGeometry } from './tree-builder'
import {
  createInitialRatatoskr,
  createInitialRealms,
  type RatatoskrState,
  type RealmNode,
  type WaterRipple,
} from './types'
import { StaticBackdropComposite } from './yggdrasil-effects'
import { YggdrasilBackdropRenderer } from './yggdrasil-renderer'

export class MainMenu {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  animationId = 0
  mouseX = -9999
  mouseY = -9999

  tree: TreeGeometry = {
    branches: [],
    sortedBranches: [],
    leafBatches: [],
    canopyClouds: [],
    motes: [],
    trunkBaseY: 0,
    trunkTopY: 0,
    trunkCenterX: 0,
  }
  waterRipples: WaterRipple[] = []
  built = false
  isPaused = false
  isActive = false
  ratatoskr: RatatoskrState = createInitialRatatoskr()
  parallaxX = 0
  parallaxY = 0
  transitioningRealm: RealmNode | null = null
  transitionTimer = 0
  realms: RealmNode[] = createInitialRealms()
  speakQuoteIndex = 0
  hoveredRealm: RealmNode | null = null
  onSelectRealm: (r: string) => void

  private backdrop = new YggdrasilBackdropRenderer()
  private staticComposite = new StaticBackdropComposite()
  private medallions = new RealmMedallionRenderer()
  private frameDelayTimer: ReturnType<typeof setTimeout> | null = null
  private lastRafScheduledAt = 0
  private warmupStage = 0
  private renderedFrames = 0
  private slowFrameStreak = 0
  private isEcoStillMode = false

  private getLogicalSize(): { w: number; h: number } {
    const cssW = this.canvas.style.width ? Number.parseFloat(this.canvas.style.width) : 0
    const cssH = this.canvas.style.height ? Number.parseFloat(this.canvas.style.height) : 0
    if (cssW > 0 && cssH > 0) {
      return { w: cssW, h: cssH }
    }
    const dpr = getEffectiveDpr()
    if (this.canvas.width > 0 && this.canvas.height > 0) {
      return { w: this.canvas.width / dpr, h: this.canvas.height / dpr }
    }
    return { w: this.canvas.clientWidth || 1, h: this.canvas.clientHeight || 1 }
  }

  private isReducedMotion(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
  }

  private clearScheduledFrame(): void {
    cancelAnimationFrame(this.animationId)
    this.animationId = 0
    if (this.frameDelayTimer !== null) {
      clearTimeout(this.frameDelayTimer)
      this.frameDelayTimer = null
    }
  }

  private queueRaf(): void {
    this.lastRafScheduledAt = performance.now()
    this.animationId = requestAnimationFrame(this.loop)
  }

  private requestRedraw(): void {
    if (
      this.isActive &&
      !this.isPaused &&
      this.animationId === 0 &&
      this.frameDelayTimer === null
    ) {
      this.queueRaf()
    }
  }

  private scheduleNextFrame(frameDurationMs: number, wallIntervalMs: number): void {
    if (!this.isActive || this.isPaused) {
      return
    }
    if (this.isReducedMotion() && !this.transitioningRealm) {
      return
    }
    const effectiveCost = Math.max(frameDurationMs, wallIntervalMs)
    if (effectiveCost > 65) {
      this.slowFrameStreak++
    } else if (effectiveCost < 32) {
      this.slowFrameStreak = 0
      this.isEcoStillMode = false
    }
    if (
      !this.transitioningRealm &&
      ((this.renderedFrames >= 2 && effectiveCost > 65) || this.slowFrameStreak >= 2)
    ) {
      this.isEcoStillMode = true
      return
    }
    if (frameDurationMs > 24) {
      const cooldown = Math.min(400, Math.round(frameDurationMs * 3))
      this.frameDelayTimer = setTimeout(() => {
        this.frameDelayTimer = null
        if (this.isActive && !this.isPaused) {
          this.queueRaf()
        }
      }, cooldown)
      return
    }
    this.queueRaf()
  }

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    onSelectRealm: (r: string) => void,
  ) {
    this.canvas = canvas
    this.ctx = ctx
    this.onSelectRealm = onSelectRealm

    this.canvas.addEventListener('mousemove', this.onMouseMove)
    this.canvas.addEventListener('click', this.onClick)
    window.addEventListener('ragnarok-theme-changed', this.onThemeChanged)
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredRealm = null
      this.canvas.style.cursor = 'default'
      this.mouseX = -9999
      this.mouseY = -9999
    })
  }

  private clearRenderCaches(): void {
    this.backdrop.clearCaches()
    this.staticComposite.clear()
    this.medallions.clearCaches()
  }

  triggerRatatoskrSpeak(): void {
    const r = this.ratatoskr
    r.state = 'lookout'
    r.stateTimer = 3.6
    r.bubbleTimer = 3.6
    const quotes = getRatatoskrQuotes()
    r.bubbleText = quotes[this.speakQuoteIndex % quotes.length]
    this.speakQuoteIndex++
    SoundManager.getInstance().playSquirrelChirp()
  }

  onThemeChanged = (): void => {
    this.staticComposite.clear()
    this.requestRedraw()
  }

  onMouseMove = (e: MouseEvent): void => {
    if (this.transitioningRealm) {
      return
    }
    const cw = this.canvas.clientWidth || 1
    const ch = this.canvas.clientHeight || 1
    this.mouseX = e.offsetX
    this.mouseY = e.offsetY
    const nx = this.mouseX / cw
    const ny = this.mouseY / ch

    if (Math.hypot(this.mouseX - this.ratatoskr.posX, this.mouseY - this.ratatoskr.posY) < 48) {
      this.canvas.style.cursor = 'pointer'
      return
    }

    this.hoveredRealm = null
    for (const r of this.realms) {
      if (Math.hypot(nx - r.x, ny - r.y) < r.radius * 1.35) {
        if (!r.locked) {
          this.hoveredRealm = r
          this.canvas.style.cursor = 'pointer'
        }
        return
      }
    }

    const nearTree = this.tree.branches.some((br) => br.hover > 0.25)
    this.canvas.style.cursor = nearTree ? 'pointer' : 'default'
    if (this.isEcoStillMode || this.isReducedMotion()) {
      this.requestRedraw()
    }
  }

  onClick = (e?: MouseEvent): void => {
    if (this.transitioningRealm) {
      return
    }
    if (e) {
      this.mouseX = e.offsetX
      this.mouseY = e.offsetY
    }

    if (Math.hypot(this.mouseX - this.ratatoskr.posX, this.mouseY - this.ratatoskr.posY) < 50) {
      this.triggerRatatoskrSpeak()
      this.requestRedraw()
      return
    }

    const cw = this.canvas.clientWidth || 1
    const ch = this.canvas.clientHeight || 1
    const nx = this.mouseX / cw
    const ny = this.mouseY / ch

    let targetRealm = this.hoveredRealm
    if (!targetRealm) {
      for (const r of this.realms) {
        if (Math.hypot(nx - r.x, ny - r.y) < r.radius * 1.35) {
          targetRealm = r
          break
        }
      }
    }

    if (targetRealm) {
      if (targetRealm.locked) {
        SoundManager.getInstance().playLocked()
        return
      }
      SoundManager.getInstance().playClick()
      this.transitioningRealm = targetRealm
      this.transitionTimer = 0
      this.requestRedraw()
    }
  }

  draw(): void {
    const { w, h } = this.getLogicalSize()
    const time = performance.now() / 1000
    const isLight = document.body.dataset.activeTheme === 'light'

    if (!this.built) {
      this.clearRenderCaches()
      this.tree = buildYggdrasilTree(w, h, this.realms)
      this.built = true
    }

    const targetPX = this.mouseX > 0 ? (this.mouseX - w / 2) * 0.02 : 0
    const targetPY = this.mouseY > 0 ? (this.mouseY - h / 2) * 0.02 : 0
    this.parallaxX += (targetPX - this.parallaxX) * 0.05
    this.parallaxY += (targetPY - this.parallaxY) * 0.05

    const mouseInside = this.mouseX >= 0 && this.mouseY >= 0
    for (const br of this.tree.branches) {
      let target = 0
      if (mouseInside) {
        const thresh = 65 + br.w1
        const dx = this.mouseX - (br.x1 + br.x2) * 0.5
        const dy = this.mouseY - (br.y1 + br.y2) * 0.5
        if (Math.abs(dx) < thresh && Math.abs(dy) < thresh) {
          const d = Math.hypot(dx, dy)
          if (d < thresh) {
            target = 1 - d / thresh
          }
        }
      }
      if (target !== 0 || br.hover !== 0) {
        br.hover += (target - br.hover) * 0.4
        if (br.hover < 0.001) {
          br.hover = 0
        }
      }
    }

    if (this.staticComposite.isReady(w, h, isLight)) {
      this.staticComposite.draw(this.ctx, w, h)
    } else {
      this.backdrop.drawAtmosphericSky(this.ctx, {
        w,
        h,
        time,
        isLight,
        parallaxX: this.parallaxX,
        parallaxY: this.parallaxY,
      })
      this.backdrop.drawWellOfUrd(this.ctx, {
        tree: this.tree,
        waterRipples: this.waterRipples,
        w,
        h,
        time,
        isLight,
      })
      this.backdrop.drawCanopyAndLeaves(this.ctx, this.tree, w, h, time, isLight)
      this.backdrop.drawYggdrasilWood(this.ctx, this.tree, w, h, time, isLight)
    }
    this.backdrop.drawTargetedBifrostSurge(
      this.ctx,
      this.tree.branches,
      this.hoveredRealm,
      time,
      isLight,
    )
    this.medallions.drawRealmParticleAmbience(this.ctx, this.realms, w, h, time, isLight)

    updateAndDrawRatatoskr({
      ctx: this.ctx,
      r: this.ratatoskr,
      branches: this.tree.branches,
      trunkCenterX: this.tree.trunkCenterX,
      mouseX: this.mouseX,
      mouseY: this.mouseY,
      time,
      isLight,
      onTriggerSpeak: () => this.triggerRatatoskrSpeak(),
    })

    this.drawSnowfallMotes(w, h, time, isLight)

    const bR = Math.max(6, Math.min(w, h) * 0.042)
    const medDpr = w <= 520 ? 1 : Math.min(getEffectiveDpr(), 1.5)
    for (const r of this.realms) {
      const oR = Math.max(6, bR + bR * 0.25 * r.pulse)
      r.pulse += ((this.hoveredRealm === r ? 1 : 0) - r.pulse) * 0.2
      this.medallions.drawRealmMedallion(this.ctx, {
        realm: r,
        rx: r.x * w,
        ry: r.y * h,
        bR,
        oR,
        time,
        isLight,
        isHovered: this.hoveredRealm === r,
        dpr: medDpr,
      })
    }

    if (this.transitioningRealm) {
      this.transitionTimer += 0.2
      const progress = Math.min(1, this.transitionTimer)
      this.medallions.drawBifrostWarp(this.ctx, this.transitioningRealm, progress, w, h, time)
      if (progress >= 1.0) {
        const realmId = this.transitioningRealm.id
        this.transitioningRealm = null
        this.onSelectRealm(realmId)
      }
    }
  }

  private drawSnowfallMotes(w: number, h: number, time: number, isLight: boolean): void {
    const ctx = this.ctx
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    for (const p of this.tree.motes) {
      p.x += p.vx + Math.sin(time * 1.4 + p.y * 0.015) * 0.35
      p.y += p.vy
      if (p.y > h + 5) {
        p.y = -8
        p.x = Math.random() * w
      }
      if (isLight) {
        ctx.fillStyle = 'rgba(2, 132, 199, 0.25)'
        ctx.globalAlpha = p.alpha
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r + 0.8, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = isLight ? p.colorLight : p.colorDark
      ctx.globalAlpha = p.alpha
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fill()

      if (p.r > 2.0) {
        ctx.fillStyle = isLight ? '#bae6fd' : '#ffffff'
        ctx.globalAlpha = p.alpha * 0.85
        ctx.fillRect(p.x - 0.6, p.y - 0.6, 1.2, 1.2)
      }
    }
    ctx.restore()
  }

  private runWarmupStep(): boolean {
    const { w, h } = this.getLogicalSize()
    const isLight = document.body.dataset.activeTheme === 'light'
    const time = performance.now() / 1000

    if (!this.built) {
      this.warmupStage = 0
    }
    if (this.warmupStage === 0) {
      this.clearRenderCaches()
      this.tree = buildYggdrasilTree(w, h, this.realms)
      this.built = true
      this.staticComposite.stepBake({ source: this.backdrop, tree: this.tree, w, h, time, isLight })
      this.staticComposite.draw(this.ctx, w, h)
      this.warmupStage = 1
      return true
    }
    if (this.warmupStage === 1) {
      this.staticComposite.stepBake({ source: this.backdrop, tree: this.tree, w, h, time, isLight })
      this.staticComposite.draw(this.ctx, w, h)
      this.warmupStage = 2
      return true
    }
    if (this.warmupStage === 2) {
      this.staticComposite.stepBake({ source: this.backdrop, tree: this.tree, w, h, time, isLight })
      this.staticComposite.draw(this.ctx, w, h)
      this.warmupStage = 3
      return true
    }
    if (this.warmupStage === 3) {
      this.medallions.prewarmSprites(this.ctx, {
        realms: this.realms,
        w,
        h,
        isLight,
        startIdx: 0,
        endIdx: 5,
      })
      this.warmupStage = 4
      return true
    }
    if (this.warmupStage === 4) {
      this.medallions.prewarmSprites(this.ctx, {
        realms: this.realms,
        w,
        h,
        isLight,
        startIdx: 5,
        endIdx: this.realms.length,
      })
      this.warmupStage = 5
      return true
    }
    return false
  }

  loop = (): void => {
    this.animationId = 0
    if (!this.isActive || this.isPaused) {
      return
    }
    if (this.warmupStage < 5) {
      this.runWarmupStep()
      this.frameDelayTimer = setTimeout(() => {
        this.frameDelayTimer = null
        if (this.isActive && !this.isPaused) {
          this.queueRaf()
        }
      }, 20)
      return
    }
    const start = performance.now()
    const wallInterval = this.lastRafScheduledAt > 0 ? start - this.lastRafScheduledAt : 0
    this.renderedFrames++
    this.draw()
    const elapsed = performance.now() - start
    this.scheduleNextFrame(elapsed, wallInterval)
  }

  pause(): void {
    if (!this.isActive || this.isPaused) {
      return
    }
    this.isPaused = true
    this.clearScheduledFrame()
  }

  resume(): void {
    if (!this.isActive || !this.isPaused) {
      return
    }
    this.isPaused = false
    this.clearScheduledFrame()
    this.queueRaf()
  }

  start(): void {
    this.built = false
    this.warmupStage = 0
    this.isActive = true
    this.isPaused = false
    this.renderedFrames = 0
    this.slowFrameStreak = 0
    this.isEcoStillMode = false
    this.transitioningRealm = null
    this.transitionTimer = 0
    this.clearScheduledFrame()
    this.queueRaf()
  }

  stop(): void {
    this.isActive = false
    this.isPaused = false
    this.clearRenderCaches()
    this.clearScheduledFrame()
  }
}
