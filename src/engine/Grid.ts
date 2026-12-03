import { getEffectiveDpr } from '@/config'

import {
  drawAlthjofCell,
  drawRealmCell,
  drawWaterwayCell,
  getGridLaneGlowColor,
} from './grid-cell-renderers'

export class Grid {
  rows = 5
  cols = 9
  startX = 220
  cellWidth: number
  cellHeight: number
  cellSize: number
  width: number
  height: number
  realm = 'midgard'
  city?: string

  private cachedCanvas: HTMLCanvasElement | null = null
  private cachedDpr = 0
  private cachedTheme = ''

  constructor(canvasWidth: number, canvasHeight: number, realm = 'midgard', city?: string) {
    this.width = canvasWidth
    this.height = canvasHeight
    this.realm = realm
    this.city = city

    this.startX = Math.max(180, Math.min(240, Math.round(this.width * 0.2)))
    this.cellWidth = (this.width - this.startX) / this.cols
    this.cellHeight = this.height / this.rows
    this.cellSize = this.cellHeight
  }

  invalidateCache(): void {
    this.cachedCanvas = null
  }

  draw(ctx: CanvasRenderingContext2D, isLightOverride?: boolean): void {
    const dpr = getEffectiveDpr()
    const isLight =
      isLightOverride !== undefined
        ? isLightOverride
        : typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'
    const currentTheme = isLight ? 'light' : 'dark'
    if (!this.cachedCanvas || this.cachedDpr !== dpr || this.cachedTheme !== currentTheme) {
      this.cachedTheme = currentTheme
      this.buildCache(dpr, isLight)
    }
    if (this.cachedCanvas) {
      ctx.drawImage(this.cachedCanvas, 0, 0, this.width, this.height)
    }
  }

  private buildCache(dpr: number, isLight: boolean): void {
    const offscreen = document.createElement('canvas')
    offscreen.width = Math.ceil(this.width * dpr)
    offscreen.height = Math.ceil(this.height * dpr)
    const offCtx = offscreen.getContext('2d')
    if (!offCtx) {
      return
    }
    offCtx.scale(dpr, dpr)
    this.renderGrid(offCtx, isLight)
    this.cachedCanvas = offscreen
    this.cachedDpr = dpr
  }

  private renderGrid(ctx: CanvasRenderingContext2D, isLight: boolean): void {
    ctx.save()
    const isDwarvenWaterway =
      this.realm === 'svartalfheim' &&
      (this.city === 'althjofs-wheel' || this.city === 'andvaris-falls')
    const isAlthjofsWheel = this.realm === 'svartalfheim' && this.city === 'althjofs-wheel'

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        ctx.save()
        if (isAlthjofsWheel) {
          drawAlthjofCell(ctx, this, r, c, isLight)
        } else if (isDwarvenWaterway) {
          drawWaterwayCell(ctx, this, r, c, isLight)
        } else {
          drawRealmCell(ctx, this, r, c, isLight)
        }
        ctx.restore()
      }
    }

    if (isAlthjofsWheel) {
      this.drawAlthjofLaneLines(ctx, isLight)
    } else {
      this.drawStandardLaneLines(ctx, isLight, isDwarvenWaterway)
    }

    ctx.restore()
  }

  private drawAlthjofLaneLines(ctx: CanvasRenderingContext2D, isLight: boolean): void {
    ctx.strokeStyle = isLight ? 'rgba(13, 148, 136, 0.24)' : 'rgba(45, 212, 191, 0.16)'
    ctx.lineWidth = 1
    for (let c = 0; c <= this.cols; c++) {
      const lx = this.startX + c * this.cellWidth
      ctx.beginPath()
      ctx.moveTo(lx, 0)
      ctx.lineTo(lx, this.height)
      ctx.stroke()
    }
    for (let r = 0; r <= this.rows; r++) {
      const ly = r * this.cellHeight
      ctx.fillStyle = isLight ? 'rgba(148, 163, 184, 0.52)' : 'rgba(6, 15, 20, 0.72)'
      ctx.fillRect(this.startX, ly - 2.2, this.width - this.startX, 4.4)
      ctx.strokeStyle = isLight ? 'rgba(13, 148, 136, 0.52)' : 'rgba(45, 212, 191, 0.34)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(this.startX, ly)
      ctx.lineTo(this.width, ly)
      ctx.stroke()
      for (let c = 1; c < this.cols; c++) {
        const lx = this.startX + c * this.cellWidth
        ctx.fillStyle = isLight ? 'rgba(180, 83, 9, 0.58)' : 'rgba(180, 83, 9, 0.65)'
        ctx.fillRect(lx - 3.5, ly - 2, 7, 4)
        ctx.fillStyle = isLight ? 'rgba(251, 191, 36, 0.75)' : 'rgba(251, 191, 36, 0.55)'
        ctx.fillRect(lx - 1, ly - 0.8, 2, 1.6)
      }
    }
  }

  private drawStandardLaneLines(
    ctx: CanvasRenderingContext2D,
    isLight: boolean,
    isDwarvenWaterway: boolean,
  ): void {
    ctx.strokeStyle = getGridLaneGlowColor(this, isLight, isDwarvenWaterway)
    ctx.lineWidth = 1.2
    for (let r = 0; r <= this.rows; r++) {
      const ly = r * this.cellHeight
      ctx.beginPath()
      ctx.moveTo(this.startX, ly)
      ctx.lineTo(this.width, ly)
      ctx.stroke()
    }
    for (let c = 0; c <= this.cols; c++) {
      const lx = this.startX + c * this.cellWidth
      ctx.beginPath()
      ctx.moveTo(lx, 0)
      ctx.lineTo(lx, this.height)
      ctx.stroke()
    }
  }

  getCellFromCoordinates(x: number, y: number): { row: number; col: number } | null {
    if (x < this.startX || x >= this.width || y < 0 || y >= this.height) {
      return null
    }
    const col = Math.floor((x - this.startX) / this.cellWidth)
    const row = Math.floor(y / this.cellHeight)
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return null
    }
    return { row, col }
  }

  getCellCenter(row: number, col: number): { x: number; y: number } {
    return {
      x: this.startX + (col + 0.5) * this.cellWidth,
      y: (row + 0.5) * this.cellHeight,
    }
  }
}
