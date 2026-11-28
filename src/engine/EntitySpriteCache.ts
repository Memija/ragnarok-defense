import { getEffectiveDpr } from './GameConfig';

export interface SpriteBounds {
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
}

interface SpriteSheetEntry {
  key: string;
  dpr: number;
  frameCount: number;
  cols: number;
  boxW: number;
  boxH: number;
  slotPxW: number;
  slotPxH: number;
  baseCanvas: HTMLCanvasElement;
  baseCtx: CanvasRenderingContext2D;
  baseRendered: Uint8Array;
  frostCanvas: HTMLCanvasElement | null;
  frostCtx: CanvasRenderingContext2D | null;
  frostRendered: Uint8Array | null;
  bytes: number;
  lastUsedTick: number;
}

const MAX_SHEET_DIM = 2048;
const MAX_CACHE_BYTES = 192 * 1024 * 1024; // 192 MB soft LRU budget
const MAX_SPRITE_DPR = 1.5; // Cap animated sprite rasterization to 1.5x (44% smaller VRAM & blit bandwidth on 2x displays)

class EntitySpriteCacheManager {
  private entries = new Map<string, SpriteSheetEntry>();
  private totalBytes = 0;
  private tick = 0;

  clear() {
    this.entries.clear();
    this.totalBytes = 0;
  }

  private evictIfNeeded(incomingBytes: number, excludeKey?: string) {
    if (this.totalBytes + incomingBytes <= MAX_CACHE_BYTES) return;
    const sorted = Array.from(this.entries.values()).sort((a, b) => a.lastUsedTick - b.lastUsedTick);

    // Stage 1: Drop frost-tinted sheets from oldest entries first (keeps base sheets warm)
    for (let i = 0; i < sorted.length && this.totalBytes + incomingBytes > MAX_CACHE_BYTES; i++) {
      const victim = sorted[i];
      if (victim.key === excludeKey || !victim.frostCanvas) continue;
      const freed = victim.frostCanvas.width * victim.frostCanvas.height * 4;
      victim.frostCanvas = null;
      victim.frostCtx = null;
      victim.frostRendered = null;
      victim.bytes -= freed;
      this.totalBytes -= freed;
    }

    // Stage 2: Evict full least-recently-used entries only if still over budget
    for (let i = 0; i < sorted.length && this.totalBytes + incomingBytes > MAX_CACHE_BYTES; i++) {
      const victim = sorted[i];
      if (victim.key === excludeKey) continue;
      this.entries.delete(victim.key);
      this.totalBytes -= victim.bytes;
    }
  }

  private getOrCreateEntry(
    key: string,
    width: number,
    height: number,
    bounds: SpriteBounds,
    frameCount: number,
    dpr: number
  ): SpriteSheetEntry | null {
    const fullKey = `${key}|${dpr}`;
    const existing = this.entries.get(fullKey);
    if (existing) {
      existing.lastUsedTick = ++this.tick;
      return existing;
    }
    if (typeof document === 'undefined') return null;

    const boxW = width + bounds.padLeft + bounds.padRight;
    const boxH = height + bounds.padTop + bounds.padBottom;
    const slotPxW = Math.max(1, Math.ceil(boxW * dpr));
    const slotPxH = Math.max(1, Math.ceil(boxH * dpr));
    const cols = Math.max(1, Math.min(frameCount, Math.floor(MAX_SHEET_DIM / slotPxW)));
    const rows = Math.ceil(frameCount / cols);
    const canvasW = cols * slotPxW;
    const canvasH = rows * slotPxH;
    const bytes = canvasW * canvasH * 4;

    this.evictIfNeeded(bytes);

    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = canvasW;
    baseCanvas.height = canvasH;
    const baseCtx = baseCanvas.getContext('2d');
    if (!baseCtx) return null;

    const entry: SpriteSheetEntry = {
      key: fullKey,
      dpr,
      frameCount,
      cols,
      boxW,
      boxH,
      slotPxW,
      slotPxH,
      baseCanvas,
      baseCtx,
      baseRendered: new Uint8Array(frameCount),
      frostCanvas: null,
      frostCtx: null,
      frostRendered: null,
      bytes,
      lastUsedTick: ++this.tick
    };

    this.entries.set(fullKey, entry);
    this.totalBytes += bytes;
    return entry;
  }

  private ensureBaseSlot(
    entry: SpriteSheetEntry,
    frameIdx: number,
    originX: number,
    originY: number,
    bounds: SpriteBounds,
    bakeFn: (c: CanvasRenderingContext2D, frameIdx: number) => void
  ) {
    if (entry.baseRendered[frameIdx]) return;
    const col = frameIdx % entry.cols;
    const row = Math.floor(frameIdx / entry.cols);
    const sx = col * entry.slotPxW;
    const sy = row * entry.slotPxH;
    const bctx = entry.baseCtx;

    bctx.save();
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.beginPath();
    bctx.rect(sx, sy, entry.slotPxW, entry.slotPxH);
    bctx.clip();
    bctx.clearRect(sx, sy, entry.slotPxW, entry.slotPxH);
    bctx.translate(sx, sy);
    bctx.scale(entry.dpr, entry.dpr);
    bctx.translate(bounds.padLeft - originX, bounds.padTop - originY);
    bakeFn(bctx, frameIdx);
    bctx.restore();

    entry.baseRendered[frameIdx] = 1;
  }

  private ensureFrostSlot(entry: SpriteSheetEntry, frameIdx: number) {
    if (!entry.frostCanvas) {
      const bytes = entry.baseCanvas.width * entry.baseCanvas.height * 4;
      this.evictIfNeeded(bytes, entry.key);
      const fc = document.createElement('canvas');
      fc.width = entry.baseCanvas.width;
      fc.height = entry.baseCanvas.height;
      const fctx = fc.getContext('2d');
      if (!fctx) return;
      entry.frostCanvas = fc;
      entry.frostCtx = fctx;
      entry.frostRendered = new Uint8Array(entry.frameCount);
      entry.bytes += bytes;
      this.totalBytes += bytes;
    }
    if (!entry.frostCtx || !entry.frostRendered || entry.frostRendered[frameIdx]) return;

    const col = frameIdx % entry.cols;
    const row = Math.floor(frameIdx / entry.cols);
    const sx = col * entry.slotPxW;
    const sy = row * entry.slotPxH;
    const fctx = entry.frostCtx;

    fctx.save();
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.beginPath();
    fctx.rect(sx, sy, entry.slotPxW, entry.slotPxH);
    fctx.clip();
    fctx.clearRect(sx, sy, entry.slotPxW, entry.slotPxH);
    fctx.drawImage(
      entry.baseCanvas,
      sx, sy, entry.slotPxW, entry.slotPxH,
      sx, sy, entry.slotPxW, entry.slotPxH
    );
    fctx.globalCompositeOperation = 'source-atop';
    const fg = fctx.createLinearGradient(0, sy, 0, sy + entry.slotPxH);
    fg.addColorStop(0, 'rgba(186, 230, 253, 0.5)');
    fg.addColorStop(0.5, 'rgba(56, 189, 248, 0.42)');
    fg.addColorStop(1, 'rgba(14, 116, 144, 0.46)');
    fctx.fillStyle = fg;
    fctx.fillRect(sx, sy, entry.slotPxW, entry.slotPxH);
    fctx.restore();

    entry.frostRendered[frameIdx] = 1;
  }

  drawCached(
    ctx: CanvasRenderingContext2D,
    key: string,
    x: number,
    y: number,
    width: number,
    height: number,
    bounds: SpriteBounds,
    frameCount: number,
    frameIndex: number,
    isSlowed: boolean,
    flashAlpha: number,
    bakeFn: (c: CanvasRenderingContext2D, frameIdx: number) => void
  ): boolean {
    const dpr = Math.min(getEffectiveDpr(), MAX_SPRITE_DPR);
    const safeCount = Math.max(1, frameCount);
    const safeIdx = ((frameIndex % safeCount) + safeCount) % safeCount;
    const entry = this.getOrCreateEntry(key, width, height, bounds, safeCount, dpr);
    if (!entry) return false;

    this.ensureBaseSlot(entry, safeIdx, x, y, bounds, bakeFn);
    if (isSlowed) {
      this.ensureFrostSlot(entry, safeIdx);
    }

    const col = safeIdx % entry.cols;
    const row = Math.floor(safeIdx / entry.cols);
    const sx = col * entry.slotPxW;
    const sy = row * entry.slotPxH;
    const dx = x - bounds.padLeft;
    const dy = y - bounds.padTop;

    const mainSheet = isSlowed && entry.frostCanvas ? entry.frostCanvas : entry.baseCanvas;
    ctx.drawImage(
      mainSheet,
      sx, sy, entry.slotPxW, entry.slotPxH,
      dx, dy, entry.boxW, entry.boxH
    );

    if (flashAlpha > 0.01) {
      // Additive self-brightening (equivalent to brightness(1 + flashAlpha)):
      // gives crisp hit feedback while preserving dark outlines, colors, and ground shadows without chalky white washout!
      const prevOp = ctx.globalCompositeOperation;
      const prevAlpha = ctx.globalAlpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = prevAlpha * flashAlpha;
      ctx.drawImage(
        mainSheet,
        sx, sy, entry.slotPxW, entry.slotPxH,
        dx, dy, entry.boxW, entry.boxH
      );
      ctx.globalAlpha = prevAlpha;
      ctx.globalCompositeOperation = prevOp;
    }

    return true;
  }
}

export const EntitySpriteCache = new EntitySpriteCacheManager();
