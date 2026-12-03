import type { Attacker } from '@/entities/Attacker'
import type { GameState } from '@/types'

import { drawDwarfParapetActions } from './waterway-dwarf-actions'

const TAU = Math.PI * 2

export type DwarfAction =
  'victory' | 'defeat' | 'command' | 'horn' | 'danger_crank' | 'crank' | 'spyglass' | 'hammer_tune'

export interface WaterwayDwarfParams {
  bastionCenterX: number
  balconyFloorY: number
  embW: number
  time: number
  attackers: readonly Attacker[]
  gridStartX: number
  gridCellWidth: number
  gameState: GameState
  odinCommandTimer: number
  waveBannerTimer: number
}

export interface DwarfPose {
  action: DwarfAction
  cycle: number
  hasEnemies: boolean
  closestX: number
  closestCenterY: number
  leanX: number
  bodyX: number
  bodyY: number
  headTilt: number
  gazeX: number
  gazeY: number
  wheelAngle: number
  browFierce: boolean
  baseX: number
  parapetTop: number
  valveX: number
  valveY: number
  valveR: number
  couplingX: number
  couplingY: number
}

function resolveDwarfPose(p: WaterwayDwarfParams): DwarfPose {
  const parapetTop = p.balconyFloorY - 14
  const baseX = p.bastionCenterX
  const baseY = parapetTop

  let closestX = Infinity
  let closestCenterY = p.balconyFloorY
  for (let i = 0; i < p.attackers.length; i++) {
    const a = p.attackers[i]
    if (!a.markedForDeletion && a.health > 0 && a.x < closestX) {
      closestX = a.x
      closestCenterY = a.y + a.height * 0.5
    }
  }
  const hasEnemies = closestX < Infinity
  const isDanger = hasEnemies && closestX < p.gridStartX + p.gridCellWidth * 2.4

  const cycle = p.time % 12.0
  let action: DwarfAction
  if (p.gameState === 'victory') {
    action = 'victory'
  } else if (p.gameState === 'defeat') {
    action = 'defeat'
  } else if (p.odinCommandTimer > 0) {
    action = 'command'
  } else if (p.waveBannerTimer > 0) {
    action = 'horn'
  } else if (isDanger) {
    action = 'danger_crank'
  } else if (cycle < 5.2) {
    action = 'crank'
  } else if (cycle < 8.8) {
    action = 'spyglass'
  } else {
    action = 'hammer_tune'
  }

  let leanX = 0
  let bobY = Math.sin(p.time * 2.6) * 0.9
  let headTilt = 0
  let gazeX = 1.2
  let gazeY = 0
  let wheelAngle = (p.time * 1.1) % TAU
  let browFierce = false

  if (action === 'crank') {
    wheelAngle = (p.time * 2.2) % TAU
    leanX = Math.sin(wheelAngle) * 2.4 - 1.5
    bobY = Math.cos(wheelAngle * 2) * 1.2
    headTilt = Math.sin(wheelAngle) * 0.05
    gazeX = 1.0 + Math.sin(p.time * 1.1) * 0.6
  } else if (action === 'danger_crank') {
    wheelAngle = (p.time * 5.8) % TAU
    leanX = 2.5 + Math.sin(wheelAngle) * 2.2
    bobY = 1.2 + Math.cos(wheelAngle * 2) * 1.4
    headTilt = 0.06
    gazeX = 1.8
    gazeY = Math.max(-1.2, Math.min(1.5, (closestCenterY - baseY) * 0.008))
    browFierce = true
  } else if (action === 'spyglass') {
    wheelAngle = (5.2 * 2.2 + (cycle - 5.2) * 0.35) % TAU
    leanX = 2.8
    bobY = Math.sin(p.time * 2.0) * 0.6
    const aimAngle = hasEnemies
      ? Math.max(
          -0.28,
          Math.min(
            0.34,
            Math.atan2(closestCenterY - (baseY - 15), Math.max(120, closestX - baseX)),
          ),
        )
      : Math.sin((cycle - 5.2) * 1.75) * 0.22
    headTilt = aimAngle * 0.45
    gazeX = 1.8
    gazeY = aimAngle * 3.0
  } else if (action === 'hammer_tune') {
    wheelAngle = (5.2 * 2.2 + 3.6 * 0.35) % TAU
    leanX = 4.2
    bobY = Math.sin(p.time * 3.0) * 0.8
    headTilt = 0.1
    gazeX = 1.6
    gazeY = 0.8
  } else if (action === 'horn') {
    leanX = 1.5
    bobY = -1.2 + Math.sin(p.time * 5.0) * 0.7
    headTilt = -0.18
    gazeX = 1.6
    gazeY = -0.8
  } else if (action === 'command') {
    wheelAngle = (p.time * 6.5) % TAU
    leanX = 2.2
    bobY = -2.2
    headTilt = -0.06
    gazeX = 1.8
    browFierce = true
  } else if (action === 'victory') {
    leanX = Math.sin(p.time * 3.2) * 2.0
    bobY = -Math.abs(Math.sin(p.time * 6.4)) * 4.8
    headTilt = Math.sin(p.time * 6.4) * 0.08
    gazeX = 0.8
  } else if (action === 'defeat') {
    leanX = 0
    bobY = 3.5
    headTilt = 0.24
    gazeX = 0
    gazeY = 1.5
  }

  return {
    action,
    cycle,
    hasEnemies,
    closestX,
    closestCenterY,
    leanX,
    bodyX: baseX + leanX,
    bodyY: baseY + bobY,
    headTilt,
    gazeX,
    gazeY,
    wheelAngle,
    browFierce,
    baseX,
    parapetTop,
    valveX: baseX - 4,
    valveY: parapetTop + 1.5,
    valveR: 9.2,
    couplingX: baseX + 18,
    couplingY: parapetTop - 2.5,
  }
}

function drawDwarfUpperBody(
  ctx: CanvasRenderingContext2D,
  pose: DwarfPose,
  embW: number,
  time: number,
): void {
  const { action, leanX, bodyX, bodyY, headTilt, gazeX, gazeY, browFierce, baseX, parapetTop } =
    pose
  ctx.save()
  ctx.beginPath()
  ctx.rect(baseX - embW * 0.5 - 16, 0, embW + 32, parapetTop - 1.5)
  ctx.clip()

  ctx.save()
  ctx.translate(bodyX, bodyY)

  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.roundRect(-15, -17, 30, 24, 5)
  ctx.fill()

  ctx.fillStyle = '#b45309'
  ctx.beginPath()
  ctx.arc(-13.5, -11, 5.5, 0, TAU)
  ctx.arc(13.5, -11, 5.5, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.fillStyle = '#92400e'
  ctx.beginPath()
  ctx.roundRect(-10, -15, 20, 20, 3)
  ctx.fill()
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 1
  ctx.stroke()

  const beardSway = Math.sin(time * 2.8) * 1.1 - leanX * 0.25 + (action === 'command' ? 1.8 : 0)
  ctx.fillStyle = '#b45309'
  ctx.beginPath()
  ctx.moveTo(-10.5, -13)
  ctx.quadraticCurveTo(-13 + beardSway * 0.5, 4, beardSway, 11)
  ctx.quadraticCurveTo(13 + beardSway * 0.5, 4, 10.5, -13)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#d97706'
  ctx.beginPath()
  ctx.moveTo(-6, -11)
  ctx.quadraticCurveTo(-5 + beardSway * 0.6, 2, beardSway, 9)
  ctx.quadraticCurveTo(5 + beardSway * 0.6, 2, 6, -11)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#fbbf24'
  ctx.fillRect(-3.8 + beardSway * 0.5, 0.5, 7.6, 2.2)
  ctx.fillRect(-2.6 + beardSway * 0.8, 5.2, 5.2, 2.0)

  ctx.save()
  ctx.translate(0, -16)
  ctx.rotate(headTilt)

  ctx.fillStyle = '#fed7aa'
  ctx.beginPath()
  ctx.arc(0, 0, 8.5, 0, TAU)
  if (action === 'horn') {
    ctx.arc(5.5, 2.2, 4.2, 0, TAU)
  }
  ctx.fill()

  const isBlinking = action === 'defeat' || time % 4.1 > 3.95
  if (isBlinking) {
    ctx.strokeStyle = '#7c2d12'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-4.8, -1.2)
    ctx.lineTo(-1.8, -1.2)
    ctx.moveTo(1.8, -1.2)
    ctx.lineTo(4.8, -1.2)
    ctx.stroke()
  } else if (action === 'command') {
    ctx.fillStyle = '#5eead4'
    ctx.beginPath()
    ctx.arc(-3.0 + gazeX * 0.5, -1.5, 1.7, 0, TAU)
    ctx.arc(3.2 + gazeX * 0.5, -1.5, 1.7, 0, TAU)
    ctx.fill()
  } else {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(-3.2, -1.5, 1.8, 0, TAU)
    ctx.arc(3.2, -1.5, 1.8, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(-3.2 + gazeX * 0.55, -1.5 + gazeY * 0.4, 1.05, 0, TAU)
    ctx.arc(3.2 + gazeX * 0.55, -1.5 + gazeY * 0.4, 1.05, 0, TAU)
    ctx.fill()
  }

  ctx.strokeStyle = '#9a3412'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  if (browFierce) {
    ctx.moveTo(-5.5, -4.2)
    ctx.lineTo(-1.5, -2.8)
    ctx.moveTo(5.5, -4.2)
    ctx.lineTo(1.5, -2.8)
  } else {
    ctx.moveTo(-5.2, -3.6)
    ctx.lineTo(-1.6, -3.8)
    ctx.moveTo(1.6, -3.8)
    ctx.lineTo(5.2, -3.6)
  }
  ctx.stroke()

  ctx.fillStyle = '#fdba74'
  ctx.beginPath()
  ctx.arc(0.8, 1.2, 3.2, 0, TAU)
  ctx.fill()

  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.arc(0, -3, 9.6, Math.PI, 0)
  ctx.fill()

  ctx.fillStyle = '#d97706'
  ctx.fillRect(-10.2, -4.2, 20.4, 3)
  ctx.fillRect(-1.5, -9.5, 3, 8.5)
  ctx.beginPath()
  ctx.moveTo(-9, -3.5)
  ctx.lineTo(-15, -9.5)
  ctx.lineTo(-12.5, -5.5)
  ctx.lineTo(-15.5, -6.5)
  ctx.lineTo(-8.5, -2)
  ctx.moveTo(9, -3.5)
  ctx.lineTo(15, -9.5)
  ctx.lineTo(12.5, -5.5)
  ctx.lineTo(15.5, -6.5)
  ctx.lineTo(8.5, -2)
  ctx.fill()

  ctx.fillStyle = action === 'command' ? '#99f6e4' : '#2dd4bf'
  ctx.beginPath()
  ctx.arc(0, -3, 1.8, 0, TAU)
  ctx.fill()

  ctx.restore()
  ctx.restore()
  ctx.restore()
}

export function drawWaterwayTowerDwarf(
  ctx: CanvasRenderingContext2D,
  params: WaterwayDwarfParams,
): void {
  const pose = resolveDwarfPose(params)
  drawDwarfUpperBody(ctx, pose, params.embW, params.time)
  drawDwarfParapetActions(ctx, pose, params.time)
}
