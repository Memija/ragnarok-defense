export interface WaterwayBastionGeometry {
  h: number
  wallW: number
  quayLeft: number
  bastionLeft: number
  bastionRight: number
  bastionW: number
  bastionCenterX: number
  wingW: number
  wingCenterX: number
  balconyFloorY: number
  embTopY: number
  gateTop: number
  gateH: number
  gateW: number
  gateX: number
}

export function computeWaterwayBastionGeometry(wallW: number, h: number): WaterwayBastionGeometry {
  const quayLeft = wallW - 60
  const bastionLeft = Math.max(76, Math.round(wallW * 0.28))
  const bastionRight = wallW - 58
  const bastionW = Math.max(56, bastionRight - bastionLeft)
  const bastionCenterX = Math.round((bastionLeft + bastionRight) / 2)
  const wingW = bastionLeft - 8
  const wingCenterX = Math.round(wingW / 2) + 2
  const balconyFloorY = Math.round(h * 0.28)
  const embTopY = Math.max(38, balconyFloorY - 85)
  const gateTop = Math.round(balconyFloorY + 34)
  const gateH = Math.max(120, h - gateTop - 28)
  const gateW = Math.min(84, bastionW + 4)
  const gateX = bastionCenterX - gateW / 2
  return {
    h,
    wallW,
    quayLeft,
    bastionLeft,
    bastionRight,
    bastionW,
    bastionCenterX,
    wingW,
    wingCenterX,
    balconyFloorY,
    embTopY,
    gateTop,
    gateH,
    gateW,
    gateX,
  }
}

export function drawWaterwayBasaltAndWing(
  ctx: CanvasRenderingContext2D,
  geo: WaterwayBastionGeometry,
  isLight: boolean,
  city?: string,
): void {
  const {
    h,
    wallW,
    quayLeft,
    bastionLeft,
    wingW,
    wingCenterX,
    balconyFloorY,
    embTopY,
    gateTop,
    gateH,
    gateX,
  } = geo

  const courses = [42, 36, 46, 38, 44, 40, 48, 38, 44, 42, 46, 38, 44]
  let curY = 0
  let cIdx = 0
  while (curY < h) {
    const cH = courses[cIdx % courses.length]
    const nextY = Math.min(h, curY + cH)

    ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(2, 6, 8, 0.75)'
    ctx.fillRect(0, nextY - 2, wallW, 3)

    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(45, 212, 191, 0.08)'
    ctx.fillRect(0, curY, wallW, 2)

    const blockW = 68 + ((cIdx * 31) % 24)
    const shift = ((cIdx % 2) * (blockW * 0.5)) % blockW
    for (let bx = shift; bx < wallW; bx += blockW) {
      ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.10)' : 'rgba(2, 6, 8, 0.65)'
      ctx.fillRect(bx - 1, curY, 2, cH)
      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.35)' : 'rgba(45, 212, 191, 0.05)'
      ctx.fillRect(bx + 1, curY, 1, cH)
    }

    curY = nextY
    cIdx++
  }

  const seepGrad = ctx.createLinearGradient(wallW, 0, 0, 0)
  seepGrad.addColorStop(0, isLight ? 'rgba(20, 184, 166, 0.14)' : 'rgba(20, 184, 166, 0.22)')
  seepGrad.addColorStop(0.5, isLight ? 'rgba(13, 148, 136, 0.06)' : 'rgba(13, 148, 136, 0.10)')
  seepGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = seepGrad
  ctx.fillRect(0, 0, wallW, h)

  const trickleX = [wallW * 0.32, wallW * 0.54, wallW * 0.74, wallW * 0.88]
  for (let ti = 0; ti < trickleX.length; ti++) {
    const tx = trickleX[ti]
    const tLen = h * (0.35 + 0.3 * Math.sin(ti * 1.9 + 1.2))
    const tGrad = ctx.createLinearGradient(tx, 0, tx, tLen)
    tGrad.addColorStop(0, 'rgba(45, 212, 191, 0.16)')
    tGrad.addColorStop(0.6, 'rgba(20, 184, 166, 0.08)')
    tGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = tGrad
    ctx.fillRect(tx - 1.5, 0, 3, tLen)
  }

  const seamShadow = ctx.createLinearGradient(quayLeft - 10, 0, quayLeft + 4, 0)
  seamShadow.addColorStop(0, 'rgba(0, 0, 0, 0)')
  seamShadow.addColorStop(0.7, isLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(2, 6, 8, 0.75)')
  seamShadow.addColorStop(1, 'rgba(20, 184, 166, 0.18)')
  ctx.fillStyle = seamShadow
  ctx.fillRect(quayLeft - 10, 0, 14, h)

  const corniceGrad = ctx.createLinearGradient(0, 0, 0, 24)
  if (isLight) {
    corniceGrad.addColorStop(0, '#94a3b8')
    corniceGrad.addColorStop(0.6, '#cbd5e1')
    corniceGrad.addColorStop(1, 'rgba(203, 213, 225, 0)')
  } else {
    corniceGrad.addColorStop(0, '#030709')
    corniceGrad.addColorStop(0.6, '#0a161c')
    corniceGrad.addColorStop(1, 'rgba(10, 22, 28, 0)')
  }
  ctx.fillStyle = corniceGrad
  ctx.fillRect(0, 0, quayLeft, 24)

  ctx.fillStyle = isLight ? '#64748b' : '#081318'
  ctx.fillRect(0, 0, quayLeft, 12)
  ctx.fillStyle = '#b45309'
  ctx.fillRect(0, 12, quayLeft, 3.5)
  ctx.fillStyle = '#14b8a6'
  ctx.fillRect(0, 15.5, quayLeft, 1.5)
  for (let cx = 10; cx < quayLeft - 12; cx += 22) {
    ctx.fillStyle = isLight ? '#94a3b8' : '#0d1d24'
    ctx.fillRect(cx, 17, 12, 6)
    ctx.strokeStyle = '#0f766e'
    ctx.lineWidth = 1
    ctx.strokeRect(cx, 17, 12, 6)
  }

  const pilasterX = bastionLeft - 8
  const pilasterGrad = ctx.createLinearGradient(pilasterX, 0, pilasterX + 8, 0)
  if (isLight) {
    pilasterGrad.addColorStop(0, '#94a3b8')
    pilasterGrad.addColorStop(0.5, '#cbd5e1')
    pilasterGrad.addColorStop(1, '#64748b')
  } else {
    pilasterGrad.addColorStop(0, '#050c0f')
    pilasterGrad.addColorStop(0.5, '#12252e')
    pilasterGrad.addColorStop(1, '#04090c')
  }
  ctx.fillStyle = pilasterGrad
  ctx.fillRect(pilasterX, 16, 7, h - 16)
  ctx.fillStyle = '#0f766e'
  ctx.fillRect(pilasterX + 2.5, 16, 2, h - 16)

  for (let py = 48; py < h - 30; py += 68) {
    ctx.fillStyle = '#b45309'
    ctx.fillRect(pilasterX - 1, py, 9, 5)
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 0.9
    ctx.strokeRect(pilasterX - 1, py, 9, 5)
  }

  const crestY = Math.max(58, embTopY + 18)
  const crestR = Math.min(24, Math.floor(wingW * 0.36))
  ctx.save()
  ctx.translate(wingCenterX, crestY)
  ctx.fillStyle = isLight ? '#cbd5e1' : '#071217'
  ctx.beginPath()
  for (let oi = 0; oi < 8; oi++) {
    const ang = (oi * Math.PI) / 4 + Math.PI / 8
    const ox = Math.cos(ang) * crestR
    const oy = Math.sin(ang) * crestR
    if (oi === 0) {
      ctx.moveTo(ox, oy)
    } else {
      ctx.lineTo(ox, oy)
    }
  }
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#d97706'
  ctx.lineWidth = 2.2
  ctx.stroke()

  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, 0, crestR - 5, 0, Math.PI * 2)
  ctx.stroke()

  if (city === 'althjofs-wheel') {
    const emblemR = Math.max(9, crestR - 9)
    ctx.strokeStyle = '#d97706'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.arc(0, 0, emblemR, 0, Math.PI * 2)
    ctx.stroke()

    for (let sp = 0; sp < 8; sp++) {
      const sa = (sp * Math.PI) / 4
      ctx.strokeStyle = '#b45309'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(sa) * emblemR, Math.sin(sa) * emblemR)
      ctx.stroke()

      ctx.fillStyle = '#fbbf24'
      ctx.fillRect(Math.cos(sa) * (emblemR + 0.5) - 1.5, Math.sin(sa) * (emblemR + 0.5) - 1.5, 3, 3)
    }

    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(-1.4, -6, 2.8, 13)
    ctx.fillRect(-5.5, -7, 11, 4)
    ctx.strokeStyle = '#78350f'
    ctx.lineWidth = 0.8
    ctx.strokeRect(-5.5, -7, 11, 4)

    ctx.fillStyle = '#2dd4bf'
    ctx.shadowColor = '#14b8a6'
    ctx.shadowBlur = 5
    ctx.beginPath()
    ctx.arc(0, -5, 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
  } else {
    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(-2, -10, 4, 21)
    ctx.beginPath()
    ctx.moveTo(-11, -11)
    ctx.lineTo(11, -11)
    ctx.lineTo(9, -4)
    ctx.lineTo(-9, -4)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#78350f'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = '#2dd4bf'
    ctx.shadowColor = '#14b8a6'
    ctx.shadowBlur = 5
    ctx.beginPath()
    ctx.arc(0, -7.5, 2.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
  }
  ctx.restore()

  const boilerW = Math.min(48, wingW - 12)
  const boilerX = wingCenterX - boilerW / 2
  const boilerBotY = balconyFloorY + 18
  const boilerTopY = boilerBotY - 58

  ctx.fillStyle = '#78350f'
  ctx.fillRect(wingCenterX - 3, boilerTopY - 22, 6, 24)
  ctx.fillRect(wingCenterX - 3, boilerTopY - 22, quayLeft - wingCenterX + 3, 5)
  ctx.fillStyle = '#d97706'
  ctx.fillRect(wingCenterX - 1.5, boilerTopY - 21, 3, 22)
  ctx.fillRect(wingCenterX - 1.5, boilerTopY - 20.5, quayLeft - wingCenterX + 1.5, 2.5)

  ctx.fillStyle = isLight ? '#475569' : '#04080b'
  ctx.beginPath()
  ctx.moveTo(boilerX, boilerTopY + boilerW / 2)
  ctx.arc(wingCenterX, boilerTopY + boilerW / 2, boilerW / 2, Math.PI, 0)
  ctx.lineTo(boilerX + boilerW, boilerBotY)
  ctx.lineTo(boilerX, boilerBotY)
  ctx.closePath()
  ctx.fill()

  const boilerGlow = ctx.createRadialGradient(
    wingCenterX,
    boilerBotY - 12,
    2,
    wingCenterX,
    boilerBotY - 14,
    boilerW * 0.65,
  )
  boilerGlow.addColorStop(0, 'rgba(251, 191, 36, 0.85)')
  boilerGlow.addColorStop(0.45, 'rgba(234, 88, 12, 0.55)')
  boilerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = boilerGlow
  ctx.fill()

  ctx.strokeStyle = '#b45309'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(wingCenterX, boilerTopY + boilerW / 2, boilerW / 2, Math.PI, 0)
  ctx.stroke()
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.strokeStyle = isLight ? '#1e293b' : '#0f172a'
  ctx.lineWidth = 2.4
  for (let gb = -2; gb <= 2; gb++) {
    const gbx = wingCenterX + gb * (boilerW * 0.17)
    ctx.beginPath()
    ctx.moveTo(gbx, boilerTopY + boilerW * 0.42)
    ctx.lineTo(gbx, boilerBotY - 2)
    ctx.stroke()
  }
  ctx.fillStyle = '#92400e'
  ctx.fillRect(boilerX + 2, boilerBotY - 18, boilerW - 4, 4)
  ctx.fillStyle = isLight ? '#94a3b8' : '#0b181f'
  ctx.fillRect(boilerX - 3, boilerBotY - 3, boilerW + 6, 7)
  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 1.2
  ctx.strokeRect(boilerX - 3, boilerBotY - 3, boilerW + 6, 7)

  const winchW = Math.min(50, wingW - 10)
  const winchX = wingCenterX - winchW / 2
  const winchTopY = gateTop + 8
  const winchH = Math.max(105, gateH - 18)

  ctx.fillStyle = isLight ? '#64748b' : '#03070a'
  ctx.beginPath()
  ctx.roundRect(winchX, winchTopY, winchW, winchH, 6)
  ctx.fill()
  ctx.strokeStyle = '#0f766e'
  ctx.lineWidth = 1.8
  ctx.stroke()

  const cylX = winchX + 10
  const cylGrad = ctx.createLinearGradient(cylX - 5, 0, cylX + 5, 0)
  cylGrad.addColorStop(0, '#0f766e')
  cylGrad.addColorStop(0.5, '#5eead4')
  cylGrad.addColorStop(1, '#115e59')
  ctx.fillStyle = cylGrad
  ctx.fillRect(cylX - 4, winchTopY + 12, 8, winchH - 24)
  ctx.fillStyle = '#b45309'
  for (let cy = winchTopY + 12; cy <= winchTopY + winchH - 16; cy += 26) {
    ctx.fillRect(cylX - 6, cy, 12, 4)
  }

  const pulleyY = gateTop + 14
  ctx.strokeStyle = isLight ? '#334155' : '#64748b'
  ctx.lineWidth = 2.2
  ctx.setLineDash([4, 2])
  ctx.beginPath()
  ctx.moveTo(wingCenterX + 8, winchTopY + winchH - 28)
  ctx.lineTo(wingCenterX + 8, pulleyY)
  ctx.lineTo(gateX + 12, pulleyY)
  ctx.lineTo(gateX + 12, gateTop + 42)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = '#b45309'
  ctx.beginPath()
  ctx.arc(wingCenterX + 8, pulleyY, 5.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1.2
  ctx.stroke()

  const cwX = wingCenterX + 1
  const cwY = winchTopY + winchH - 36
  ctx.fillStyle = isLight ? '#475569' : '#0f1f26'
  ctx.fillRect(cwX, cwY, 15, 22)
  ctx.strokeStyle = '#d97706'
  ctx.lineWidth = 1.4
  ctx.strokeRect(cwX, cwY, 15, 22)
  ctx.fillStyle = '#2dd4bf'
  ctx.font = 'bold 9px serif'
  ctx.textAlign = 'center'
  ctx.fillText('ᚢ', cwX + 7.5, cwY + 14)
}

export function drawWaterwayBalcony(
  ctx: CanvasRenderingContext2D,
  geo: WaterwayBastionGeometry,
  isLight: boolean,
): void {
  const { bastionW, bastionCenterX, balconyFloorY, embTopY } = geo
  const embW = Math.min(76, bastionW)
  const embX = bastionCenterX - embW / 2

  const bannerPositions = [embX + 10, embX + embW - 22]
  for (let bi = 0; bi < bannerPositions.length; bi++) {
    const bx = bannerPositions[bi]
    const byTop = balconyFloorY + 4
    ctx.fillStyle = '#0f2930'
    ctx.beginPath()
    ctx.moveTo(bx, byTop)
    ctx.lineTo(bx + 12, byTop)
    ctx.lineTo(bx + 12, byTop + 22)
    ctx.lineTo(bx + 6, byTop + 28)
    ctx.lineTo(bx, byTop + 22)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#d97706'
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.fillStyle = '#2dd4bf'
    ctx.font = 'bold 8px serif'
    ctx.textAlign = 'center'
    ctx.fillText(bi === 0 ? 'ᛟ' : 'ᛏ', bx + 6, byTop + 16)
  }

  ctx.fillStyle = isLight ? '#94a3b8' : '#060d10'
  const corbels = [embX + 8, bastionCenterX, embX + embW - 8]
  for (const cx of corbels) {
    ctx.beginPath()
    ctx.moveTo(cx - 7, balconyFloorY)
    ctx.lineTo(cx + 7, balconyFloorY)
    ctx.lineTo(cx + 4, balconyFloorY + 22)
    ctx.lineTo(cx - 4, balconyFloorY + 22)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#0f766e'
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  ctx.fillStyle = isLight ? '#cbd5e1' : '#0b181f'
  ctx.beginPath()
  ctx.moveTo(embX - 5, embTopY + embW / 2)
  ctx.arc(bastionCenterX, embTopY + embW / 2, embW / 2 + 5, Math.PI, 0)
  ctx.lineTo(embX + embW + 5, balconyFloorY)
  ctx.lineTo(embX - 5, balconyFloorY)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#d97706'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.fillStyle = isLight ? '#64748b' : '#03070a'
  ctx.beginPath()
  ctx.moveTo(embX, embTopY + embW / 2)
  ctx.arc(bastionCenterX, embTopY + embW / 2, embW / 2, Math.PI, 0)
  ctx.lineTo(embX + embW, balconyFloorY)
  ctx.lineTo(embX, balconyFloorY)
  ctx.closePath()
  ctx.fill()

  const innerForge = ctx.createRadialGradient(
    bastionCenterX,
    embTopY + 45,
    4,
    bastionCenterX,
    embTopY + 45,
    embW * 0.65,
  )
  innerForge.addColorStop(0, 'rgba(245, 158, 11, 0.42)')
  innerForge.addColorStop(0.65, 'rgba(13, 148, 136, 0.16)')
  innerForge.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = innerForge
  ctx.fill()

  ctx.strokeStyle = '#0f766e'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(bastionCenterX, embTopY + embW / 2, embW / 2, Math.PI, 0)
  ctx.stroke()

  ctx.fillStyle = isLight ? '#cbd5e1' : '#14252e'
  ctx.beginPath()
  ctx.moveTo(bastionCenterX - 8, embTopY - 4)
  ctx.lineTo(bastionCenterX + 8, embTopY - 4)
  ctx.lineTo(bastionCenterX + 6, embTopY + 15)
  ctx.lineTo(bastionCenterX - 6, embTopY + 15)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = '#2dd4bf'
  ctx.shadowColor = '#14b8a6'
  ctx.shadowBlur = 5
  ctx.font = 'bold 9px serif'
  ctx.textAlign = 'center'
  ctx.fillText('ᛟ', bastionCenterX, embTopY + 10)
  ctx.shadowBlur = 0

  const parapetTop = balconyFloorY - 14
  const parapetGrad = ctx.createLinearGradient(embX - 2, parapetTop, embX + embW + 2, balconyFloorY)
  if (isLight) {
    parapetGrad.addColorStop(0, '#e2e8f0')
    parapetGrad.addColorStop(0.5, '#cbd5e1')
    parapetGrad.addColorStop(1, '#94a3b8')
  } else {
    parapetGrad.addColorStop(0, '#0c181e')
    parapetGrad.addColorStop(0.5, '#152a33')
    parapetGrad.addColorStop(1, '#081216')
  }
  ctx.fillStyle = parapetGrad
  ctx.beginPath()
  ctx.roundRect(embX - 4, parapetTop, embW + 8, balconyFloorY - parapetTop + 4, 3)
  ctx.fill()
  ctx.strokeStyle = '#0f766e'
  ctx.lineWidth = 1.6
  ctx.stroke()

  for (const sx of [embX + 14, bastionCenterX, embX + embW - 14]) {
    ctx.fillStyle = '#92400e'
    ctx.beginPath()
    ctx.arc(sx, parapetTop + 8, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 1
    ctx.stroke()
  }

  ctx.fillStyle = '#14b8a6'
  ctx.fillRect(embX - 6, parapetTop - 2, embW + 12, 4)
}
