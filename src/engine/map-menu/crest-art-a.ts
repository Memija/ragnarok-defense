export function drawNidavellirCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save()
  ctx.save()
  ctx.translate(cx, cy)
  const axeAngle = 0.65
  for (const dir of [-1, 1]) {
    ctx.save()
    ctx.rotate(dir * axeAngle)
    ctx.fillStyle = '#78350f'
    ctx.fillRect(-1.5, -r * 0.75, 3, r * 1.5)
    ctx.fillStyle = '#ffd700'
    ctx.fillRect(-2, r * 0.65, 4, 3)
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.45)
    ctx.bezierCurveTo(dir * 12, -r * 0.65, dir * 18, -r * 0.55, dir * 16, -r * 0.25)
    ctx.bezierCurveTo(dir * 10, -r * 0.35, dir * 4, -r * 0.35, 0, -r * 0.35)
    ctx.fillStyle = '#ffd700'
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = '#fef08a'
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()

  const kw = r * 0.7
  const kh = r * 0.8
  const kx = cx - kw * 0.5
  const ky = cy - kh * 0.35

  const stoneGrad = ctx.createLinearGradient(kx, ky, kx + kw, ky + kh)
  stoneGrad.addColorStop(0, '#52525b')
  stoneGrad.addColorStop(0.5, '#3f3f46')
  stoneGrad.addColorStop(1, '#27272a')
  ctx.fillStyle = stoneGrad
  ctx.beginPath()
  ctx.rect(kx, ky, kw, kh)
  ctx.fill()
  ctx.lineWidth = 1.2
  ctx.strokeStyle = '#d4af37'
  ctx.stroke()

  ctx.fillStyle = '#71717a'
  for (let c = 0; c < 4; c++) {
    ctx.fillRect(kx + (c * kw) / 4 + 1, ky - 5, kw / 4 - 2, 6)
  }

  const tw = kw * 0.35
  const th = kh * 0.9
  for (const bx of [kx - tw * 0.6, kx + kw - tw * 0.4]) {
    ctx.fillStyle = '#3f3f46'
    ctx.fillRect(bx, ky - 3, tw, th)
    ctx.strokeStyle = '#b45309'
    ctx.lineWidth = 1
    ctx.strokeRect(bx, ky - 3, tw, th)
    ctx.beginPath()
    ctx.moveTo(bx - 1, ky - 3)
    ctx.lineTo(bx + tw * 0.5, ky - 10)
    ctx.lineTo(bx + tw + 1, ky - 3)
    ctx.closePath()
    ctx.fillStyle = '#d97706'
    ctx.fill()
    ctx.stroke()
  }

  const gw = kw * 0.4
  const gh = kh * 0.5
  const gx = cx - gw * 0.5
  const gy = cy + kh * 0.65 - gh
  ctx.beginPath()
  ctx.arc(cx, gy + gh * 0.4, gw * 0.5, Math.PI, 0)
  ctx.lineTo(gx + gw, gy + gh)
  ctx.lineTo(gx, gy + gh)
  ctx.closePath()
  const gateGlow = ctx.createRadialGradient(cx, gy + gh * 0.6, 2, cx, gy + gh * 0.6, gw)
  gateGlow.addColorStop(0, '#fef08a')
  gateGlow.addColorStop(0.7, '#f59e0b')
  gateGlow.addColorStop(1, '#78350f')
  ctx.fillStyle = gateGlow
  ctx.fill()

  ctx.strokeStyle = '#1c1917'
  ctx.lineWidth = 1.2
  for (let bar = 1; bar < 4; bar++) {
    ctx.beginPath()
    ctx.moveTo(gx + (bar * gw) / 4, gy + gh * 0.2)
    ctx.lineTo(gx + (bar * gw) / 4, gy + gh)
    ctx.stroke()
  }

  const crownY = ky - 11
  ctx.beginPath()
  ctx.moveTo(cx - 10, crownY)
  ctx.lineTo(cx - 12, crownY - 7)
  ctx.lineTo(cx - 5, crownY - 3)
  ctx.lineTo(cx, crownY - 9)
  ctx.lineTo(cx + 5, crownY - 3)
  ctx.lineTo(cx + 12, crownY - 7)
  ctx.lineTo(cx + 10, crownY)
  ctx.closePath()
  ctx.fillStyle = '#ffd700'
  ctx.fill()
  ctx.strokeStyle = '#fef08a'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.fillStyle = '#ef4444'
  ctx.beginPath()
  ctx.arc(cx, crownY - 2, 2.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function drawSindriForgeCrestStatic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save()
  const flameGrad = ctx.createLinearGradient(cx, cy + r * 0.4, cx, cy - r * 0.8)
  flameGrad.addColorStop(0, 'rgba(239, 68, 68, 0.85)')
  flameGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.7)')
  flameGrad.addColorStop(1, 'rgba(254, 240, 138, 0)')
  ctx.fillStyle = flameGrad
  ctx.beginPath()
  ctx.moveTo(cx - r * 0.6, cy + r * 0.3)
  ctx.quadraticCurveTo(cx - r * 0.4, cy - r * 0.5, cx - r * 0.2, cy - r * 0.7)
  ctx.quadraticCurveTo(cx, cy - r * 0.4, cx + r * 0.1, cy - r * 0.75)
  ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.45, cx + r * 0.6, cy + r * 0.3)
  ctx.closePath()
  ctx.fill()

  const stumpW = r * 0.75
  const stumpH = r * 0.3
  const stumpX = cx - stumpW * 0.5
  const stumpY = cy + r * 0.35
  ctx.fillStyle = '#451a03'
  ctx.fillRect(stumpX, stumpY, stumpW, stumpH)
  ctx.fillStyle = '#27272a'
  ctx.fillRect(stumpX - 1, stumpY + stumpH * 0.3, stumpW + 2, 4)

  const anvilW = r * 0.9
  const anvilH = r * 0.45
  const ax = cx - anvilW * 0.5
  const ay = stumpY - anvilH
  ctx.beginPath()
  ctx.moveTo(ax - 2, ay + 3)
  ctx.quadraticCurveTo(ax + anvilW * 0.25, ay + 2, ax + anvilW * 0.28, ay)
  ctx.lineTo(ax + anvilW * 0.85, ay)
  ctx.lineTo(ax + anvilW * 0.88, ay + 7)
  ctx.quadraticCurveTo(ax + anvilW * 0.65, ay + anvilH * 0.55, ax + anvilW * 0.8, ay + anvilH)
  ctx.lineTo(ax + anvilW * 0.2, ay + anvilH)
  ctx.quadraticCurveTo(ax + anvilW * 0.35, ay + anvilH * 0.55, ax - 2, ay + 3)
  ctx.closePath()

  const anvilGrad = ctx.createLinearGradient(ax, ay, ax + anvilW, ay + anvilH)
  anvilGrad.addColorStop(0, '#52525b')
  anvilGrad.addColorStop(0.5, '#27272a')
  anvilGrad.addColorStop(1, '#18181b')
  ctx.fillStyle = anvilGrad
  ctx.fill()
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.fillStyle = '#ff5722'
  ctx.fillRect(ax + anvilW * 0.35, ay, anvilW * 0.45, 2.5)
  ctx.restore()
}

export function drawSindriForgeCrestDynamic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  hover: number,
): void {
  const ay = cy + r * 0.35 - r * 0.45
  const strikePhase = Math.sin(time * 4)
  const hammerAngle = -0.45 + (hover > 0.05 ? strikePhase * 0.25 : strikePhase * 0.12)
  ctx.save()
  ctx.translate(cx + 4, ay)
  ctx.rotate(hammerAngle)
  ctx.fillStyle = '#78350f'
  ctx.fillRect(-2, -r * 0.72, 4, r * 0.72)
  ctx.fillStyle = '#b45309'
  ctx.fillRect(-2.5, -r * 0.62, 5, r * 0.34)
  ctx.fillStyle = '#3f3f46'
  ctx.fillRect(-10, -r * 0.82, 20, 11)
  ctx.strokeStyle = '#ffd700'
  ctx.lineWidth = 1
  ctx.strokeRect(-10, -r * 0.82, 20, 11)
  ctx.restore()

  const sparkOriginX = cx + 8
  const sparkOriginY = ay + 1
  ctx.strokeStyle = '#fef08a'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  for (let s = 0; s < 6; s++) {
    const sparkAngle = -Math.PI * 0.15 - (s / 6) * Math.PI * 0.85 + Math.sin(time * 12 + s) * 0.2
    const sparkDist = 6 + (Math.sin(time * 8 + s * 2) * 0.5 + 0.5) * 14
    ctx.moveTo(sparkOriginX, sparkOriginY)
    ctx.lineTo(
      sparkOriginX + Math.cos(sparkAngle) * sparkDist,
      sparkOriginY + Math.sin(sparkAngle) * sparkDist,
    )
  }
  ctx.stroke()
}

export function drawAndvariFallsCrestStatic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  isLight: boolean,
): void {
  ctx.save()
  for (let stream = -2; stream <= 2; stream++) {
    const sx = cx + stream * 8
    ctx.strokeStyle = isLight
      ? stream % 2 === 0
        ? 'rgba(2, 132, 199, 0.72)'
        : 'rgba(3, 105, 161, 0.55)'
      : stream % 2 === 0
        ? 'rgba(224, 242, 254, 0.7)'
        : 'rgba(125, 211, 252, 0.6)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(sx, cy - r * 0.75)
    ctx.bezierCurveTo(sx + (stream % 2 === 0 ? 2 : -2), cy, sx - 2, cy + r * 0.4, sx, cy + r * 0.7)
    ctx.stroke()
  }

  ctx.strokeStyle = isLight ? 'rgba(3, 105, 161, 0.72)' : 'rgba(224, 242, 254, 0.8)'
  ctx.lineWidth = 1.2
  for (let rip = 1; rip <= 3; rip++) {
    const ripR = r * 0.3 + rip * 5
    ctx.beginPath()
    ctx.ellipse(cx, cy + r * 0.55, ripR, ripR * 0.32, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawAndvariFallsCrestDynamic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
): void {
  const ringR = r * 0.42
  ctx.save()
  ctx.translate(cx, cy - 2)
  ctx.rotate(time * 0.6)

  ctx.beginPath()
  ctx.arc(0, 0, ringR, 0, Math.PI * 2)
  ctx.lineWidth = 8.5
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)'
  ctx.stroke()
  ctx.lineWidth = 4.5
  ctx.strokeStyle = '#ffd700'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, ringR - 2.5, 0, Math.PI * 2)
  ctx.lineWidth = 1.2
  ctx.strokeStyle = '#b45309'
  ctx.stroke()

  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.arc(ringR, 0, 3.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ef4444'
  ctx.fillRect(ringR - 1, -1, 1.5, 1.5)
  ctx.restore()

  const gemPulse = Math.sin(time * 3) * 0.15 + 0.85
  ctx.fillStyle = 'rgba(56, 189, 248, 0.38)'
  ctx.beginPath()
  ctx.arc(cx, cy - 2, 9 * gemPulse, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#bae6fd'
  ctx.beginPath()
  ctx.moveTo(cx, cy - 8)
  ctx.lineTo(cx + 5, cy - 2)
  ctx.lineTo(cx, cy + 4)
  ctx.lineTo(cx - 5, cy - 2)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 0.8
  ctx.stroke()
}

export function drawAlthjofsWheelCrestStatic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save()
  const riverGrad = ctx.createLinearGradient(cx - r, cy, cx + r, cy)
  riverGrad.addColorStop(0, '#0f766e')
  riverGrad.addColorStop(0.5, '#14b8a6')
  riverGrad.addColorStop(1, '#0d9488')
  ctx.fillStyle = riverGrad
  ctx.fillRect(cx - r * 0.7, cy + r * 0.25, r * 1.4, r * 0.45)

  ctx.fillStyle = '#78350f'
  ctx.beginPath()
  ctx.moveTo(cx - r * 0.75, cy + r * 0.35)
  ctx.lineTo(cx + r * 0.75, cy + r * 0.22)
  ctx.lineTo(cx + r * 0.75, cy + r * 0.48)
  ctx.lineTo(cx - r * 0.75, cy + r * 0.6)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#451a03'
  ctx.lineWidth = 1.2
  ctx.stroke()

  for (const [gx, gy] of [
    [-12, 14],
    [0, 10],
    [14, 7],
  ]) {
    ctx.fillStyle = '#ffd700'
    ctx.beginPath()
    ctx.arc(cx + gx, cy + gy, 2.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fef08a'
    ctx.stroke()
  }
  ctx.restore()
}

export function drawAlthjofsWheelCrestDynamic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
): void {
  const wheelR = r * 0.52
  ctx.save()
  ctx.translate(cx, cy - 3)
  ctx.rotate(time * 1.4)

  ctx.beginPath()
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2)
  ctx.lineWidth = 3.5
  ctx.strokeStyle = '#92400e'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, wheelR - 3, 0, Math.PI * 2)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#d97706'
  ctx.stroke()

  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let sp = 0; sp < 4; sp++) {
    const a = (sp * Math.PI) / 4
    const dx = Math.cos(a) * wheelR
    const dy = Math.sin(a) * wheelR
    ctx.moveTo(-dx, -dy)
    ctx.lineTo(dx, dy)
  }
  ctx.stroke()

  ctx.fillStyle = '#b45309'
  for (let sp = 0; sp < 8; sp++) {
    ctx.rotate(Math.PI / 4)
    ctx.fillRect(-3.5, wheelR - 2, 7, 5)
  }

  ctx.fillStyle = '#d4af37'
  ctx.beginPath()
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#1c1917'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()

  ctx.fillStyle = 'rgba(204, 251, 241, 0.75)'
  ctx.beginPath()
  for (let sp = 0; sp < 4; sp++) {
    const spx = cx - 14 + sp * 8 + Math.sin(time * 6 + sp) * 2
    const spy = cy + 4 + Math.cos(time * 5 + sp) * 2
    ctx.moveTo(spx + 1.8, spy)
    ctx.arc(spx, spy, 1.8, 0, Math.PI * 2)
  }
  ctx.fill()
}
