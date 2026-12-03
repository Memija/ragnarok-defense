export function drawNonSvartalfheimKeep(
  ctx: CanvasRenderingContext2D,
  wallW: number,
  height: number,
  realm: string,
  isLight: boolean,
): void {
  const beamColor =
    realm === 'jotunheim' || realm === 'niflheim'
      ? '#38bdf8'
      : realm === 'helheim' || realm === 'muspelheim'
        ? '#ef4444'
        : realm === 'vanaheim' || realm === 'midgard'
          ? '#4ade80'
          : '#38bdf8'

  const beamHighlight =
    realm === 'jotunheim' || realm === 'niflheim'
      ? '#bae6fd'
      : realm === 'helheim' || realm === 'muspelheim'
        ? '#fecaca'
        : realm === 'vanaheim' || realm === 'midgard'
          ? '#bbf7d0'
          : '#bae6fd'

  ctx.fillStyle = beamColor
  ctx.fillRect(wallW - 8, 0, 8, height)
  ctx.fillStyle = beamHighlight
  ctx.fillRect(wallW - 3, 0, 3, height)

  const winW = Math.min(130, Math.max(80, wallW - 40))
  const winX = (wallW - 8 - winW) / 2
  const winArchR = winW / 2

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(winX, 30 + winArchR)
  ctx.arc(winX + winArchR, 30 + winArchR, winArchR, Math.PI, 0)
  ctx.lineTo(winX + winW, 220)
  ctx.lineTo(winX, 220)
  ctx.closePath()

  const frameGrad = ctx.createLinearGradient(winX, 30, winX + winW, 220)
  if (isLight) {
    frameGrad.addColorStop(0, '#f8fafc')
    frameGrad.addColorStop(0.5, '#e2e8f0')
    frameGrad.addColorStop(1, '#cbd5e1')
  } else {
    frameGrad.addColorStop(0, '#1c2529')
    frameGrad.addColorStop(1, '#0e171b')
  }
  ctx.fillStyle = frameGrad
  ctx.fill()
  ctx.strokeStyle = isLight ? '#94a3b8' : '#0a1014'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = isLight ? '#cbd5e1' : '#142026'
  ctx.fillRect(winX - 4, 218, winW + 8, 6)
  ctx.strokeStyle = isLight ? '#94a3b8' : '#0a1014'
  ctx.lineWidth = 1
  ctx.strokeRect(winX - 4, 218, winW + 8, 6)

  const innerW = winW - 24
  const innerX = winX + 12
  const innerArchR = innerW / 2
  ctx.beginPath()
  ctx.moveTo(innerX, 45 + innerArchR)
  ctx.arc(innerX + innerArchR, 45 + innerArchR, innerArchR, Math.PI, 0)
  ctx.lineTo(innerX + innerW, 205)
  ctx.lineTo(innerX, 205)
  ctx.closePath()

  const innerGrad = ctx.createLinearGradient(innerX, 45, innerX, 205)
  if (isLight) {
    innerGrad.addColorStop(0, '#fffbeb')
    innerGrad.addColorStop(0.35, '#fef3c7')
    innerGrad.addColorStop(1, '#fde68a')
  } else {
    innerGrad.addColorStop(0, '#ffcc80')
    innerGrad.addColorStop(0.5, '#ffb74d')
    innerGrad.addColorStop(1, '#f57c00')
  }
  ctx.fillStyle = innerGrad
  ctx.shadowBlur = isLight ? 12 : 24
  ctx.shadowColor = isLight ? 'rgba(245, 158, 11, 0.45)' : '#ffb74d'
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.strokeStyle = isLight ? '#f59e0b' : '#b45309'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.restore()

  drawThorAndAtreus(ctx, winX)
  drawOdinCommandBalcony(ctx, wallW, isLight)
}

function drawThorAndAtreus(ctx: CanvasRenderingContext2D, winX: number): void {
  ctx.save()
  ctx.translate(winX - 15, 0)
  ctx.fillStyle = 'rgba(0,0,0,0.6)'
  ctx.beginPath()
  ctx.ellipse(70, 160, 25, 8, 0, 0, Math.PI * 2)
  ctx.fill()

  const capeGrad = ctx.createLinearGradient(50, 110, 100, 170)
  capeGrad.addColorStop(0, '#b71c1c')
  capeGrad.addColorStop(1, '#7f0000')
  ctx.fillStyle = capeGrad
  ctx.beginPath()
  ctx.moveTo(55, 110)
  ctx.quadraticCurveTo(40, 140, 45, 170)
  ctx.lineTo(105, 170)
  ctx.quadraticCurveTo(90, 140, 85, 110)
  ctx.fill()

  const armorGrad = ctx.createLinearGradient(60, 110, 90, 150)
  armorGrad.addColorStop(0, '#cfd8dc')
  armorGrad.addColorStop(1, '#78909c')
  ctx.fillStyle = armorGrad
  ctx.beginPath()
  ctx.moveTo(60, 110)
  ctx.lineTo(90, 110)
  ctx.lineTo(85, 150)
  ctx.lineTo(65, 150)
  ctx.fill()

  ctx.fillStyle = '#81d4fa'
  ctx.shadowBlur = 10
  ctx.shadowColor = '#81d4fa'
  ctx.beginPath()
  ctx.arc(70, 120, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(80, 120, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(70, 135, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(80, 135, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.fillStyle = '#ffccbc'
  ctx.beginPath()
  ctx.arc(75, 95, 14, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#e0f7fa'
  ctx.shadowBlur = 15
  ctx.shadowColor = '#00bcd4'
  ctx.beginPath()
  ctx.arc(82, 92, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.fillStyle = '#fbc02d'
  ctx.beginPath()
  ctx.arc(75, 95, 15, Math.PI, -0.2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(60, 95)
  ctx.quadraticCurveTo(55, 110, 65, 120)
  ctx.quadraticCurveTo(70, 105, 75, 95)
  ctx.fill()

  ctx.strokeStyle = '#ffccbc'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(75, 115)
  ctx.lineTo(95, 120)
  ctx.lineTo(100, 130)
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.shadowBlur = 15
  ctx.shadowColor = '#42a5f5'
  ctx.beginPath()
  ctx.moveTo(90, 125)
  ctx.lineTo(110, 120)
  ctx.lineTo(115, 140)
  ctx.lineTo(95, 145)
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.fillStyle = '#546e7a'
  ctx.fillRect(35, 125, 20, 14)
  ctx.fillStyle = '#3e2723'
  ctx.fillRect(42, 110, 6, 20)
  ctx.strokeStyle = '#81d4fa'
  ctx.lineWidth = 1
  ctx.shadowBlur = 10
  ctx.shadowColor = '#81d4fa'
  ctx.strokeRect(35, 125, 20, 14)
  ctx.shadowBlur = 0
  ctx.restore()

  ctx.save()
  ctx.translate(winX - 15, 0)
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.beginPath()
  ctx.ellipse(45, 160, 15, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  const tunicGrad = ctx.createLinearGradient(40, 120, 50, 150)
  tunicGrad.addColorStop(0, '#8d6e63')
  tunicGrad.addColorStop(1, '#5d4037')
  ctx.fillStyle = tunicGrad
  ctx.beginPath()
  ctx.moveTo(35, 120)
  ctx.lineTo(55, 120)
  ctx.lineTo(50, 160)
  ctx.lineTo(40, 160)
  ctx.fill()

  ctx.strokeStyle = '#3e2723'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(35, 120)
  ctx.lineTo(50, 140)
  ctx.stroke()

  ctx.fillStyle = '#ffccbc'
  ctx.beginPath()
  ctx.arc(45, 108, 10, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#4e342e'
  ctx.beginPath()
  ctx.arc(45, 105, 10, Math.PI, 0)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(35, 105)
  ctx.lineTo(40, 112)
  ctx.lineTo(45, 105)
  ctx.fill()

  ctx.strokeStyle = '#d32f2f'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(42, 105)
  ctx.lineTo(48, 115)
  ctx.stroke()

  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.arc(49, 108, 1.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#a1887f'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(25, 110)
  ctx.quadraticCurveTo(15, 130, 25, 160)
  ctx.stroke()

  ctx.strokeStyle = '#eeeeee'
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.moveTo(25, 110)
  ctx.lineTo(25, 160)
  ctx.stroke()

  ctx.strokeStyle = '#ffccbc'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(45, 125)
  ctx.lineTo(30, 135)
  ctx.stroke()
  ctx.restore()
}

function drawOdinCommandBalcony(
  ctx: CanvasRenderingContext2D,
  wallW: number,
  isLight: boolean,
): void {
  const balW = Math.min(145, Math.max(90, wallW - 24))
  const balX = (wallW - 8 - balW) / 2

  ctx.save()
  const balGrad = ctx.createLinearGradient(balX, 250, balX + balW, 450)
  if (isLight) {
    balGrad.addColorStop(0, '#ffffff')
    balGrad.addColorStop(0.35, '#f1f5f9')
    balGrad.addColorStop(0.75, '#e2e8f0')
    balGrad.addColorStop(1, '#cbd5e1')
  } else {
    balGrad.addColorStop(0, '#263238')
    balGrad.addColorStop(0.5, '#1e293b')
    balGrad.addColorStop(1, '#0f172a')
  }
  ctx.fillStyle = balGrad
  ctx.beginPath()
  ctx.moveTo(balX, 250)
  ctx.lineTo(balX + balW, 250)
  ctx.lineTo(balX + balW - 12, 450)
  ctx.lineTo(balX + 12, 450)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = isLight ? '#94a3b8' : '#0a1014'
  ctx.lineWidth = 2
  ctx.stroke()

  for (let ci = 0; ci < 4; ci++) {
    const cx = balX + 18 + ci * ((balW - 36) / 3)
    ctx.fillStyle = isLight ? '#cbd5e1' : '#142026'
    ctx.beginPath()
    ctx.moveTo(cx - 5, 450)
    ctx.lineTo(cx + 5, 450)
    ctx.lineTo(cx, 465)
    ctx.closePath()
    ctx.fill()
  }

  const railGrad = ctx.createLinearGradient(balX, 245, balX + balW, 253)
  railGrad.addColorStop(0, '#d97706')
  railGrad.addColorStop(0.5, '#f59e0b')
  railGrad.addColorStop(1, '#b45309')
  ctx.fillStyle = railGrad
  ctx.beginPath()
  ctx.roundRect(balX - 3, 245, balW + 6, 8, 2)
  ctx.fill()
  ctx.strokeStyle = isLight ? '#92400e' : '#ffd54f'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.4)'
  ctx.lineWidth = 2
  for (let bi = 1; bi < 6; bi++) {
    const bx = balX + bi * (balW / 6)
    ctx.beginPath()
    ctx.moveTo(bx, 257)
    ctx.lineTo(bx, 280)
    ctx.stroke()
  }
  ctx.restore()

  ctx.save()
  const odinShift = balX + balW / 2 - 245
  ctx.translate(odinShift, 0)

  ctx.fillStyle = 'rgba(0,0,0,0.6)'
  ctx.beginPath()
  ctx.ellipse(245, 410, 30, 10, 0, 0, Math.PI * 2)
  ctx.fill()

  const odinCape = ctx.createLinearGradient(200, 300, 250, 420)
  odinCape.addColorStop(0, '#b71c1c')
  odinCape.addColorStop(1, '#4a148c')
  ctx.fillStyle = odinCape
  ctx.beginPath()
  ctx.moveTo(245, 290)
  ctx.quadraticCurveTo(195, 350, 205, 420)
  ctx.lineTo(270, 420)
  ctx.fill()

  const odinArmor = ctx.createLinearGradient(220, 300, 260, 380)
  odinArmor.addColorStop(0, '#ffe082')
  odinArmor.addColorStop(0.5, '#ffca28')
  odinArmor.addColorStop(1, '#ff8f00')
  ctx.fillStyle = odinArmor
  ctx.beginPath()
  ctx.moveTo(225, 290)
  ctx.lineTo(265, 290)
  ctx.lineTo(270, 340)
  ctx.lineTo(245, 390)
  ctx.lineTo(220, 340)
  ctx.fill()

  ctx.fillStyle = '#fff9c4'
  ctx.font = '16px serif'
  ctx.fillText('ᛟ', 238, 330)

  ctx.fillStyle = '#ffccbc'
  ctx.beginPath()
  ctx.arc(245, 275, 16, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#f5f5f5'
  ctx.beginPath()
  ctx.moveTo(230, 275)
  ctx.quadraticCurveTo(220, 320, 245, 340)
  ctx.quadraticCurveTo(270, 320, 260, 275)
  ctx.fill()

  ctx.strokeStyle = '#ffca28'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(230, 270)
  ctx.lineTo(260, 265)
  ctx.stroke()
  ctx.fillStyle = '#212121'
  ctx.beginPath()
  ctx.arc(240, 268, 5, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = odinArmor
  ctx.beginPath()
  ctx.arc(245, 270, 17, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.shadowBlur = 5
  ctx.shadowColor = '#fff'
  ctx.beginPath()
  ctx.moveTo(228, 265)
  ctx.quadraticCurveTo(205, 240, 210, 210)
  ctx.quadraticCurveTo(224, 230, 235, 255)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(262, 265)
  ctx.quadraticCurveTo(285, 240, 280, 210)
  ctx.quadraticCurveTo(266, 230, 255, 255)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.restore()
}
