export function drawJarlDaneAxe(
  c: CanvasRenderingContext2D,
  enragedGlow: boolean,
  animT: number,
): void {
  const haftGrad = c.createLinearGradient(-3, -44, 3, 18)
  haftGrad.addColorStop(0, '#78350f')
  haftGrad.addColorStop(0.5, '#451a03')
  haftGrad.addColorStop(1, '#1c1917')
  c.fillStyle = haftGrad
  c.strokeStyle = '#090d16'
  c.lineWidth = 1.3
  c.beginPath()
  c.roundRect(-2.6, -44, 5.2, 60, 2)
  c.fill()
  c.stroke()

  c.fillStyle = '#f59e0b'
  c.fillRect(-3, -16, 6, 2.5)
  c.fillRect(-3, -2, 6, 2.5)
  c.beginPath()
  c.moveTo(-3.2, 15)
  c.lineTo(0, 21)
  c.lineTo(3.2, 15)
  c.closePath()
  c.fill()
  c.stroke()

  c.fillStyle = '#cbd5e1'
  c.beginPath()
  c.moveTo(-2.4, -43)
  c.lineTo(0, -52)
  c.lineTo(2.4, -43)
  c.closePath()
  c.fill()
  c.stroke()

  const bladeGrad = c.createLinearGradient(0, -40, -24, -24)
  bladeGrad.addColorStop(0, '#1e293b')
  bladeGrad.addColorStop(0.45, '#94a3b8')
  bladeGrad.addColorStop(0.82, enragedGlow ? '#fde047' : '#e2e8f0')
  bladeGrad.addColorStop(1, enragedGlow ? '#ef4444' : '#ffffff')
  c.fillStyle = bladeGrad
  c.strokeStyle = '#090d16'
  c.lineWidth = 1.45
  c.beginPath()
  c.moveTo(-2, -41)
  c.quadraticCurveTo(-15, -46, -22, -39)
  c.quadraticCurveTo(-26.5, -29, -19, -17)
  c.quadraticCurveTo(-11, -23, -2, -26)
  c.closePath()
  c.fill()
  c.stroke()

  c.fillStyle = '#64748b'
  c.beginPath()
  c.moveTo(2.2, -38)
  c.lineTo(9.5, -34)
  c.lineTo(2.2, -30)
  c.closePath()
  c.fill()
  c.stroke()

  const pulse = 0.65 + Math.sin(animT / 140) * 0.25
  c.save()
  c.beginPath()
  c.moveTo(-13, -38)
  c.lineTo(-13, -24)
  c.moveTo(-13, -35)
  c.lineTo(-18, -31)
  c.moveTo(-13, -30)
  c.lineTo(-17.5, -26)
  if (enragedGlow) {
    c.strokeStyle = 'rgba(239, 68, 68, 0.34)'
    c.lineWidth = 4.6
    c.stroke()
  }
  c.strokeStyle = enragedGlow
    ? `rgba(239, 68, 68, ${Math.min(1, pulse + 0.2)})`
    : `rgba(251, 191, 36, ${pulse})`
  c.lineWidth = 1.4
  c.stroke()
  c.restore()
}
