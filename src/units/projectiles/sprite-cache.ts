import { getEffectiveDpr } from '@/config'

/**
 * Creates a lazy HiDPI offscreen sprite cache keyed by the current effective DPR.
 * Gracefully returns an unrendered canvas if a 2D context is unavailable.
 * @param logicalW - Logical CSS width of the cached sprite
 * @param logicalH - Logical CSS height of the cached sprite
 * @param render - Drawing callback receiving the scaled 2D context
 * @returns Getter returning the cached canvas for the active DPR
 */
export function createDprSpriteCache(
  logicalW: number,
  logicalH: number,
  render: (ctx: CanvasRenderingContext2D) => void,
): () => HTMLCanvasElement {
  let sprite: HTMLCanvasElement | null = null
  let spriteDpr = 0

  return () => {
    const dpr = getEffectiveDpr()
    if (sprite && spriteDpr === dpr) {
      return sprite
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(logicalW * dpr)
    canvas.height = Math.ceil(logicalH * dpr)
    const sctx = canvas.getContext('2d')
    if (!sctx) {
      return canvas
    }
    sctx.scale(dpr, dpr)
    render(sctx)
    sprite = canvas
    spriteDpr = dpr
    return canvas
  }
}
