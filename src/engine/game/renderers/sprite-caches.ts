import { getEffectiveDpr } from '@/config'
import type { FloatingText } from '@/types'

import type { FloaterStamp } from '../types'

export const MOTE_SPRITE_LOGICAL = 24

export class GameSpriteCacheStore {
  private cachedMoteSprites: Map<string, HTMLCanvasElement> = new Map()
  private cachedFloaterStamps: Map<string, FloaterStamp> = new Map()
  private cachedGlowSprites: Map<string, HTMLCanvasElement> = new Map()
  private cachedStreamSprites: Map<string, HTMLCanvasElement> = new Map()
  private cachedRamReadyCanvas: HTMLCanvasElement | null = null
  private cachedRamSpentCanvas: HTMLCanvasElement | null = null
  private cachedRamKey = ''
  private cachedFrostVignette: HTMLCanvasElement | null = null

  getRadialHaloSprite(
    key: string,
    innerColor: string,
    midColor: string,
    midStop: number,
  ): HTMLCanvasElement {
    let sprite = this.cachedGlowSprites.get(key)
    if (sprite) {
      return sprite
    }
    sprite = document.createElement('canvas')
    sprite.width = 64
    sprite.height = 64
    const sctx = sprite.getContext('2d')!
    const grad = sctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    grad.addColorStop(0, innerColor)
    grad.addColorStop(midStop, midColor)
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 64, 64)
    this.cachedGlowSprites.set(key, sprite)
    return sprite
  }

  getCanalStreamSprite(isLight: boolean, variant: number): HTMLCanvasElement {
    const key = `${isLight ? 1 : 0}|${variant}`
    let sprite = this.cachedStreamSprites.get(key)
    if (sprite) {
      return sprite
    }
    const w = 128
    const h = 16
    sprite = document.createElement('canvas')
    sprite.width = w
    sprite.height = h
    const sctx = sprite.getContext('2d')!
    const wGrad = sctx.createLinearGradient(0, 0, w, 0)
    wGrad.addColorStop(0, 'rgba(20, 184, 166, 0)')
    wGrad.addColorStop(
      0.35,
      isLight ? 'rgba(13, 148, 136, 0.34)' : `rgba(45, 212, 191, ${0.3 + variant * 0.1})`,
    )
    wGrad.addColorStop(
      0.75,
      isLight ? 'rgba(2, 132, 199, 0.38)' : `rgba(94, 234, 212, ${0.42 + variant * 0.12})`,
    )
    wGrad.addColorStop(1, 'rgba(20, 184, 166, 0)')
    sctx.strokeStyle = wGrad
    sctx.lineWidth = 1.6 + variant * 0.7
    sctx.lineCap = 'round'
    sctx.beginPath()
    sctx.moveTo(2, 8)
    sctx.quadraticCurveTo(w * 0.5, variant === 1 ? 12 : 4, w - 2, 8)
    sctx.stroke()
    this.cachedStreamSprites.set(key, sprite)
    return sprite
  }

  ensureRamLauncherSprites(
    dpr: number,
    isLight: boolean,
  ): { ready: HTMLCanvasElement; spent: HTMLCanvasElement } {
    const key = `${dpr}|${isLight ? 1 : 0}`
    if (this.cachedRamReadyCanvas && this.cachedRamSpentCanvas && this.cachedRamKey === key) {
      return { ready: this.cachedRamReadyCanvas, spent: this.cachedRamSpentCanvas }
    }

    const readyCanvas = buildReadyRamSprite(dpr, isLight)
    const spentCanvas = buildSpentRamSprite(dpr, isLight)

    this.cachedRamReadyCanvas = readyCanvas
    this.cachedRamSpentCanvas = spentCanvas
    this.cachedRamKey = key
    return { ready: readyCanvas, spent: spentCanvas }
  }

  getMoteSprite(
    fillColor: string,
    shadowColor: string,
    blur: number,
    isEllipse = false,
  ): HTMLCanvasElement {
    const key = `${fillColor}|${shadowColor}|${blur}|${isEllipse ? 1 : 0}`
    const existing = this.cachedMoteSprites.get(key)
    if (existing) {
      return existing
    }

    const logicalSize = MOTE_SPRITE_LOGICAL
    const half = logicalSize * 0.5
    const c = document.createElement('canvas')
    c.width = logicalSize
    c.height = logicalSize
    const sctx = c.getContext('2d')!
    sctx.fillStyle = fillColor
    sctx.shadowColor = shadowColor
    sctx.shadowBlur = Math.min(blur, 6)
    sctx.beginPath()
    if (isEllipse) {
      sctx.ellipse(half, half, 5.8, 2.9, 0, 0, Math.PI * 2)
    } else {
      sctx.arc(half, half, 4, 0, Math.PI * 2)
    }
    sctx.fill()
    this.cachedMoteSprites.set(key, c)
    return c
  }

  getFloaterStamp(
    measureCtx: CanvasRenderingContext2D,
    ft: FloatingText,
    isLight: boolean,
  ): FloaterStamp {
    const dpr = getEffectiveDpr()
    const critFlag = ft.isCritical ? 1 : 0
    const key = `${dpr}|${isLight ? 1 : 0}|${critFlag}|${ft.color}|${ft.text}`
    const cached = this.cachedFloaterStamps.get(key)
    if (cached) {
      return cached
    }

    if (this.cachedFloaterStamps.size >= 96) {
      const oldestKey = this.cachedFloaterStamps.keys().next().value
      if (oldestKey !== undefined) {
        this.cachedFloaterStamps.delete(oldestKey)
      }
    }

    const font = ft.isCritical ? 'bold 20px "Outfit", sans-serif' : 'bold 15px "Outfit", sans-serif'
    const blur = ft.isCritical ? 16 : 8
    const pad = blur + 8

    measureCtx.save()
    measureCtx.font = font
    const textW = Math.ceil(measureCtx.measureText(ft.text).width)
    measureCtx.restore()

    const w = Math.max(24, textW + pad * 2)
    const h = (ft.isCritical ? 26 : 20) + pad * 2
    const c = document.createElement('canvas')
    c.width = Math.ceil(w * dpr)
    c.height = Math.ceil(h * dpr)
    const sctx = c.getContext('2d')!
    sctx.scale(dpr, dpr)

    const isWhiteText = ft.color.toLowerCase() === '#ffffff' || ft.color.toLowerCase() === '#fff'
    const fillColor = isLight && isWhiteText ? '#0f172a' : ft.color
    sctx.font = font
    sctx.textAlign = 'center'
    sctx.textBaseline = 'middle'
    sctx.strokeStyle = isLight && isWhiteText ? 'rgba(255, 255, 255, 0.92)' : 'rgba(0, 0, 0, 0.85)'
    sctx.shadowColor = isLight && isWhiteText ? 'rgba(255, 255, 255, 0.8)' : ft.color
    sctx.shadowBlur = blur
    sctx.fillStyle = fillColor
    sctx.lineWidth = ft.isCritical ? 4 : 2.5
    sctx.strokeText(ft.text, w * 0.5, h * 0.5)
    sctx.shadowBlur = 0
    sctx.fillText(ft.text, w * 0.5, h * 0.5)

    const entry: FloaterStamp = { canvas: c, w, h }
    this.cachedFloaterStamps.set(key, entry)
    return entry
  }

  getFrostVignetteSprite(): HTMLCanvasElement {
    if (this.cachedFrostVignette) {
      return this.cachedFrostVignette
    }
    const s = 160
    const c = document.createElement('canvas')
    c.width = s
    c.height = s
    const vctx = c.getContext('2d')!
    const half = s * 0.5
    const frostGrad = vctx.createRadialGradient(half, half, 76, half, half, Math.hypot(half, half))
    frostGrad.addColorStop(0, 'rgba(186, 230, 253, 0)')
    frostGrad.addColorStop(0.55, 'rgba(125, 211, 252, 0.14)')
    frostGrad.addColorStop(1, 'rgba(14, 116, 144, 0.34)')
    vctx.fillStyle = frostGrad
    vctx.fillRect(0, 0, s, s)
    this.cachedFrostVignette = c
    return c
  }

  clearOnResize(): void {
    this.cachedRamReadyCanvas = null
    this.cachedRamSpentCanvas = null
    this.cachedRamKey = ''
  }

  clearAll(): void {
    this.clearOnResize()
    this.cachedFrostVignette = null
    this.cachedGlowSprites.clear()
    this.cachedStreamSprites.clear()
    this.cachedFloaterStamps.clear()
    this.cachedMoteSprites.clear()
  }
}

function buildReadyRamSprite(dpr: number, isLight: boolean): HTMLCanvasElement {
  const readyCanvas = document.createElement('canvas')
  readyCanvas.width = Math.ceil(92 * dpr)
  readyCanvas.height = Math.ceil(64 * dpr)
  const rctx = readyCanvas.getContext('2d')!
  rctx.scale(dpr, dpr)
  rctx.translate(28, 32)

  rctx.fillStyle = isLight ? '#ffffff' : '#11222b'
  rctx.beginPath()
  rctx.roundRect(-17, -12, 23, 24, 4)
  rctx.fill()
  rctx.strokeStyle = '#14b8a6'
  rctx.lineWidth = 1.5
  rctx.stroke()

  rctx.fillStyle = '#78350f'
  rctx.beginPath()
  rctx.moveTo(2, -14)
  rctx.lineTo(10, -11)
  rctx.lineTo(10, 11)
  rctx.lineTo(2, 14)
  rctx.closePath()
  rctx.fill()
  rctx.strokeStyle = '#f59e0b'
  rctx.lineWidth = 1
  rctx.stroke()

  rctx.strokeStyle = '#d97706'
  rctx.lineWidth = 1.8
  rctx.beginPath()
  rctx.arc(-6, 0, 7.5, 0, Math.PI * 2)
  rctx.stroke()

  rctx.fillStyle = '#b45309'
  rctx.fillRect(-13, -16, 17, 4.5)
  rctx.fillRect(-13, 11.5, 17, 4.5)
  rctx.fillStyle = '#f59e0b'
  rctx.fillRect(-11, -15, 13, 2.8)
  rctx.fillRect(-11, 12.2, 13, 2.8)

  const barrelGrad = rctx.createLinearGradient(0, -9, 0, 9)
  barrelGrad.addColorStop(0, '#d97706')
  barrelGrad.addColorStop(0.4, '#fbbf24')
  barrelGrad.addColorStop(1, '#78350f')
  rctx.fillStyle = barrelGrad
  rctx.beginPath()
  rctx.roundRect(0, -8.5, 22, 17, 2)
  rctx.fill()

  rctx.fillStyle = '#0f766e'
  rctx.fillRect(6, -9.5, 3.5, 19)
  rctx.fillRect(14.5, -9.5, 3.5, 19)
  rctx.fillStyle = '#2dd4bf'
  rctx.fillRect(7, -8.5, 1.5, 17)
  rctx.fillRect(15.5, -8.5, 1.5, 17)

  rctx.fillStyle = '#b45309'
  rctx.beginPath()
  rctx.roundRect(20, -10.5, 6, 21, 2)
  rctx.fill()
  rctx.strokeStyle = '#fbbf24'
  rctx.lineWidth = 1.2
  rctx.stroke()

  rctx.fillStyle = '#0f172a'
  rctx.fillRect(18, -3, 20, 6)
  const spearHeadX = 38
  rctx.beginPath()
  rctx.moveTo(spearHeadX, -6.5)
  rctx.lineTo(spearHeadX + 11, 0)
  rctx.lineTo(spearHeadX, 6.5)
  rctx.lineTo(spearHeadX + 3, 0)
  rctx.closePath()
  rctx.moveTo(spearHeadX - 4, -8.5)
  rctx.lineTo(spearHeadX + 4, -4)
  rctx.lineTo(spearHeadX - 2, -3)
  rctx.closePath()
  rctx.moveTo(spearHeadX - 4, 8.5)
  rctx.lineTo(spearHeadX + 4, 4)
  rctx.lineTo(spearHeadX - 2, 3)
  rctx.closePath()
  rctx.strokeStyle = 'rgba(20, 184, 166, 0.35)'
  rctx.lineWidth = 4.5
  rctx.stroke()
  rctx.fillStyle = '#2dd4bf'
  rctx.fill()

  const sFoam = rctx.createRadialGradient(26, 0, 1, 26, 0, 14)
  sFoam.addColorStop(0, 'rgba(240, 253, 250, 0.9)')
  sFoam.addColorStop(0.5, 'rgba(45, 212, 191, 0.6)')
  sFoam.addColorStop(1, 'rgba(14, 165, 233, 0)')
  rctx.fillStyle = sFoam
  rctx.beginPath()
  rctx.ellipse(26, 0, 8, 14, 0, 0, Math.PI * 2)
  rctx.fill()

  rctx.fillStyle = '#1c1917'
  rctx.beginPath()
  rctx.arc(-8, -18, 5, 0, Math.PI * 2)
  rctx.fill()
  rctx.strokeStyle = '#f59e0b'
  rctx.lineWidth = 1.2
  rctx.stroke()

  rctx.fillStyle = '#2dd4bf'
  rctx.font = 'bold 9px serif'
  rctx.textAlign = 'center'
  rctx.textBaseline = 'middle'
  rctx.fillText('ᛏ', -6, 0)
  return readyCanvas
}

function buildSpentRamSprite(dpr: number, isLight: boolean): HTMLCanvasElement {
  const spentCanvas = document.createElement('canvas')
  spentCanvas.width = Math.ceil(56 * dpr)
  spentCanvas.height = Math.ceil(56 * dpr)
  const sctx = spentCanvas.getContext('2d')!
  sctx.scale(dpr, dpr)
  sctx.translate(28, 28)

  sctx.fillStyle = isLight ? '#f1f5f9' : '#0f172a'
  sctx.beginPath()
  sctx.roundRect(-22, -9, 28, 18, 3)
  sctx.fill()
  sctx.strokeStyle = isLight ? '#cbd5e1' : '#334155'
  sctx.lineWidth = 1.4
  sctx.stroke()

  sctx.fillStyle = isLight ? '#cbd5e1' : '#020608'
  sctx.beginPath()
  sctx.ellipse(6, 0, 4, 7, 0, 0, Math.PI * 2)
  sctx.fill()
  sctx.strokeStyle = isLight ? '#94a3b8' : '#475569'
  sctx.lineWidth = 1.5
  sctx.stroke()

  sctx.fillStyle = isLight ? '#f1f5f9' : '#0f172a'
  sctx.beginPath()
  sctx.arc(-14, -14, 4.5, 0, Math.PI * 2)
  sctx.fill()
  sctx.strokeStyle = isLight ? '#cbd5e1' : '#475569'
  sctx.lineWidth = 1
  sctx.stroke()
  sctx.strokeStyle = '#ef4444'
  sctx.lineWidth = 1
  sctx.beginPath()
  sctx.moveTo(-14, -14)
  sctx.lineTo(-17, -14)
  sctx.stroke()

  sctx.fillStyle = isLight ? '#94a3b8' : '#64748b'
  sctx.font = 'bold 8px sans-serif'
  sctx.textAlign = 'center'
  sctx.textBaseline = 'middle'
  sctx.fillText('✕', -8, 0)
  return spentCanvas
}
