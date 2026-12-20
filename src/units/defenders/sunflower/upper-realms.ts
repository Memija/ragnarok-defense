import type { RealmCurrency } from '@/data'

const VANAHEIM_CLUSTERS = [
  [-18, -16, 8],
  [18, -16, 8],
  [0, -22, 10],
  [-8, -10, 6],
  [8, -10, 6],
] as const

/**
 * Draws the Midgard golden sunflower currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 * @param currency - Active realm currency metadata for halo tint
 */
export function drawMidgardProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  currency: RealmCurrency,
): void {
  ctx.save()
  const sway = Math.sin(t * 2) * 2.5

  ctx.strokeStyle = '#4caf50'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(cx, cy + 34)
  ctx.quadraticCurveTo(cx - sway * 0.5, cy + 12, cx + sway, cy - 8)
  ctx.stroke()

  ctx.fillStyle = '#388e3c'
  ctx.beginPath()
  ctx.ellipse(cx - 14, cy + 18, 12, 6, -0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(cx + 14, cy + 14, 12, 6, 0.4, 0, Math.PI * 2)
  ctx.fill()

  const headX = cx + sway
  const headY = cy - 10
  ctx.save()
  ctx.globalAlpha = 0.24
  ctx.fillStyle = currency.color
  ctx.beginPath()
  ctx.arc(headX, headY, 33, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = '#fde047'

  const numPetals = 10
  const petalRotation = t * 0.4
  ctx.beginPath()
  for (let i = 0; i < numPetals; i++) {
    const angle = ((Math.PI * 2) / numPetals) * i + petalRotation
    const px = headX + Math.cos(angle) * 19
    const py = headY + Math.sin(angle) * 19
    ctx.moveTo(px + Math.cos(angle) * 11, py + Math.sin(angle) * 11)
    ctx.ellipse(px, py, 11, 7, angle, 0, Math.PI * 2)
  }
  ctx.fill()

  ctx.fillStyle = '#854d0e'
  ctx.beginPath()
  ctx.arc(headX, headY, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#ca8a04'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#1c1917'
  ctx.beginPath()
  ctx.arc(headX - 5, headY - 3, 2.5, 0, Math.PI * 2)
  ctx.moveTo(headX + 7.5, headY - 3)
  ctx.arc(headX + 5, headY - 3, 2.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(headX - 6, headY - 4, 1, 0, Math.PI * 2)
  ctx.moveTo(headX + 5, headY - 4)
  ctx.arc(headX + 4, headY - 4, 1, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#451a03'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(headX, headY + 3, 4.5, 0.1 * Math.PI, 0.9 * Math.PI)
  ctx.stroke()
  ctx.restore()
}

/**
 * Draws the Asgard Draupnir golden font currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawAsgardProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  ctx.fillStyle = '#f8fafc'
  ctx.strokeStyle = '#eab308'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(cx - 24, cy + 26, 48, 10, 3)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#f1f5f9'
  ctx.fillRect(cx - 12, cy + 6, 24, 20)
  ctx.strokeRect(cx - 12, cy + 6, 24, 20)

  ctx.fillStyle = 'rgba(245, 158, 11, 0.25)'
  ctx.beginPath()
  ctx.arc(cx, cy + 16, 7.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fbbf24'
  ctx.font = 'bold 12px serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ᚠ', cx, cy + 16)

  ctx.fillStyle = '#fef08a'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 5, 22, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 5, 17, 4.5, 0, 0, Math.PI * 2)
  ctx.fill()

  const ringY = cy - 18 + Math.sin(t * 2) * 3
  const ringScaleX = 14 + Math.sin(t * 3) * 2
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(cx, ringY, ringScaleX, 8, 0, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)'
  ctx.lineWidth = 8.5
  ctx.stroke()
  ctx.strokeStyle = '#fde047'
  ctx.lineWidth = 3.5
  ctx.stroke()

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.ellipse(cx, ringY, ringScaleX - 2, 6, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  const dropPhase = (t * 1.6) % 1
  const dropY = ringY + 6 + dropPhase * (cy + 4 - (ringY + 6))
  if (dropPhase < 0.95) {
    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.ellipse(cx, dropY, 2.5, 3.5, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/**
 * Draws the Svartalfheim Dwarven forge bellows currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawSvartalfheimProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  ctx.fillStyle = '#334155'
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(cx - 22, cy - 2, 44, 38, 5)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#b45309'
  ctx.fillRect(cx - 22, cy + 4, 44, 3)
  ctx.fillRect(cx - 22, cy + 30, 44, 3)

  const heatPulse = (Math.sin(t * 5) + 1) / 2
  ctx.save()
  ctx.fillStyle = `rgba(249, 115, 22, ${0.24 + heatPulse * 0.16})`
  ctx.beginPath()
  ctx.arc(cx, cy + 23, 15 + heatPulse * 3, Math.PI, 0, false)
  ctx.lineTo(cx + 15, cy + 32)
  ctx.lineTo(cx - 15, cy + 32)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#ea580c'
  ctx.beginPath()
  ctx.arc(cx, cy + 22, 10, Math.PI, 0, false)
  ctx.lineTo(cx + 10, cy + 30)
  ctx.lineTo(cx - 10, cy + 30)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#fde047'
  ctx.beginPath()
  ctx.arc(cx, cy + 22, 6, Math.PI, 0, false)
  ctx.lineTo(cx + 6, cy + 30)
  ctx.lineTo(cx - 6, cy + 30)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx - 6, cy + 18)
  ctx.lineTo(cx - 6, cy + 30)
  ctx.moveTo(cx, cy + 14)
  ctx.lineTo(cx, cy + 30)
  ctx.moveTo(cx + 6, cy + 18)
  ctx.lineTo(cx + 6, cy + 30)
  ctx.stroke()

  ctx.fillStyle = '#78350f'
  ctx.fillRect(cx - 16, cy - 18, 10, 16)
  ctx.strokeRect(cx - 16, cy - 18, 10, 16)

  const smokePhase = (t * 2.2) % 1
  const smokeY = cy - 18 - smokePhase * 18
  ctx.fillStyle = `rgba(203, 213, 225, ${0.7 - smokePhase * 0.7})`
  ctx.beginPath()
  ctx.ellipse(cx - 11, smokeY, 4 + smokePhase * 5, 2.5 + smokePhase * 2, 0, 0, Math.PI * 2)
  ctx.fill()

  const bellowsCompress = Math.sin(t * 3.5) * 4
  ctx.fillStyle = '#92400e'
  ctx.strokeStyle = '#451a03'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx + 22, cy + 8)
  ctx.lineTo(cx + 34 + bellowsCompress, cy + 12)
  ctx.lineTo(cx + 34 + bellowsCompress, cy + 26)
  ctx.lineTo(cx + 22, cy + 28)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#d97706'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(cx + 34 + bellowsCompress, cy + 19)
  ctx.lineTo(cx + 39 + bellowsCompress, cy + 19)
  ctx.stroke()

  ctx.fillStyle = '#fde047'
  ctx.strokeStyle = '#b45309'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(cx - 8, cy + 35)
  ctx.lineTo(cx + 8, cy + 35)
  ctx.lineTo(cx + 6, cy + 31)
  ctx.lineTo(cx - 6, cy + 31)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

/**
 * Draws the Alfheim crystalline sunstone lotus currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawAlfheimProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(cx, cy + 35)
  ctx.lineTo(cx, cy)
  ctx.stroke()

  ctx.fillStyle = 'rgba(56, 189, 248, 0.4)'
  ctx.strokeStyle = '#0284c7'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(cx, cy + 24)
  ctx.lineTo(cx - 16, cy + 14)
  ctx.lineTo(cx - 6, cy + 22)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(cx, cy + 18)
  ctx.lineTo(cx + 16, cy + 8)
  ctx.lineTo(cx + 6, cy + 16)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  const lotusRotation = t * 0.5
  ctx.save()
  ctx.translate(cx, cy - 8)

  const haloGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 26)
  haloGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)')
  haloGrad.addColorStop(1, 'rgba(56, 189, 248, 0)')
  ctx.fillStyle = haloGrad
  ctx.beginPath()
  ctx.arc(0, 0, 26, 0, Math.PI * 2)
  ctx.fill()

  for (let i = 0; i < 8; i++) {
    const angle = ((Math.PI * 2) / 8) * i + lotusRotation
    const petLen = 20 + Math.sin(t * 3 + i) * 2
    ctx.save()
    ctx.rotate(angle)
    ctx.fillStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.85)' : 'rgba(56, 189, 248, 0.75)'
    ctx.strokeStyle = '#0284c7'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(6, -petLen * 0.6)
    ctx.lineTo(0, -petLen)
    ctx.lineTo(-6, -petLen * 0.6)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(0, -9)
  ctx.lineTo(7, 0)
  ctx.lineTo(0, 9)
  ctx.lineTo(-7, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#7dd3fc'
  ctx.lineWidth = 0.8
  ctx.beginPath()
  ctx.moveTo(0, -9)
  ctx.lineTo(0, 9)
  ctx.moveTo(-7, 0)
  ctx.lineTo(7, 0)
  ctx.stroke()

  ctx.restore()
  ctx.restore()
}

/**
 * Draws the Vanaheim golden amber sapling currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawVanaheimProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  const sway = Math.sin(t * 1.8) * 2

  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx, cy + 35)
  ctx.quadraticCurveTo(cx - 4, cy + 18, cx + sway, cy)
  ctx.stroke()

  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(cx + sway, cy)
  ctx.quadraticCurveTo(cx - 14, cy - 8, cx - 18 + sway, cy - 14)
  ctx.moveTo(cx + sway, cy)
  ctx.quadraticCurveTo(cx + 14, cy - 8, cx + 18 + sway, cy - 14)
  ctx.moveTo(cx + sway, cy)
  ctx.lineTo(cx + sway, cy - 20)
  ctx.stroke()

  ctx.fillStyle = '#84cc16'
  ctx.strokeStyle = '#4d7c0f'
  ctx.lineWidth = 1

  for (const [ox, oy, r] of VANAHEIM_CLUSTERS) {
    ctx.beginPath()
    ctx.arc(cx + ox + sway, cy + oy, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  const dripPhase = (t * 1.5) % 1
  const tearY = cy - 4 + dripPhase * 24
  ctx.save()
  ctx.fillStyle = 'rgba(245, 158, 11, 0.28)'
  ctx.beginPath()
  ctx.arc(cx + sway, tearY + 5, 7.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.moveTo(cx + sway, tearY)
  ctx.quadraticCurveTo(cx - 4 + sway, tearY + 6, cx + sway, tearY + 9)
  ctx.quadraticCurveTo(cx + 4 + sway, tearY + 6, cx + sway, tearY)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 34, 12, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
