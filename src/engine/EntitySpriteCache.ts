import { getEffectiveDpr } from '@/config'

export interface SpriteBounds {
  padLeft: number
  padRight: number
  padTop: number
  padBottom: number
}

export interface SpriteDrawRequest {
  key: string
  x: number
  y: number
  width: number
  height: number
  bounds: SpriteBounds
  frameCount: number
  frameIndex: number
  isSlowed: boolean
  flashAlpha: number
  bakeFn: (c: CanvasRenderingContext2D, frameIdx: number) => void
}

interface SpriteSheetEntry {
  key: string
  dpr: number
  frameCount: number
  cols: number
  boxW: number
  boxH: number
  slotPxW: number
  slotPxH: number
  baseCanvas: HTMLCanvasElement
  baseCtx: CanvasRenderingContext2D
  baseRendered: Uint8Array
  frostCanvas: HTMLCanvasElement | null
  frostCtx: CanvasRenderingContext2D | null
  frostRendered: Uint8Array | null
  bytes: number
  lastUsedTick: number
}

const MAX_SHEET_DIM = 2048
const MAX_CACHE_BYTES = 192 * 1024 * 1024
const MAX_SPRITE_DPR = 1.5

class EntitySpriteCacheManager {
  private entries = new Map<string, SpriteSheetEntry>()
  private totalBytes = 0
  private tick = 0

  clear(): void {
    this.entries.clear()
    this.totalBytes = 0
  }

  private evictIfNeeded(incomingBytes: number, excludeKey?: string): void {
    if (this.totalBytes + incomingBytes <= MAX_CACHE_BYTES) {
      return
    }
    const sorted = Array.from(this.entries.values()).sort((a, b) => a.lastUsedTick - b.lastUsedTick)

    for (let i = 0; i < sorted.length && this.totalBytes + incomingBytes > MAX_CACHE_BYTES; i++) {
      const victim = sorted[i]
      if (victim.key === excludeKey || !victim.frostCanvas) {
        continue
      }
      const freed = victim.frostCanvas.width * victim.frostCanvas.height * 4
      victim.frostCanvas = null
      victim.frostCtx = null
      victim.frostRendered = null
      victim.bytes -= freed
      this.totalBytes -= freed
    }

    for (let i = 0; i < sorted.length && this.totalBytes + incomingBytes > MAX_CACHE_BYTES; i++) {
      const victim = sorted[i]
      if (victim.key === excludeKey) {
        continue
      }
      this.entries.delete(victim.key)
      this.totalBytes -= victim.bytes
    }
  }

  private getOrCreateEntry(
    req: SpriteDrawRequest,
    safeCount: number,
    dpr: number,
  ): SpriteSheetEntry | null {
    const fullKey = `${req.key}|${dpr}`
    const existing = this.entries.get(fullKey)
    if (existing) {
      existing.lastUsedTick = ++this.tick
      return existing
    }
    if (typeof document === 'undefined') {
      return null
    }

    const boxW = req.width + req.bounds.padLeft + req.bounds.padRight
    const boxH = req.height + req.bounds.padTop + req.bounds.padBottom
    const slotPxW = Math.max(1, Math.ceil(boxW * dpr))
    const slotPxH = Math.max(1, Math.ceil(boxH * dpr))
    const cols = Math.max(1, Math.min(safeCount, Math.floor(MAX_SHEET_DIM / slotPxW)))
    const rows = Math.ceil(safeCount / cols)
    const canvasW = cols * slotPxW
    const canvasH = rows * slotPxH
    const bytes = canvasW * canvasH * 4

    this.evictIfNeeded(bytes)

    const baseCanvas = document.createElement('canvas')
    baseCanvas.width = canvasW
    baseCanvas.height = canvasH
    const baseCtx = baseCanvas.getContext('2d')
    if (!baseCtx) {
      return null
    }

    const entry: SpriteSheetEntry = {
      key: fullKey,
      dpr,
      frameCount: safeCount,
      cols,
      boxW,
      boxH,
      slotPxW,
      slotPxH,
      baseCanvas,
      baseCtx,
      baseRendered: new Uint8Array(safeCount),
      frostCanvas: null,
      frostCtx: null,
      frostRendered: null,
      bytes,
      lastUsedTick: ++this.tick,
    }

    this.entries.set(fullKey, entry)
    this.totalBytes += bytes
    return entry
  }

  private ensureBaseSlot(entry: SpriteSheetEntry, frameIdx: number, req: SpriteDrawRequest): void {
    if (entry.baseRendered[frameIdx]) {
      return
    }
    const col = frameIdx % entry.cols
    const row = Math.floor(frameIdx / entry.cols)
    const sx = col * entry.slotPxW
    const sy = row * entry.slotPxH
    const bctx = entry.baseCtx

    bctx.save()
    bctx.setTransform(1, 0, 0, 1, 0, 0)
    bctx.beginPath()
    bctx.rect(sx, sy, entry.slotPxW, entry.slotPxH)
    bctx.clip()
    bctx.clearRect(sx, sy, entry.slotPxW, entry.slotPxH)
    bctx.translate(sx, sy)
    bctx.scale(entry.dpr, entry.dpr)
    bctx.translate(req.bounds.padLeft - req.x, req.bounds.padTop - req.y)
    req.bakeFn(bctx, frameIdx)
    bctx.restore()

    entry.baseRendered[frameIdx] = 1
  }

  private ensureFrostSlot(entry: SpriteSheetEntry, frameIdx: number): void {
    if (!entry.frostCanvas) {
      const bytes = entry.baseCanvas.width * entry.baseCanvas.height * 4
      this.evictIfNeeded(bytes, entry.key)
      const fc = document.createElement('canvas')
      fc.width = entry.baseCanvas.width
      fc.height = entry.baseCanvas.height
      const fctx = fc.getContext('2d')
      if (!fctx) {
        return
      }
      entry.frostCanvas = fc
      entry.frostCtx = fctx
      entry.frostRendered = new Uint8Array(entry.frameCount)
      entry.bytes += bytes
      this.totalBytes += bytes
    }
    if (!entry.frostCtx || !entry.frostRendered || entry.frostRendered[frameIdx]) {
      return
    }

    const col = frameIdx % entry.cols
    const row = Math.floor(frameIdx / entry.cols)
    const sx = col * entry.slotPxW
    const sy = row * entry.slotPxH
    const fctx = entry.frostCtx

    fctx.save()
    fctx.setTransform(1, 0, 0, 1, 0, 0)
    fctx.beginPath()
    fctx.rect(sx, sy, entry.slotPxW, entry.slotPxH)
    fctx.clip()
    fctx.clearRect(sx, sy, entry.slotPxW, entry.slotPxH)
    fctx.drawImage(
      entry.baseCanvas,
      sx,
      sy,
      entry.slotPxW,
      entry.slotPxH,
      sx,
      sy,
      entry.slotPxW,
      entry.slotPxH,
    )
    fctx.globalCompositeOperation = 'source-atop'
    const fg = fctx.createLinearGradient(0, sy, 0, sy + entry.slotPxH)
    fg.addColorStop(0, 'rgba(186, 230, 253, 0.5)')
    fg.addColorStop(0.5, 'rgba(56, 189, 248, 0.42)')
    fg.addColorStop(1, 'rgba(14, 116, 144, 0.46)')
    fctx.fillStyle = fg
    fctx.fillRect(sx, sy, entry.slotPxW, entry.slotPxH)
    fctx.restore()

    entry.frostRendered[frameIdx] = 1
  }

  drawCached(ctx: CanvasRenderingContext2D, req: SpriteDrawRequest): boolean {
    const dpr = Math.min(getEffectiveDpr(), MAX_SPRITE_DPR)
    const safeCount = Math.max(1, req.frameCount)
    const safeIdx = ((req.frameIndex % safeCount) + safeCount) % safeCount
    const entry = this.getOrCreateEntry(req, safeCount, dpr)
    if (!entry) {
      return false
    }

    this.ensureBaseSlot(entry, safeIdx, req)
    if (req.isSlowed) {
      this.ensureFrostSlot(entry, safeIdx)
    }

    const col = safeIdx % entry.cols
    const row = Math.floor(safeIdx / entry.cols)
    const sx = col * entry.slotPxW
    const sy = row * entry.slotPxH
    const dx = req.x - req.bounds.padLeft
    const dy = req.y - req.bounds.padTop

    const mainSheet = req.isSlowed && entry.frostCanvas ? entry.frostCanvas : entry.baseCanvas
    ctx.drawImage(mainSheet, sx, sy, entry.slotPxW, entry.slotPxH, dx, dy, entry.boxW, entry.boxH)

    if (req.flashAlpha > 0.01) {
      const prevOp = ctx.globalCompositeOperation
      const prevAlpha = ctx.globalAlpha
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = prevAlpha * req.flashAlpha
      ctx.drawImage(mainSheet, sx, sy, entry.slotPxW, entry.slotPxH, dx, dy, entry.boxW, entry.boxH)
      ctx.globalAlpha = prevAlpha
      ctx.globalCompositeOperation = prevOp
    }

    return true
  }
}

export const EntitySpriteCache = new EntitySpriteCacheManager()
