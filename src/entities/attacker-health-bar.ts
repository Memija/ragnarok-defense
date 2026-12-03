import type { EnemyArmorStyle, EnemyVisualKind } from './Attacker'

export interface AttackerHealthBarState {
  x: number
  y: number
  width: number
  health: number
  maxHealth: number
  trailHealth: number
  lastDamageTimer: number
  markedForDeletion: boolean
  enemyKind: EnemyVisualKind
  armorStyle: EnemyArmorStyle
  armorThreshold: number
  headClearance: number
  hasArmor: boolean
}

const LEFT_CORNERS: [number, number, number, number] = [2, 0, 0, 2]
const RIGHT_CORNERS: [number, number, number, number] = [0, 2, 2, 0]

let attackerHpGradHigh: CanvasGradient | null = null
let attackerHpGradLow: CanvasGradient | null = null
let baseArmorHpGrad: CanvasGradient | null = null
const armorGrads: Partial<Record<EnemyArmorStyle, CanvasGradient>> = {}

function getArmorBorderStroke(style: EnemyArmorStyle): string {
  switch (style) {
    case 'iron_bucket':
      return 'rgba(203, 213, 225, 0.8)'
    case 'tower_shield':
      return 'rgba(56, 189, 248, 0.85)'
    case 'frost_helm':
      return 'rgba(186, 230, 253, 0.9)'
    case 'runic_plate':
      return 'rgba(250, 204, 21, 0.9)'
    default:
      return 'rgba(245, 158, 11, 0.8)'
  }
}

function getArmorGradient(ctx: CanvasRenderingContext2D, style: EnemyArmorStyle): CanvasGradient {
  let armGrad = armorGrads[style]
  if (armGrad) {
    return armGrad
  }
  armGrad = ctx.createLinearGradient(14, 0, 58, 0)
  if (style === 'iron_bucket') {
    armGrad.addColorStop(0, '#64748b')
    armGrad.addColorStop(0.5, '#cbd5e1')
    armGrad.addColorStop(1, '#f8fafc')
  } else if (style === 'tower_shield') {
    armGrad.addColorStop(0, '#0284c7')
    armGrad.addColorStop(0.5, '#38bdf8')
    armGrad.addColorStop(1, '#bae6fd')
  } else if (style === 'frost_helm') {
    armGrad.addColorStop(0, '#0369a1')
    armGrad.addColorStop(0.5, '#7dd3fc')
    armGrad.addColorStop(1, '#f0f9ff')
  } else if (style === 'runic_plate') {
    armGrad.addColorStop(0, '#991b1b')
    armGrad.addColorStop(0.45, '#d97706')
    armGrad.addColorStop(1, '#fef08a')
  } else {
    armGrad.addColorStop(0, '#b45309')
    armGrad.addColorStop(0.5, '#f59e0b')
    armGrad.addColorStop(1, '#fef08a')
  }
  armorGrads[style] = armGrad
  return armGrad
}

/**
 * Renders the segmented iron-framed health & armor integrity bar above an attacker.
 */
export function drawAttackerHealthBar(
  ctx: CanvasRenderingContext2D,
  state: AttackerHealthBarState,
): void {
  if (state.health >= state.maxHealth || state.lastDamageTimer <= 0 || state.markedForDeletion) {
    return
  }

  ctx.save()
  const isColossal =
    state.enemyKind === 'troll' ||
    state.enemyKind === 'frost_giant' ||
    state.enemyKind === 'magma_juggernaut' ||
    state.enemyKind === 'draugr_jarl'
  const barW = Math.min(58, Math.max(36, state.width * 0.84))
  const barH = isColossal ? 6.5 : 5
  const bx = state.x + (state.width - barW) / 2
  const by = state.y - state.headClearance
  const pct = Math.max(0, Math.min(1, state.health / state.maxHealth))
  const trailPct = Math.max(pct, Math.min(1, state.trailHealth / state.maxHealth))
  const alpha = Math.min(1, state.lastDamageTimer / 500)

  ctx.translate(bx, by)
  ctx.globalAlpha = alpha

  ctx.fillStyle = 'rgba(9, 13, 22, 0.9)'
  ctx.strokeStyle = state.hasArmor
    ? getArmorBorderStroke(state.armorStyle)
    : 'rgba(239, 68, 68, 0.65)'
  ctx.lineWidth = 1.1
  ctx.beginPath()
  ctx.roundRect(-1.5, -1.5, barW + 3, barH + 3, 3)
  ctx.fill()
  ctx.stroke()

  if (trailPct > pct + 0.005) {
    ctx.fillStyle = 'rgba(255, 241, 242, 0.78)'
    ctx.beginPath()
    ctx.roundRect(0, 0, barW * trailPct, barH, 2)
    ctx.fill()
  }

  if (state.hasArmor) {
    const baseW = barW * (state.armorThreshold / state.maxHealth)
    const armorW = Math.max(0, barW * pct - baseW)
    if (!baseArmorHpGrad) {
      const g = ctx.createLinearGradient(0, 0, 28, 0)
      g.addColorStop(0, '#991b1b')
      g.addColorStop(1, '#ef4444')
      baseArmorHpGrad = g
    }
    ctx.fillStyle = baseArmorHpGrad
    ctx.beginPath()
    ctx.roundRect(0, 0, baseW, barH, LEFT_CORNERS)
    ctx.fill()

    if (armorW > 0.5) {
      ctx.fillStyle = getArmorGradient(ctx, state.armorStyle)
      ctx.beginPath()
      ctx.roundRect(baseW, 0, armorW, barH, RIGHT_CORNERS)
      ctx.fill()
    }

    ctx.fillStyle = '#020617'
    ctx.fillRect(baseW - 0.6, -0.5, 1.2, barH + 1)
  } else {
    if (pct > 0.35) {
      if (!attackerHpGradHigh) {
        const g = ctx.createLinearGradient(0, 0, 58, 0)
        g.addColorStop(0, '#b91c1c')
        g.addColorStop(0.6, '#ef4444')
        g.addColorStop(1, '#fb7185')
        attackerHpGradHigh = g
      }
      ctx.fillStyle = attackerHpGradHigh
    } else {
      if (!attackerHpGradLow) {
        const g = ctx.createLinearGradient(0, 0, 58, 0)
        g.addColorStop(0, '#7f1d1d')
        g.addColorStop(1, '#dc2626')
        attackerHpGradLow = g
      }
      ctx.fillStyle = attackerHpGradLow
    }
    ctx.beginPath()
    ctx.roundRect(0, 0, barW * pct, barH, 2)
    ctx.fill()
  }

  ctx.restore()
}
