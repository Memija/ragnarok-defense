import {
  drawAlthjofsWheelCrestDynamic,
  drawAlthjofsWheelCrestStatic,
  drawAndvariFallsCrestDynamic,
  drawAndvariFallsCrestStatic,
  drawNidavellirCrest,
  drawSindriForgeCrestDynamic,
  drawSindriForgeCrestStatic,
} from './crest-art-a'

export function drawMiniPadlockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  strokeColor: string,
  fillColor: string,
): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(scale, scale)

  ctx.beginPath()
  ctx.arc(0, -2.4, 3.0, Math.PI, 0)
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 1.65
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.fillStyle = fillColor
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 1.1
  ctx.beginPath()
  ctx.roundRect(-4.6, -1.8, 9.2, 7.6, 1.8)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = strokeColor
  ctx.beginPath()
  ctx.arc(0, 1.4, 1.05, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-0.55, 1.6, 1.1, 2.2)
  ctx.restore()
}

function drawDvalinsDepthsCrestStatic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save()
  const shaftR = r * 0.38
  const shaftY = cy + r * 0.32
  ctx.beginPath()
  ctx.ellipse(cx, shaftY, shaftR * 1.2, shaftR * 0.5, 0, 0, Math.PI * 2)
  const abyssGrad = ctx.createRadialGradient(cx, shaftY, 2, cx, shaftY, shaftR * 1.2)
  abyssGrad.addColorStop(0, '#000000')
  abyssGrad.addColorStop(0.7, '#1c1917')
  abyssGrad.addColorStop(1, '#451a03')
  ctx.fillStyle = abyssGrad
  ctx.fill()
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1.5
  ctx.stroke()

  const topY = cy - r * 0.7
  const baseW = r * 0.75
  const leftX = cx - baseW * 0.5
  const rightX = cx + baseW * 0.5
  const baseY = shaftY

  ctx.strokeStyle = '#3f3f46'
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.moveTo(leftX, baseY)
  ctx.lineTo(cx, topY)
  ctx.lineTo(rightX, baseY)
  ctx.stroke()

  ctx.strokeStyle = '#71717a'
  ctx.lineWidth = 1.2
  const midY = (topY + baseY) * 0.5
  ctx.beginPath()
  ctx.moveTo(leftX + 4, midY)
  ctx.lineTo(rightX - 4, midY)
  ctx.moveTo(leftX + 2, baseY)
  ctx.lineTo(cx, midY)
  ctx.lineTo(rightX - 2, baseY)
  ctx.stroke()

  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(cx - 3, topY + 11)
  ctx.lineTo(cx - 3, shaftY)
  ctx.stroke()

  const geodeClusters = [
    { x: cx - shaftR * 1.1, y: shaftY - 4, scale: 0.9 },
    { x: cx + shaftR * 0.9, y: shaftY - 5, scale: 1.1 },
  ]
  for (const gc of geodeClusters) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)'
    ctx.beginPath()
    ctx.arc(gc.x, gc.y, 10 * gc.scale, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fef08a'
    ctx.strokeStyle = '#d97706'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(gc.x - 3 * gc.scale, gc.y + 4)
    ctx.lineTo(gc.x, gc.y - 8 * gc.scale)
    ctx.lineTo(gc.x + 3 * gc.scale, gc.y + 4)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(gc.x + 2, gc.y + 3)
    ctx.lineTo(gc.x + 6 * gc.scale, gc.y - 5 * gc.scale)
    ctx.lineTo(gc.x + 7 * gc.scale, gc.y + 4)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

function drawDvalinsDepthsCrestDynamic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
): void {
  const topY = cy - r * 0.7
  ctx.save()
  ctx.translate(cx, topY + 4)
  ctx.rotate(time * 2.2)
  ctx.beginPath()
  ctx.arc(0, 0, 7.5, 0, Math.PI * 2)
  ctx.lineWidth = 2
  ctx.strokeStyle = '#d4af37'
  ctx.stroke()
  ctx.strokeStyle = '#92400e'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, -7)
  ctx.lineTo(0, 7)
  ctx.moveTo(-7, 0)
  ctx.lineTo(7, 0)
  ctx.stroke()
  ctx.restore()
}

function drawJarnsmidaQuarryCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save()
  ctx.strokeStyle = '#52525b'
  ctx.lineWidth = 1.4
  for (let step = 1; step <= 3; step++) {
    ctx.beginPath()
    ctx.arc(cx, cy - 10, r * 0.35 + step * 7, 0.2, Math.PI - 0.2)
    ctx.stroke()
  }

  const trackY = cy + r * 0.42
  const trackW = r * 0.8
  const tx = cx - trackW * 0.5
  ctx.fillStyle = '#78350f'
  for (let tie = 0; tie < 6; tie++) {
    ctx.fillRect(tx + (tie * trackW) / 5, trackY - 2, 4, 8)
  }
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(tx - 4, trackY)
  ctx.lineTo(tx + trackW + 4, trackY)
  ctx.moveTo(tx - 4, trackY + 4)
  ctx.lineTo(tx + trackW + 4, trackY + 4)
  ctx.stroke()

  const cartW = r * 0.72
  const cartH = r * 0.36
  const cartX = cx - cartW * 0.5
  const cartY = trackY - cartH - 4
  ctx.beginPath()
  ctx.moveTo(cartX - 3, cartY)
  ctx.lineTo(cartX + cartW + 3, cartY)
  ctx.lineTo(cartX + cartW - 2, cartY + cartH)
  ctx.lineTo(cartX + 2, cartY + cartH)
  ctx.closePath()
  const cartGrad = ctx.createLinearGradient(cartX, cartY, cartX + cartW, cartY + cartH)
  cartGrad.addColorStop(0, '#71717a')
  cartGrad.addColorStop(0.5, '#3f3f46')
  cartGrad.addColorStop(1, '#27272a')
  ctx.fillStyle = cartGrad
  ctx.fill()
  ctx.strokeStyle = '#ea580c'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.fillStyle = '#f59e0b'
  for (let rv = 0; rv < 4; rv++) {
    ctx.beginPath()
    ctx.arc(cartX + 4 + (rv * (cartW - 8)) / 3, cartY + cartH * 0.5, 1.2, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const wx of [cartX + 5, cartX + cartW - 5]) {
    ctx.fillStyle = '#18181b'
    ctx.beginPath()
    ctx.arc(wx, trackY - 1, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#d4af37'
    ctx.lineWidth = 1
    ctx.stroke()
  }

  const oreColors = ['#ea580c', '#c2410c', '#fb923c', '#7c2d12']
  for (let o = 0; o < 6; o++) {
    const ox = cartX + 4 + o * 4.5
    const oy = cartY - 2 - (Math.sin(o * 1.5) * 3 + 2)
    ctx.fillStyle = oreColors[o % oreColors.length]
    ctx.beginPath()
    ctx.moveTo(ox, oy + 4)
    ctx.lineTo(ox + 3, oy)
    ctx.lineTo(ox + 6, oy + 3)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#fef08a'
    ctx.lineWidth = 0.5
    ctx.stroke()
  }

  ctx.strokeStyle = '#a1a1aa'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(cx + 8, cy - r * 0.7)
  ctx.lineTo(cx + 8, cartY - 6)
  ctx.stroke()
  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx + 5, cartY - 3, 3, 0, Math.PI)
  ctx.stroke()
  ctx.restore()
}

function drawIvaldiWorkshopCrestStatic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  isLight: boolean,
): void {
  ctx.save()
  const auraGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 0.65)
  auraGrad.addColorStop(0, isLight ? 'rgba(147, 51, 234, 0.30)' : 'rgba(233, 213, 255, 0.42)')
  auraGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.20)')
  auraGrad.addColorStop(1, 'rgba(59, 7, 100, 0)')
  ctx.fillStyle = auraGrad
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2)
  ctx.fill()

  const spearH = r * 0.95
  const spearW = r * 0.36
  const tipY = cy - spearH * 0.52
  const baseY = cy + spearH * 0.48
  ctx.fillStyle = '#78350f'
  ctx.fillRect(cx - 2, baseY - 8, 4, 14)

  ctx.beginPath()
  ctx.moveTo(cx, tipY)
  ctx.bezierCurveTo(
    cx + spearW * 0.45,
    tipY + spearH * 0.3,
    cx + spearW * 0.6,
    tipY + spearH * 0.55,
    cx + spearW * 0.5,
    tipY + spearH * 0.68,
  )
  ctx.lineTo(cx + spearW * 0.15, tipY + spearH * 0.62)
  ctx.lineTo(cx + 2.5, baseY - 6)
  ctx.lineTo(cx - 2.5, baseY - 6)
  ctx.lineTo(cx - spearW * 0.15, tipY + spearH * 0.62)
  ctx.lineTo(cx - spearW * 0.5, tipY + spearH * 0.68)
  ctx.bezierCurveTo(
    cx - spearW * 0.6,
    tipY + spearH * 0.55,
    cx - spearW * 0.45,
    tipY + spearH * 0.3,
    cx,
    tipY,
  )
  ctx.closePath()

  const bladeGrad = ctx.createLinearGradient(cx - spearW * 0.5, tipY, cx + spearW * 0.5, baseY)
  bladeGrad.addColorStop(0, '#ffffff')
  bladeGrad.addColorStop(0.3, '#c084fc')
  bladeGrad.addColorStop(0.7, '#7e22ce')
  bladeGrad.addColorStop(1, '#3b0764')
  ctx.fillStyle = bladeGrad
  ctx.fill()
  ctx.strokeStyle = isLight ? '#581c87' : '#f5d0fe'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(cx, tipY + 4)
  ctx.lineTo(cx, tipY + spearH * 0.58)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
  ctx.lineWidth = 4.8
  ctx.stroke()
  ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()
}

function drawIvaldiWorkshopCrestDynamic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  isLight: boolean,
): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(time * 0.35)
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2)
  ctx.lineWidth = 1.3
  ctx.strokeStyle = isLight ? '#7e22ce' : '#c084fc'
  ctx.setLineDash([4, 8])
  ctx.stroke()

  ctx.rotate(-time * 0.7)
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2)
  ctx.lineWidth = 1.4
  ctx.strokeStyle = isLight ? '#581c87' : '#e9d5ff'
  ctx.setLineDash([3, 6])
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()

  ctx.fillStyle = isLight ? '#6b21a8' : '#ffffff'
  ctx.beginPath()
  for (let g = 0; g < 3; g++) {
    const glintAngle = time * 1.8 + (g * Math.PI * 2) / 3
    const gx = cx + Math.cos(glintAngle) * (r * 0.48)
    const gy = cy + Math.sin(glintAngle) * (r * 0.48)
    ctx.moveTo(gx + 1.8, gy)
    ctx.arc(gx, gy, 1.8, 0, Math.PI * 2)
  }
  ctx.fill()
}

export function drawCrestInteriorStatic(
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  cy: number,
  r: number,
  isLight: boolean,
): void {
  switch (id) {
    case 'nidavellir':
      drawNidavellirCrest(ctx, cx, cy, r)
      break
    case 'jarnsmida-quarry':
      drawJarnsmidaQuarryCrest(ctx, cx, cy, r)
      break
    case 'sindris-forge':
      drawSindriForgeCrestStatic(ctx, cx, cy, r)
      break
    case 'andvaris-falls':
      drawAndvariFallsCrestStatic(ctx, cx, cy, r, isLight)
      break
    case 'althjofs-wheel':
      drawAlthjofsWheelCrestStatic(ctx, cx, cy, r)
      break
    case 'dvalins-depths':
      drawDvalinsDepthsCrestStatic(ctx, cx, cy, r)
      break
    case 'ivaldis-workshop':
      drawIvaldiWorkshopCrestStatic(ctx, cx, cy, r, isLight)
      break
    default:
      drawNidavellirCrest(ctx, cx, cy, r)
      break
  }
}

export function drawCrestInteriorDynamic(
  ctx: CanvasRenderingContext2D,
  params: { id: string; r: number; time: number; hover: number; isLight: boolean },
): void {
  const { id, r, time, hover, isLight } = params
  switch (id) {
    case 'sindris-forge':
      drawSindriForgeCrestDynamic(ctx, 0, 0, r, time, hover)
      break
    case 'andvaris-falls':
      drawAndvariFallsCrestDynamic(ctx, 0, 0, r, time)
      break
    case 'althjofs-wheel':
      drawAlthjofsWheelCrestDynamic(ctx, 0, 0, r, time)
      break
    case 'dvalins-depths':
      drawDvalinsDepthsCrestDynamic(ctx, 0, 0, r, time)
      break
    case 'ivaldis-workshop':
      drawIvaldiWorkshopCrestDynamic(ctx, 0, 0, r, time, isLight)
      break
    default:
      break
  }
}
