import type { Grid } from '@/engine/Grid'
import type { GameState } from '@/types'

import type { IncomingLaneWarning, WaveKind } from '../types'
import type { GameSpriteCacheStore } from './sprite-caches'

export function drawIncomingLaneWarnings(
  ctx: CanvasRenderingContext2D,
  opts: {
    gameState: GameState
    laneWarnings: readonly IncomingLaneWarning[]
    grid: Grid
    width: number
  },
): void {
  const { gameState, laneWarnings, grid, width: w } = opts
  if (gameState !== 'playing' || laneWarnings.length === 0 || !grid) {
    return
  }
  const now = performance.now()
  const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'

  ctx.save()
  for (let i = 0; i < laneWarnings.length; i++) {
    const warning = laneWarnings[i]
    if (warning.row < 0 || warning.row >= grid.rows) {
      continue
    }

    const rowTop = warning.row * grid.cellHeight
    const rowH = grid.cellHeight
    const cy = rowTop + rowH * 0.5
    const elapsed = Math.max(0, warning.maxTimer - warning.timer)
    const fadeIn = Math.min(1, elapsed / 220)
    const fadeOut = Math.min(1, warning.timer / 320)
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut))
    const pulse = 0.7 + 0.3 * Math.sin(now * 0.011 + warning.row)

    ctx.save()
    ctx.globalAlpha = alpha

    const bandW = 78
    const bandGrad = ctx.createLinearGradient(w - bandW, cy, w, cy)
    bandGrad.addColorStop(0, 'rgba(0, 0, 0, 0)')
    if (warning.isHeavy) {
      bandGrad.addColorStop(
        1,
        isLight ? `rgba(220, 38, 38, ${0.22 * pulse})` : `rgba(239, 68, 68, ${0.3 * pulse})`,
      )
    } else {
      bandGrad.addColorStop(
        1,
        isLight ? `rgba(217, 119, 6, ${0.2 * pulse})` : `rgba(245, 158, 11, ${0.26 * pulse})`,
      )
    }
    ctx.fillStyle = bandGrad
    ctx.fillRect(w - bandW, rowTop + 4, bandW, Math.max(12, rowH - 8))

    const bx = w - 26 + Math.sin(now * 0.012) * 2.5
    const borderColor = warning.isHeavy
      ? isLight
        ? '#dc2626'
        : '#ff5252'
      : isLight
        ? '#d97706'
        : '#fbbf24'

    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(15, 23, 36, 0.92)'
    ctx.beginPath()
    ctx.roundRect(bx - 20, cy - 14, 40, 28, 8)
    ctx.fill()
    ctx.strokeStyle = warning.isHeavy
      ? `rgba(239, 68, 68, ${(0.28 * pulse).toFixed(2)})`
      : `rgba(245, 158, 11, ${(0.28 * pulse).toFixed(2)})`
    ctx.lineWidth = 6.5
    ctx.stroke()
    ctx.strokeStyle = borderColor
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = borderColor
    ctx.font = 'bold 13px "Outfit", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(warning.isHeavy ? '« ⚠' : '« ⚔', bx, cy + 0.5)

    ctx.restore()
  }
  ctx.restore()
}

export function drawWaveBanner(
  ctx: CanvasRenderingContext2D,
  opts: {
    waveBannerTimer: number
    waveBannerMaxTimer: number
    waveBannerKind: WaveKind
    waveBannerHeader: string
    waveBannerText: string
    width: number
    grid: Grid
    isLight: boolean
  },
): void {
  const {
    waveBannerTimer,
    waveBannerMaxTimer,
    waveBannerKind,
    waveBannerHeader,
    waveBannerText,
    width: w,
    grid,
    isLight,
  } = opts
  if (waveBannerTimer <= 0) {
    return
  }

  const cx = grid ? grid.startX + (w - grid.startX) / 2 : w / 2
  const isMajorOrFinal = waveBannerKind === 'major' || waveBannerKind === 'final'
  const maxTimer = Math.max(0.6, waveBannerMaxTimer)
  const elapsed = Math.max(0, maxTimer - waveBannerTimer)
  const fadeIn = Math.min(1, elapsed / 0.25)
  const fadeOut = Math.min(1, waveBannerTimer / 0.55)
  const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut))
  const cy = 56 - (1 - fadeIn) * 10
  const availableW = grid ? Math.max(300, w - grid.startX - 36) : Math.max(300, w - 36)
  const boxW = Math.min(540, availableW)
  const boxH = 64

  ctx.save()
  ctx.globalAlpha = alpha

  ctx.beginPath()
  ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 12)
  if (isMajorOrFinal) {
    ctx.fillStyle = isLight ? 'rgba(255, 241, 242, 0.96)' : 'rgba(25, 10, 10, 0.92)'
    ctx.fill()
    ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.22)' : 'rgba(255, 23, 68, 0.34)'
    ctx.lineWidth = 10
    ctx.stroke()
    ctx.strokeStyle = isLight ? '#dc2626' : '#ff3d00'
    ctx.lineWidth = 3
    ctx.stroke()
  } else {
    ctx.fillStyle = isLight ? 'rgba(255, 251, 235, 0.96)' : 'rgba(14, 22, 34, 0.92)'
    ctx.fill()
    ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.20)' : 'rgba(245, 158, 11, 0.28)'
    ctx.lineWidth = 8.5
    ctx.stroke()
    ctx.strokeStyle = isLight ? '#d97706' : '#f59e0b'
    ctx.lineWidth = 2.2
    ctx.stroke()
  }

  const headerText = waveBannerHeader || 'ᚱ ᚨ ᚷ ᚾ ᚨ ᚱ ᛟ ᚲ   ·   ᚹ ᚨ ᚱ ᚾ ᛁ ᚾ ᚷ'
  ctx.fillStyle = isMajorOrFinal
    ? isLight
      ? '#b91c1c'
      : '#ff6b6b'
    : isLight
      ? '#b45309'
      : '#fbbf24'
  ctx.font = 'bold 11.5px "Outfit", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(headerText, cx, cy - 14)

  ctx.fillStyle = isMajorOrFinal
    ? isLight
      ? '#7f1d1d'
      : '#ffffff'
    : isLight
      ? '#0f172a'
      : '#f8fafc'
  let fontSize = isMajorOrFinal ? 17.5 : 16.5
  ctx.font = `bold ${fontSize}px "Outfit", sans-serif`
  while (fontSize > 11.5 && ctx.measureText(waveBannerText).width > boxW - 36) {
    fontSize -= 0.5
    ctx.font = `bold ${fontSize}px "Outfit", sans-serif`
  }
  ctx.fillText(waveBannerText, cx, cy + 11)

  ctx.restore()
}

export function drawFimbulwinterFrost(
  ctx: CanvasRenderingContext2D,
  opts: {
    empowerment: number
    width: number
    height: number
    lastTime: number
    sprites: GameSpriteCacheStore
  },
): void {
  const intensity = Math.min(1, Math.max(0, (opts.empowerment - 0.75) / 4.5))
  if (intensity <= 0.02) {
    return
  }

  const { width: w, height: h, lastTime, sprites } = opts
  ctx.save()

  const vig = sprites.getFrostVignetteSprite()
  const s = 160
  const edgeSrc = 26
  const midSrc = s - edgeSrc * 2
  const edgeW = Math.ceil((w * edgeSrc) / s)
  const edgeH = Math.ceil((h * edgeSrc) / s)
  const midH = Math.max(0, h - edgeH * 2)
  ctx.globalAlpha = intensity
  ctx.drawImage(vig, 0, 0, s, edgeSrc, 0, 0, w, edgeH)
  ctx.drawImage(vig, 0, s - edgeSrc, s, edgeSrc, 0, h - edgeH, w, edgeH)
  if (midH > 0) {
    ctx.drawImage(vig, 0, edgeSrc, edgeSrc, midSrc, 0, edgeH, edgeW, midH)
    ctx.drawImage(vig, s - edgeSrc, edgeSrc, edgeSrc, midSrc, w - edgeW, edgeH, edgeW, midH)
  }
  ctx.globalAlpha = 1

  if (intensity >= 0.18) {
    const now = lastTime || 0
    const streakCount = Math.min(28, Math.floor(8 + intensity * 22))
    ctx.strokeStyle = `rgba(224, 242, 254, ${(0.12 + intensity * 0.26).toFixed(3)})`
    ctx.lineWidth = 1.4
    ctx.beginPath()
    for (let i = 0; i < streakCount; i++) {
      const seed = i * 137.5
      const speed = 0.42 + (i % 5) * 0.11 + intensity * 0.35
      const rawX = w + 120 - ((now * speed + seed * 19) % (w + 180))
      const rawY = ((seed * 43 + now * (0.06 + (i % 3) * 0.02)) % (h + 40)) - 20
      const len = 18 + (i % 4) * 9 + intensity * 22
      ctx.moveTo(rawX, rawY)
      ctx.lineTo(rawX - len, rawY + len * 0.16)
    }
    ctx.stroke()
  }

  ctx.restore()
}
