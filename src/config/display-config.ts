const MAX_EFFECTIVE_DPR = 2

/**
 * Returns devicePixelRatio capped to 2.0 so 3x–4x HiDPI displays do not incur
 * 9x–16x Canvas2D fill-rate and Gaussian shadow-blur penalties.
 * @returns Effective DPR clamped to [1, 2]
 */
export function getEffectiveDpr(): number {
  if (typeof window === 'undefined') {
    return 1
  }
  return Math.min(window.devicePixelRatio || 1, MAX_EFFECTIVE_DPR)
}
