import type { DefenderInfo } from '@/data'
import { getDefenderInfo } from '@/data'
import type { Grid } from '@/engine/Grid'
import type { Attacker } from '@/entities/Attacker'
import type { Defender } from '@/entities/Defender'
import { t } from '@/i18n'
import type { FloatingText } from '@/types'

import type { DyingEnemyVisual } from '../types'
import type { GameSpriteCacheStore } from './sprite-caches'
import { MOTE_SPRITE_LOGICAL } from './sprite-caches'

const PREVIEW_RUNES = ['ᚱ', 'ᚨ', 'ᚷ', 'ᚾ', 'ᚨ', 'ᚱ'] as const
const DASH_8_8 = [8, 8]

export class SummoningPreviewCache {
  private key = ''
  private info: DefenderInfo | undefined = undefined

  getInfo(selectedUnit: string, realm: string): DefenderInfo | undefined {
    const langKey = (typeof document !== 'undefined' && document.body?.dataset.lang) || 'en'
    const pKey = `${selectedUnit}|${realm}|${langKey}`
    if (this.key !== pKey) {
      this.key = pKey
      this.info = getDefenderInfo(selectedUnit, realm, false)
    }
    return this.info
  }
}

export function drawSummoningPreview(
  ctx: CanvasRenderingContext2D,
  opts: {
    selectedUnit: string | null
    hoverCell: { row: number; col: number } | null
    grid: Grid
    width: number
    realm: string
    isLight: boolean
    defenders: readonly Defender[]
    previewCache: SummoningPreviewCache
  },
): void {
  const { selectedUnit, hoverCell, grid, width, realm, isLight, defenders, previewCache } = opts
  if (!selectedUnit || !hoverCell) {
    return
  }

  const { row, col } = hoverCell
  const cellW = grid.cellWidth
  const cellH = grid.cellHeight
  const cx = grid.startX + col * cellW
  const cy = row * cellH

  const occupant = defenders.find((d) => d.row === row && d.col === col)
  const isOccupied = !!occupant
  const now = performance.now() / 1000

  ctx.save()

  if (selectedUnit === 'shovel') {
    if (isOccupied) {
      ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.28)' : 'rgba(255, 23, 68, 0.32)'
      ctx.lineWidth = 7.5
      ctx.strokeRect(cx + 8, cy + 8, cellW - 16, cellH - 16)
      ctx.strokeStyle = isLight ? '#dc2626' : '#ff3d00'
      ctx.lineWidth = 2.5
      ctx.strokeRect(cx + 8, cy + 8, cellW - 16, cellH - 16)

      const cornerSize = 14
      ctx.fillStyle = isLight ? '#dc2626' : '#ff3d00'
      ctx.fillRect(cx + 4, cy + 4, cornerSize, 3)
      ctx.fillRect(cx + 4, cy + 4, 3, cornerSize)
      ctx.fillRect(cx + cellW - 4 - cornerSize, cy + 4, cornerSize, 3)
      ctx.fillRect(cx + cellW - 7, cy + 4, 3, cornerSize)
      ctx.fillRect(cx + 4, cy + cellH - 7, cornerSize, 3)
      ctx.fillRect(cx + 4, cy + cellH - 4 - cornerSize, 3, cornerSize)
      ctx.fillRect(cx + cellW - 4 - cornerSize, cy + cellH - 7, cornerSize, 3)
      ctx.fillRect(cx + cellW - 7, cy + cellH - 4 - cornerSize, 3, cornerSize)

      ctx.fillStyle = isLight ? 'rgba(254, 242, 242, 0.96)' : 'rgba(20, 10, 10, 0.9)'
      ctx.strokeStyle = isLight ? '#dc2626' : '#ff3d00'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.roundRect(cx + cellW / 2 - 45, cy - 14, 90, 22, 6)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = isLight ? '#b91c1c' : '#ff5252'
      ctx.font = 'bold 10px "Outfit", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`⛏️ ${t('remove') || 'Demolish'}`, cx + cellW / 2, cy - 3)
    }
  } else if (isOccupied) {
    ctx.fillStyle = isLight ? 'rgba(254, 226, 226, 0.45)' : 'rgba(211, 47, 47, 0.2)'
    ctx.beginPath()
    ctx.roundRect(cx + 6, cy + 6, cellW - 12, cellH - 12, 10)
    ctx.fill()
    ctx.strokeStyle = 'rgba(211, 47, 47, 0.28)'
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.85)' : 'rgba(255, 82, 82, 0.8)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = isLight ? '#b91c1c' : '#ff5252'
    ctx.font = 'bold 11px "Outfit", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`⛔ ${t('occupied')}`, cx + cellW / 2, cy + cellH / 2)
  } else {
    const defenderInfo = previewCache.getInfo(selectedUnit, realm)
    const isTower = defenderInfo?.category !== 'plants'
    const pulse = (Math.sin(now * 4) + 1) / 2

    const ringColor = isTower
      ? isLight
        ? `rgba(2, 132, 199, ${0.7 + pulse * 0.3})`
        : `rgba(56, 189, 248, ${0.6 + pulse * 0.4})`
      : isLight
        ? `rgba(22, 163, 74, ${0.7 + pulse * 0.3})`
        : `rgba(129, 199, 132, ${0.6 + pulse * 0.4})`

    ctx.fillStyle = isTower
      ? isLight
        ? `rgba(2, 132, 199, ${0.08 + pulse * 0.06})`
        : `rgba(56, 189, 248, ${0.12 + pulse * 0.08})`
      : isLight
        ? `rgba(22, 163, 74, ${0.08 + pulse * 0.06})`
        : `rgba(76, 175, 80, ${0.12 + pulse * 0.08})`
    ctx.beginPath()
    ctx.roundRect(cx + 6, cy + 6, cellW - 12, cellH - 12, 10)
    ctx.fill()
    ctx.strokeStyle = isTower
      ? `rgba(56, 189, 248, ${(0.2 + pulse * 0.16).toFixed(2)})`
      : `rgba(74, 222, 128, ${(0.2 + pulse * 0.16).toFixed(2)})`
    ctx.lineWidth = 7 + pulse * 3
    ctx.stroke()
    ctx.strokeStyle = ringColor
    ctx.lineWidth = 2
    ctx.stroke()

    const centerX = cx + cellW / 2
    const centerY = cy + cellH / 2
    const radius = 32

    ctx.save()
    ctx.translate(centerX, centerY)
    ctx.rotate((now * 0.8) % (Math.PI * 2))
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.strokeStyle = isTower
      ? isLight
        ? 'rgba(2, 132, 199, 0.75)'
        : 'rgba(56, 189, 248, 0.75)'
      : isLight
        ? 'rgba(180, 83, 9, 0.75)'
        : 'rgba(212, 175, 55, 0.7)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = isLight
      ? isTower
        ? '#0369a1'
        : '#854d0e'
      : isTower
        ? 'rgba(224, 242, 254, 0.9)'
        : 'rgba(255, 215, 0, 0.85)'
    ctx.font = 'bold 11px serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let idx = 0; idx < PREVIEW_RUNES.length; idx++) {
      const angle = (idx * Math.PI) / 3
      ctx.fillText(
        PREVIEW_RUNES[idx],
        Math.cos(angle) * (radius - 8),
        Math.sin(angle) * (radius - 8),
      )
    }
    ctx.restore()

    if (
      !selectedUnit.startsWith('sunflower') &&
      selectedUnit !== 'wallnut' &&
      selectedUnit !== 'potatomine'
    ) {
      ctx.save()
      ctx.strokeStyle = isTower
        ? isLight
          ? 'rgba(2, 132, 199, 0.45)'
          : 'rgba(56, 189, 248, 0.4)'
        : isLight
          ? 'rgba(22, 163, 74, 0.4)'
          : 'rgba(129, 199, 132, 0.35)'
      ctx.lineWidth = 2
      ctx.setLineDash(DASH_8_8)
      ctx.beginPath()
      ctx.moveTo(centerX + 30, centerY)
      ctx.lineTo(width - 20, centerY)
      ctx.stroke()
      ctx.restore()
    }

    ctx.globalAlpha = 0.85 + pulse * 0.15
    ctx.fillStyle = isLight ? (isTower ? '#0369a1' : '#15803d') : isTower ? '#38bdf8' : '#81c784'
    ctx.font = 'bold 12px "Outfit", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const unitName = defenderInfo
      ? defenderInfo.name
      : selectedUnit.charAt(0).toUpperCase() + selectedUnit.slice(1)
    const actionTemplate = isTower
      ? t('action_build') || '✦ Build {name} ✦'
      : t('action_plant') || '✦ Plant {name} ✦'
    ctx.fillText(actionTemplate.replace('{name}', unitName), centerX, cy + cellH - 12)
  }

  ctx.restore()
}

export function drawStatusAilments(
  ctx: CanvasRenderingContext2D,
  attackers: readonly Attacker[],
): void {
  const now = performance.now() / 1000

  for (let ai = 0; ai < attackers.length; ai++) {
    const zombie = attackers[ai]
    if (!zombie.isSlowed && !zombie.isStunned) {
      continue
    }
    const zcx = zombie.x + zombie.width * 0.5
    const zcy = zombie.y + zombie.height * 0.5

    if (zombie.isSlowed) {
      const baseY = zombie.y + zombie.height
      ctx.save()
      ctx.fillStyle = 'rgba(0, 229, 255, 0.85)'
      ctx.beginPath()
      for (let idx = 0; idx < 3; idx++) {
        const offset = (idx - 1) * 15
        const spikeH = 8 + (idx % 2) * 5
        ctx.moveTo(zcx + offset - 4, baseY)
        ctx.lineTo(zcx + offset, baseY - spikeH)
        ctx.lineTo(zcx + offset + 4, baseY)
        ctx.closePath()
      }
      ctx.fill()

      ctx.fillStyle = '#84ffff'
      ctx.beginPath()
      for (let i = 0; i < 3; i++) {
        const fx = zcx + Math.sin(now * 3 + i * 2) * 20
        const fy = zcy + Math.cos(now * 3 + i * 2) * 25
        ctx.moveTo(fx + 2, fy)
        ctx.arc(fx, fy, 2, 0, Math.PI * 2)
      }
      ctx.fill()
      ctx.restore()
    }

    if (zombie.isStunned) {
      ctx.save()
      ctx.fillStyle = '#fff59d'
      ctx.fillRect(zcx - 10, zombie.y - 12, 20, 10)
      ctx.strokeStyle = '#fbc02d'
      ctx.lineWidth = 1
      ctx.strokeRect(zcx - 10, zombie.y - 12, 20, 10)

      ctx.fillStyle = '#ffd700'
      ctx.font = 'bold 12px serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < 3; i++) {
        const angle = now * 4 + (i * Math.PI * 2) / 3
        ctx.fillText('★', zcx + Math.cos(angle) * 16, zombie.y - 18 + Math.sin(angle) * 6)
      }
      ctx.restore()
    }
  }
}

export function drawDyingEnemies(
  ctx: CanvasRenderingContext2D,
  dyingEnemies: readonly DyingEnemyVisual[],
  sprites: GameSpriteCacheStore,
): void {
  if (dyingEnemies.length === 0) {
    return
  }
  for (let i = 0; i < dyingEnemies.length; i++) {
    const de = dyingEnemies[i]
    const p = Math.min(1, de.timer / de.duration)
    ctx.save()
    ctx.globalAlpha = Math.max(0, 1 - p * 0.94)
    de.attacker.draw(ctx)
    ctx.restore()

    const wispAlpha = Math.max(0, (1 - p) * 0.85)
    if (wispAlpha > 0.02) {
      const sprite = sprites.getMoteSprite(de.soulColor, de.soulColor, 10)
      const driftX = de.soulX + Math.sin(de.timer * 0.018) * 5
      const sz = (MOTE_SPRITE_LOGICAL * (3.6 * (1 - p * 0.4))) / 4
      ctx.save()
      ctx.globalAlpha = wispAlpha
      ctx.drawImage(sprite, driftX - sz * 0.5, de.soulY - sz * 0.5, sz, sz)
      ctx.restore()
    }
  }
}

export function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  floatingTexts: readonly FloatingText[],
  sprites: GameSpriteCacheStore,
  isLight: boolean,
): void {
  if (floatingTexts.length === 0) {
    return
  }
  ctx.save()
  for (let i = 0; i < floatingTexts.length; i++) {
    const ft = floatingTexts[i]
    if (ft.alpha <= 0.01) {
      continue
    }
    const stamp = sprites.getFloaterStamp(ctx, ft, isLight)
    ctx.globalAlpha = ft.alpha
    ctx.drawImage(stamp.canvas, ft.x - stamp.w * 0.5, ft.y - stamp.h * 0.5, stamp.w, stamp.h)
  }
  ctx.restore()
}
