export interface FrostLegOptions {
  hipX: number
  hipY: number
  strideAngle: number
  lift: number
  isBack: boolean
}

/**
 * Draws an articulated Jötunn frost-pillar leg with glacial knee-spike and iron-banded boot.
 * @param c - Target 2D rendering context
 * @param opts - Leg anchor, stride angle, lift, and layer flag
 */
export function drawFrostPillarLeg(c: CanvasRenderingContext2D, opts: FrostLegOptions): void {
  const { hipX, hipY, strideAngle, lift, isBack } = opts
  const footX = hipX + Math.sin(strideAngle) * 10
  const footY = hipY + 23 - lift * 5.2
  const kneeX = (hipX + footX) * 0.5 - 2.4
  const kneeY = (hipY + footY) * 0.5 - lift * 1.7

  c.save()
  // Deep frozen slate outline
  c.strokeStyle = '#090d16'
  c.lineWidth = 15
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(hipX, hipY)
  c.lineTo(kneeX, kneeY)
  c.lineTo(footX, footY)
  c.stroke()

  // Frost-blue Jötunn leg & rime greave
  c.strokeStyle = isBack ? '#0c4a6e' : '#0284c7'
  c.lineWidth = 11.5
  c.beginPath()
  c.moveTo(hipX, hipY)
  c.lineTo(kneeX, kneeY)
  c.lineTo(footX, footY)
  c.stroke()

  // Jagged Glacier Ice Knee-Spike
  c.fillStyle = isBack ? '#38bdf8' : '#bae6fd'
  c.strokeStyle = '#090d16'
  c.lineWidth = 1.2
  c.beginPath()
  c.moveTo(kneeX + 5, kneeY - 3)
  c.lineTo(kneeX - 9, kneeY - 1.5)
  c.lineTo(kneeX - 4, kneeY + 4)
  c.lineTo(kneeX + 5, kneeY + 3)
  c.closePath()
  c.fill()
  c.stroke()

  // Iron-banded mammoth-hide frost boot
  c.fillStyle = isBack ? '#0f172a' : '#1e293b'
  c.strokeStyle = '#090d16'
  c.lineWidth = 1.35
  c.beginPath()
  c.moveTo(footX + 6, footY - 2.5)
  c.lineTo(footX - 9.5, footY + 0.5)
  c.lineTo(footX - 8.5, footY + 5.5)
  c.lineTo(footX + 6.5, footY + 5)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}

/**
 * Draws the Jötunn Frostbreaker's permafrost crystal and runic-iron siege maul.
 * @param c - Target 2D rendering context positioned at the maul grip
 * @param animT - Current entity animation time in milliseconds
 */
export function drawGlacialMaul(c: CanvasRenderingContext2D, animT: number): void {
  // Thick iron-bound frost-oak siege handle
  c.fillStyle = '#334155'
  c.strokeStyle = '#090d16'
  c.lineWidth = 1.4
  c.beginPath()
  c.roundRect(-3.2, -46, 6.4, 58, 2)
  c.fill()
  c.stroke()

  // Colossal Niflheim Permafrost Crystal & Runic Iron Maul Head
  const headGrad = c.createLinearGradient(-22, -52, 16, -28)
  headGrad.addColorStop(0, '#f0f9ff')
  headGrad.addColorStop(0.35, '#7dd3fc')
  headGrad.addColorStop(0.75, '#0284c7')
  headGrad.addColorStop(1, '#0c4a6e')
  c.fillStyle = headGrad
  c.strokeStyle = '#090d16'
  c.lineWidth = 1.55
  c.beginPath()
  // Jagged forward strike-face on left + crystal rear crown on right
  c.moveTo(-19, -50)
  c.lineTo(-24, -44)
  c.lineTo(-21, -39)
  c.lineTo(-25, -34)
  c.lineTo(-18, -28)
  c.lineTo(13, -30)
  c.lineTo(18, -39)
  c.lineTo(13, -49)
  c.closePath()
  c.fill()
  c.stroke()

  // Dark forged iron reinforcing band & Isa rune glow
  c.fillStyle = '#1e293b'
  c.fillRect(-5, -50, 10, 21)
  c.strokeRect(-5, -50, 10, 21)

  const runeAlpha = 0.65 + Math.sin(animT / 160) * 0.25
  c.strokeStyle = `rgba(224, 242, 254, ${runeAlpha})`
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(0, -46)
  c.lineTo(0, -33)
  c.moveTo(-4, -42)
  c.lineTo(4, -37)
  c.stroke()
}
