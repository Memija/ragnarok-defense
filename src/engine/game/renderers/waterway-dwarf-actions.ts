import type { DwarfPose } from './waterway-dwarf'

const TAU = Math.PI * 2

function drawDwarfArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  elbowOutX: number,
): void {
  const mx = (sx + hx) * 0.5 + elbowOutX
  const my = (sy + hy) * 0.5 + 2.5
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 5.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(sx, sy)
  ctx.quadraticCurveTo(mx, my, hx, hy)
  ctx.stroke()

  ctx.fillStyle = '#b45309'
  ctx.beginPath()
  ctx.arc(hx, hy, 3.6, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1
  ctx.stroke()
}

export function drawDwarfParapetActions(
  ctx: CanvasRenderingContext2D,
  pose: DwarfPose,
  time: number,
): void {
  const {
    action,
    cycle,
    hasEnemies,
    closestX,
    closestCenterY,
    bodyX,
    bodyY,
    wheelAngle,
    parapetTop,
    valveX,
    valveY,
    valveR,
    couplingX,
    couplingY,
  } = pose

  ctx.save()

  ctx.fillStyle = '#78350f'
  ctx.fillRect(couplingX - 4, couplingY, 8, 5)
  ctx.fillStyle = '#fbbf24'
  ctx.fillRect(couplingX - 5, couplingY - 1.5, 10, 2.2)

  if (action === 'command' || action === 'danger_crank') {
    const puffCount = action === 'command' ? 5 : 3
    for (let pi = 0; pi < puffCount; pi++) {
      const pPhase = (time * (action === 'command' ? 3.4 : 2.4) + pi * 0.22) % 1
      const px = couplingX + Math.sin(pPhase * 5 + pi) * 4 + pPhase * 5
      const py = couplingY - 3 - pPhase * (action === 'command' ? 28 : 16)
      const pr = 2.5 + pPhase * (action === 'command' ? 6.5 : 4.2)
      ctx.fillStyle = `rgba(204, 251, 241, ${((1 - pPhase) * (action === 'command' ? 0.72 : 0.45)).toFixed(2)})`
      ctx.beginPath()
      ctx.arc(px, py, pr, 0, TAU)
      ctx.fill()
    }
  }

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(valveX - 2.5, parapetTop - 3, 5, 8)
  ctx.save()
  ctx.translate(valveX, valveY)
  ctx.rotate(wheelAngle)
  ctx.strokeStyle = '#b45309'
  ctx.lineWidth = 1.6
  for (let vs = 0; vs < 6; vs++) {
    const va = (vs * Math.PI) / 3
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(va) * (valveR + 2), Math.sin(va) * (valveR + 2))
    ctx.stroke()
    ctx.fillStyle = '#fde68a'
    ctx.beginPath()
    ctx.arc(Math.cos(va) * (valveR + 2.2), Math.sin(va) * (valveR + 2.2), 1.4, 0, TAU)
    ctx.fill()
  }
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.arc(0, 0, valveR, 0, TAU)
  ctx.stroke()
  ctx.fillStyle = '#2dd4bf'
  ctx.beginPath()
  ctx.arc(0, 0, 2.4, 0, TAU)
  ctx.fill()
  ctx.restore()

  const lShoulderX = bodyX - 12.5
  const lShoulderY = bodyY - 10
  const rShoulderX = bodyX + 12.5
  const rShoulderY = bodyY - 10

  if (action === 'crank' || action === 'danger_crank') {
    const lx = valveX + Math.cos(wheelAngle + Math.PI) * valveR
    const ly = valveY + Math.sin(wheelAngle + Math.PI) * valveR * 0.78
    const rx = valveX + Math.cos(wheelAngle) * valveR
    const ry = valveY + Math.sin(wheelAngle) * valveR * 0.78
    drawDwarfArm(ctx, lShoulderX, lShoulderY, lx, ly, -3.5)
    drawDwarfArm(ctx, rShoulderX, rShoulderY, rx, ry, 3.5)

    if (action === 'danger_crank') {
      const alertAlpha = 0.65 + Math.sin(time * 12) * 0.35
      ctx.fillStyle = `rgba(251, 191, 36, ${alertAlpha.toFixed(2)})`
      ctx.font = 'bold 11px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('!', bodyX + 17, bodyY - 22)
    }
  } else if (action === 'spyglass') {
    drawDwarfArm(ctx, lShoulderX, lShoulderY, valveX - 5, parapetTop - 1, -3)
    const aimAngle = hasEnemies
      ? Math.max(
          -0.28,
          Math.min(
            0.34,
            Math.atan2(closestCenterY - (bodyY - 17), Math.max(120, closestX - bodyX)),
          ),
        )
      : Math.sin((cycle - 5.2) * 1.75) * 0.22
    const eyeX = bodyX + 3.5
    const eyeY = bodyY - 17
    const handX = eyeX + Math.cos(aimAngle) * 11
    const handY = eyeY + Math.sin(aimAngle) * 11 + 1.5
    drawDwarfArm(ctx, rShoulderX, rShoulderY, handX, handY, 5)

    ctx.save()
    ctx.translate(eyeX, eyeY)
    ctx.rotate(aimAngle)
    ctx.fillStyle = '#92400e'
    ctx.fillRect(0, -1.8, 9, 3.6)
    ctx.fillStyle = '#d97706'
    ctx.fillRect(8, -2.4, 9, 4.8)
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(16, -3.1, 8, 6.2)
    ctx.fillStyle = '#5eead4'
    ctx.beginPath()
    ctx.ellipse(24.2, 0, 1.6, 2.8, 0, 0, TAU)
    ctx.fill()
    const glint = 0.5 + Math.sin(time * 6.0) * 0.5
    ctx.fillStyle = `rgba(255, 255, 255, ${glint.toFixed(2)})`
    ctx.fillRect(24, -3.8, 1.6, 7.6)
    ctx.restore()
  } else if (action === 'hammer_tune') {
    drawDwarfArm(ctx, lShoulderX, lShoulderY, valveX + 2, parapetTop - 1, -3)
    const subT = ((cycle - 8.8) * 2.4) % 1
    let hammerSwing: number
    if (subT < 0.3) {
      hammerSwing = -0.85 * (subT / 0.3)
    } else if (subT < 0.42) {
      const k = (subT - 0.3) / 0.12
      hammerSwing = -0.85 + 1.3 * (k * k)
    } else {
      const r = (subT - 0.42) / 0.58
      hammerSwing = 0.45 * (1 - r)
    }

    const handX = bodyX + 10 + Math.sin(hammerSwing) * 4
    const handY = parapetTop - 7 + Math.sin(hammerSwing) * 5
    drawDwarfArm(ctx, rShoulderX, rShoulderY, handX, handY, 5)

    ctx.save()
    ctx.translate(handX, handY)
    ctx.rotate(hammerSwing - 0.35)
    ctx.fillStyle = '#78350f'
    ctx.fillRect(-1.5, -13, 3, 15)
    ctx.fillStyle = '#d97706'
    ctx.beginPath()
    ctx.roundRect(-6, -16, 12, 5.5, 1.2)
    ctx.fill()
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 0.9
    ctx.stroke()
    ctx.restore()

    if (subT >= 0.39 && subT <= 0.66) {
      const sp = (subT - 0.39) / 0.27
      for (let si = 0; si < 4; si++) {
        const sAng = -Math.PI * 0.85 + si * 0.48
        const sx = couplingX + Math.cos(sAng) * (3 + sp * 13)
        const sy = couplingY - 1 + Math.sin(sAng) * (3 + sp * 11) + sp * sp * 6
        ctx.fillStyle = `rgba(254, 240, 138, ${(1 - sp).toFixed(2)})`
        ctx.beginPath()
        ctx.arc(sx, sy, 1.5 * (1 - sp * 0.5), 0, TAU)
        ctx.fill()
      }
    }
  } else if (action === 'horn') {
    drawDwarfArm(ctx, lShoulderX, lShoulderY, valveX - 4, parapetTop - 1, -3)
    const mouthX = bodyX + 5
    const mouthY = bodyY - 13
    drawDwarfArm(ctx, rShoulderX, rShoulderY, mouthX + 9, mouthY - 3, 5)

    ctx.save()
    ctx.translate(mouthX, mouthY)
    ctx.rotate(-0.22)
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(10, 2, 18, -7)
    ctx.stroke()
    ctx.fillStyle = '#d97706'
    ctx.beginPath()
    ctx.moveTo(15, -4.5)
    ctx.lineTo(22, -12.5)
    ctx.lineTo(23.5, -5.5)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 1
    ctx.stroke()

    for (let wi = 0; wi < 3; wi++) {
      const wProg = (time * 2.2 + wi * 0.33) % 1
      const wr = 5 + wProg * 15
      ctx.strokeStyle = `rgba(94, 234, 212, ${((1 - wProg) * 0.85).toFixed(2)})`
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(21, -9, wr, -0.75, 0.35)
      ctx.stroke()
    }
    ctx.restore()
  } else if (action === 'command') {
    drawDwarfArm(ctx, lShoulderX, lShoulderY, valveX, valveY - 2, -4)
    const raisePulse = Math.sin(time * 9.0) * 1.5
    const rHandX = bodyX + 15
    const rHandY = bodyY - 27 + raisePulse
    drawDwarfArm(ctx, rShoulderX, rShoulderY, rHandX, rHandY, 5)

    ctx.save()
    ctx.translate(rHandX, rHandY)
    ctx.rotate(0.18)
    ctx.fillStyle = '#78350f'
    ctx.fillRect(-1.8, -14, 3.6, 17)
    ctx.fillStyle = '#d97706'
    ctx.beginPath()
    ctx.roundRect(-7.5, -19, 15, 7.5, 1.5)
    ctx.fill()
    ctx.strokeStyle = '#5eead4'
    ctx.lineWidth = 1.4
    ctx.stroke()
    const hGlow = ctx.createRadialGradient(0, -15, 1, 0, -15, 16)
    hGlow.addColorStop(0, 'rgba(153, 246, 228, 0.65)')
    hGlow.addColorStop(0.55, 'rgba(20, 184, 166, 0.24)')
    hGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = hGlow
    ctx.beginPath()
    ctx.arc(0, -15, 16, 0, TAU)
    ctx.fill()
    ctx.restore()
  } else if (action === 'victory') {
    const cheerLift = Math.sin(time * 6.4) * 3.0
    const lHandX = bodyX - 15
    const lHandY = bodyY - 23 - cheerLift
    const rHandX = bodyX + 15
    const rHandY = bodyY - 25 + cheerLift
    drawDwarfArm(ctx, lShoulderX, lShoulderY, lHandX, lHandY, -4)
    drawDwarfArm(ctx, rShoulderX, rShoulderY, rHandX, rHandY, 4)

    ctx.save()
    ctx.translate(lHandX, lHandY - 5)
    ctx.rotate(-0.15)
    ctx.fillStyle = '#78350f'
    ctx.fillRect(-4, -5, 8, 9)
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(-4.3, -3.5, 8.6, 1.5)
    ctx.fillRect(-4.3, 1.5, 8.6, 1.5)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(-2, -5.5, 2.2, 0, TAU)
    ctx.arc(1.5, -6, 2.5, 0, TAU)
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.translate(rHandX, rHandY)
    ctx.rotate(0.2)
    ctx.fillStyle = '#78350f'
    ctx.fillRect(-1.5, -13, 3, 15)
    ctx.fillStyle = '#d97706'
    ctx.beginPath()
    ctx.roundRect(-6.5, -17, 13, 6, 1.2)
    ctx.fill()
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.restore()
  } else {
    drawDwarfArm(ctx, lShoulderX, lShoulderY, bodyX - 8, parapetTop - 1, -3)
    drawDwarfArm(ctx, rShoulderX, rShoulderY, bodyX + 8, parapetTop - 1, 3)
  }

  ctx.restore()
}
