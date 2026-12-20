/**
 * Draws the Jötunheim glacial rime-geyser currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawJotunheimProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  ctx.fillStyle = '#0891b2'
  ctx.strokeStyle = '#155e75'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx - 24, cy + 35)
  ctx.lineTo(cx - 18, cy + 24)
  ctx.lineTo(cx + 18, cy + 24)
  ctx.lineTo(cx + 24, cy + 35)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.save()
  ctx.fillStyle = 'rgba(34, 211, 238, 0.22)'
  ctx.beginPath()
  ctx.ellipse(cx, cy - 2, 20, 30, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#22d3ee'
  ctx.beginPath()
  ctx.moveTo(cx - 14, cy + 24)
  ctx.lineTo(cx - 10, cy - 14)
  ctx.lineTo(cx, cy - 28)
  ctx.lineTo(cx + 10, cy - 14)
  ctx.lineTo(cx + 14, cy + 24)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
  ctx.beginPath()
  ctx.moveTo(cx, cy - 28)
  ctx.lineTo(cx + 10, cy - 14)
  ctx.lineTo(cx + 14, cy + 24)
  ctx.lineTo(cx, cy + 24)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(cx, cy - 6)
  ctx.lineTo(cx, cy + 14)
  ctx.stroke()
  ctx.restore()

  const plumeCycle = (t * 2) % 1
  const plumeR = 4 + plumeCycle * 4
  const leftPlumeX = cx - 12 - plumeCycle * 6
  const leftPlumeY = cy - 4 - plumeCycle * 10
  const rightPlumeX = cx + 12 + plumeCycle * 6
  const rightPlumeY = cy - 6 - plumeCycle * 10
  ctx.fillStyle = `rgba(207, 250, 254, ${0.6 - plumeCycle * 0.6})`
  ctx.beginPath()
  ctx.arc(leftPlumeX, leftPlumeY, plumeR, 0, Math.PI * 2)
  ctx.moveTo(rightPlumeX + plumeR, rightPlumeY)
  ctx.arc(rightPlumeX, rightPlumeY, plumeR, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/**
 * Draws the Niflheim Hvergelmir mist-well currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawNiflheimProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  ctx.fillStyle = '#334155'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(cx - 22, cy + 10, 44, 25, 4)
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(cx - 12, cy + 18)
  ctx.lineTo(cx + 8, cy + 18)
  ctx.moveTo(cx - 18, cy + 26)
  ctx.lineTo(cx + 18, cy + 26)
  ctx.stroke()

  ctx.fillStyle = '#475569'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 10, 24, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#090d16'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 10, 18, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  const mistWave = Math.sin(t * 2) * 2
  ctx.save()
  ctx.fillStyle = 'rgba(103, 232, 249, 0.22)'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 11, 25 + mistWave, 9, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(207, 250, 254, 0.75)'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 10, 20 + mistWave, 5.5, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx - 16, cy + 14, 5, 0, Math.PI)
  ctx.moveTo(cx + 6, cy + 15)
  ctx.arc(cx, cy + 15, 6, 0, Math.PI)
  ctx.moveTo(cx + 21, cy + 14)
  ctx.arc(cx + 16, cy + 14, 5, 0, Math.PI)
  ctx.fill()
  ctx.restore()

  const orbY = cy - 8 + Math.sin(t * 1.8) * 3
  ctx.save()
  ctx.fillStyle = 'rgba(103, 232, 249, 0.25)'
  ctx.beginPath()
  ctx.arc(cx, orbY, 15, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(165, 243, 252, 0.9)'
  ctx.beginPath()
  ctx.arc(cx, orbY, 9, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(cx - 2, orbY - 2, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.restore()
}

/**
 * Draws the Muspelheim volcanic magma-font currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawMuspelheimProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  ctx.fillStyle = '#1c1917'
  ctx.strokeStyle = '#450a0a'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(cx - 22, cy + 35)
  ctx.lineTo(cx - 14, cy + 18)
  ctx.lineTo(cx + 14, cy + 18)
  ctx.lineTo(cx + 22, cy + 35)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#f97316'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx - 10, cy + 32)
  ctx.lineTo(cx - 4, cy + 24)
  ctx.lineTo(cx + 6, cy + 28)
  ctx.stroke()

  ctx.fillStyle = '#292524'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 16, 22, 6, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#ea580c'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 16, 18, 4.5, 0, 0, Math.PI * 2)
  ctx.fill()

  const flameY = cy + 16
  ctx.save()
  ctx.fillStyle = 'rgba(249, 115, 22, 0.22)'
  ctx.beginPath()
  ctx.ellipse(cx + 1, flameY - 12, 22, 18, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f97316'

  const f1 = Math.sin(t * 8) * 3
  const f2 = Math.cos(t * 7) * 3
  const f3 = Math.sin(t * 9) * 2

  ctx.beginPath()
  ctx.moveTo(cx - 16, flameY)
  ctx.quadraticCurveTo(cx - 12 + f1, flameY - 18, cx - 8, flameY - 26 + f1)
  ctx.quadraticCurveTo(cx - 4, flameY - 14, cx, flameY)
  ctx.closePath()

  ctx.moveTo(cx - 4, flameY)
  ctx.quadraticCurveTo(cx + f2, flameY - 24, cx + 4, flameY - 32 + f2)
  ctx.quadraticCurveTo(cx + 8, flameY - 16, cx + 12, flameY)
  ctx.closePath()

  ctx.moveTo(cx + 6, flameY)
  ctx.quadraticCurveTo(cx + 12 + f3, flameY - 16, cx + 14, flameY - 24 + f3)
  ctx.quadraticCurveTo(cx + 16, flameY - 10, cx + 18, flameY)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#fde047'
  ctx.beginPath()
  ctx.moveTo(cx - 8, flameY)
  ctx.quadraticCurveTo(cx + f2, flameY - 16, cx, flameY - 22 + f2)
  ctx.quadraticCurveTo(cx + 4, flameY - 10, cx + 8, flameY)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  ctx.restore()
}

/**
 * Draws the Helheim obsidian soul-beacon lantern currency producer.
 * @param ctx - Target 2D rendering context
 * @param cx - Entity center X
 * @param cy - Entity center Y
 * @param t - Animation time in seconds
 */
export function drawHelheimProducer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
): void {
  ctx.save()
  ctx.fillStyle = '#1e293b'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.roundRect(cx - 18, cy + 28, 36, 8, 3)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(cx - 3, cy + 12, 6, 18)

  ctx.strokeStyle = '#a855f7'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(cx, cy + 20, 7, 0, Math.PI)
  ctx.stroke()

  ctx.fillStyle = 'rgba(15, 23, 42, 0.7)'
  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx - 12, cy + 12)
  ctx.lineTo(cx + 12, cy + 12)
  ctx.lineTo(cx + 9, cy - 8)
  ctx.lineTo(cx - 9, cy - 8)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.moveTo(cx - 12, cy - 8)
  ctx.lineTo(cx + 12, cy - 8)
  ctx.lineTo(cx, cy - 20)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy - 23, 3, 0, Math.PI * 2)
  ctx.stroke()

  ctx.save()
  const flameFlicker = Math.sin(t * 6) * 1.5
  ctx.fillStyle = 'rgba(192, 132, 252, 0.26)'
  ctx.beginPath()
  ctx.ellipse(cx + flameFlicker * 0.5, cy + 2, 10, 13 + flameFlicker, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#c084fc'
  ctx.beginPath()
  ctx.ellipse(cx + flameFlicker * 0.5, cy + 2, 4.5, 7 + flameFlicker, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 3, 2, 3.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  const wispAngle = t * 2.5
  const wx = cx + Math.cos(wispAngle) * 18
  const wy = cy - 2 + Math.sin(wispAngle * 1.5) * 8
  ctx.fillStyle = 'rgba(192, 132, 252, 0.28)'
  ctx.beginPath()
  ctx.arc(wx, wy, 5.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(216, 180, 254, 0.85)'
  ctx.beginPath()
  ctx.arc(wx, wy, 2.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
