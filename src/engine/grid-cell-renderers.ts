export interface GridRenderMetrics {
  rows: number
  cols: number
  startX: number
  cellWidth: number
  cellHeight: number
  width: number
  height: number
  realm: string
  city?: string
}

export function drawAlthjofCell(
  ctx: CanvasRenderingContext2D,
  grid: GridRenderMetrics,
  r: number,
  c: number,
  isLight: boolean,
): void {
  const x = grid.startX + c * grid.cellWidth
  const y = r * grid.cellHeight
  const isAlt = (r + c) % 2 === 0
  const tileX = x + 2.5
  const tileY = y + 3.5
  const tileW = grid.cellWidth - 5
  const tileH = grid.cellHeight - 7

  const tileGrad = ctx.createLinearGradient(tileX, tileY, tileX + tileW, tileY + tileH)
  if (isLight) {
    tileGrad.addColorStop(0, isAlt ? 'rgba(236, 248, 250, 0.74)' : 'rgba(247, 252, 253, 0.82)')
    tileGrad.addColorStop(0.55, isAlt ? 'rgba(214, 241, 244, 0.62)' : 'rgba(230, 247, 249, 0.70)')
    tileGrad.addColorStop(1, isAlt ? 'rgba(190, 232, 238, 0.54)' : 'rgba(212, 240, 244, 0.62)')
  } else {
    tileGrad.addColorStop(0, isAlt ? 'rgba(15, 27, 34, 0.50)' : 'rgba(11, 20, 26, 0.38)')
    tileGrad.addColorStop(0.55, isAlt ? 'rgba(11, 21, 28, 0.56)' : 'rgba(8, 16, 22, 0.44)')
    tileGrad.addColorStop(1, isAlt ? 'rgba(7, 15, 21, 0.64)' : 'rgba(5, 12, 17, 0.52)')
  }
  ctx.fillStyle = tileGrad
  ctx.beginPath()
  ctx.roundRect(tileX, tileY, tileW, tileH, 5)
  ctx.fill()

  ctx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.65)' : 'rgba(94, 234, 212, 0.14)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(tileX + 6, tileY + 1)
  ctx.lineTo(tileX + tileW - 6, tileY + 1)
  ctx.stroke()

  ctx.strokeStyle = isLight
    ? isAlt
      ? 'rgba(13, 148, 136, 0.34)'
      : 'rgba(15, 118, 110, 0.22)'
    : isAlt
      ? 'rgba(45, 212, 191, 0.22)'
      : 'rgba(20, 184, 166, 0.13)'
  ctx.beginPath()
  ctx.roundRect(tileX, tileY, tileW, tileH, 5)
  ctx.stroke()

  if ((r + c) % 2 === 0 || c % 3 === 1) {
    const grateW = Math.min(26, tileW * 0.28)
    const gx = tileX + tileW - grateW - 7
    const gy = tileY + tileH - 6.5
    ctx.fillStyle = isLight ? 'rgba(13, 148, 136, 0.22)' : 'rgba(6, 42, 48, 0.68)'
    ctx.fillRect(gx, gy, grateW, 3.5)
    ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.34)' : 'rgba(217, 119, 6, 0.28)'
    ctx.lineWidth = 0.8
    ctx.strokeRect(gx, gy, grateW, 3.5)
    const slotStep = grateW / 4
    ctx.fillStyle = isLight ? 'rgba(20, 184, 166, 0.42)' : 'rgba(45, 212, 191, 0.36)'
    for (let si = 1; si <= 3; si++) {
      ctx.fillRect(gx + si * slotStep - 1, gy + 0.7, 2, 2.1)
    }
  }

  if (isAlt) {
    ctx.fillStyle = isLight ? 'rgba(180, 83, 9, 0.38)' : 'rgba(245, 158, 11, 0.26)'
    ctx.beginPath()
    ctx.arc(tileX + tileW - 6, tileY + 6, 1.3, 0, Math.PI * 2)
    ctx.arc(tileX + 6, tileY + tileH - 6, 1.3, 0, Math.PI * 2)
    ctx.fill()
  }

  const millRunes = ['ᚨ', 'ᛚ', 'ᛏ', 'ᚺ', 'ᛃ', 'ᛟ', 'ᚠ', 'ᚲ', 'ᚹ']
  ctx.fillStyle = isLight
    ? isAlt
      ? 'rgba(15, 118, 110, 0.44)'
      : 'rgba(13, 148, 136, 0.30)'
    : isAlt
      ? 'rgba(94, 234, 212, 0.20)'
      : 'rgba(45, 212, 191, 0.12)'
  ctx.font = '9px serif'
  ctx.fillText(millRunes[(r * grid.cols + c) % millRunes.length], tileX + 6, tileY + 12)
}

export function drawWaterwayCell(
  ctx: CanvasRenderingContext2D,
  grid: GridRenderMetrics,
  r: number,
  c: number,
  isLight: boolean,
): void {
  const x = grid.startX + c * grid.cellWidth
  const y = r * grid.cellHeight
  const isAlt = (r + c) % 2 === 0
  const isAndvariFalls = grid.city === 'andvaris-falls'
  const tileGrad = ctx.createLinearGradient(x, y, x + grid.cellWidth, y + grid.cellHeight)

  if (isLight) {
    tileGrad.addColorStop(
      0,
      isAndvariFalls
        ? isAlt
          ? 'rgba(224, 242, 254, 0.78)'
          : 'rgba(240, 249, 255, 0.90)'
        : isAlt
          ? 'rgba(204, 251, 241, 0.75)'
          : 'rgba(240, 253, 250, 0.88)',
    )
    tileGrad.addColorStop(
      1,
      isAndvariFalls
        ? isAlt
          ? 'rgba(186, 230, 253, 0.58)'
          : 'rgba(224, 242, 254, 0.68)'
        : isAlt
          ? 'rgba(153, 246, 228, 0.55)'
          : 'rgba(204, 251, 241, 0.65)',
    )
  } else {
    tileGrad.addColorStop(
      0,
      isAndvariFalls
        ? isAlt
          ? 'rgba(14, 30, 44, 0.48)'
          : 'rgba(10, 22, 34, 0.38)'
        : isAlt
          ? 'rgba(18, 28, 35, 0.45)'
          : 'rgba(14, 22, 29, 0.35)',
    )
    tileGrad.addColorStop(
      1,
      isAndvariFalls
        ? isAlt
          ? 'rgba(8, 18, 28, 0.58)'
          : 'rgba(6, 14, 22, 0.48)'
        : isAlt
          ? 'rgba(10, 18, 24, 0.55)'
          : 'rgba(8, 14, 20, 0.45)',
    )
  }
  ctx.fillStyle = tileGrad
  ctx.beginPath()
  ctx.roundRect(x + 2, y + 2, grid.cellWidth - 4, grid.cellHeight - 4, 6)
  ctx.fill()

  ctx.strokeStyle = isLight
    ? isAndvariFalls
      ? isAlt
        ? 'rgba(2, 132, 199, 0.36)'
        : 'rgba(14, 165, 233, 0.22)'
      : isAlt
        ? 'rgba(13, 148, 136, 0.35)'
        : 'rgba(20, 184, 166, 0.22)'
    : isAndvariFalls
      ? isAlt
        ? 'rgba(56, 189, 248, 0.24)'
        : 'rgba(14, 165, 233, 0.13)'
      : isAlt
        ? 'rgba(45, 212, 191, 0.22)'
        : 'rgba(20, 184, 166, 0.12)'
  ctx.lineWidth = 1
  ctx.stroke()

  const canalRunes = isAndvariFalls
    ? ['ᚨ', 'ᚾ', 'ᛞ', 'ᚹ', 'ᚨ', 'ᚱ', 'ᛁ', 'ᛚ', 'ᛟ']
    : ['ᚨ', 'ᛚ', 'ᛏ', 'ᛗ', 'ᚲ', 'ᚱ', 'ᚦ', 'ᛟ', 'ᚹ']
  ctx.fillStyle = isLight
    ? isAndvariFalls
      ? isAlt
        ? 'rgba(2, 132, 199, 0.45)'
        : 'rgba(14, 165, 233, 0.30)'
      : isAlt
        ? 'rgba(13, 148, 136, 0.45)'
        : 'rgba(20, 184, 166, 0.30)'
    : isAndvariFalls
      ? isAlt
        ? 'rgba(56, 189, 248, 0.20)'
        : 'rgba(14, 165, 233, 0.11)'
      : isAlt
        ? 'rgba(45, 212, 191, 0.18)'
        : 'rgba(20, 184, 166, 0.10)'
  ctx.font = '9px serif'
  ctx.fillText(canalRunes[(r * grid.cols + c) % canalRunes.length], x + 8, y + 14)
}

export function drawRealmCell(
  ctx: CanvasRenderingContext2D,
  grid: GridRenderMetrics,
  r: number,
  c: number,
  isLight: boolean,
): void {
  const x = grid.startX + c * grid.cellWidth
  const y = r * grid.cellHeight
  const isAlt = (r + c) % 2 === 0

  if (grid.realm === 'svartalfheim') {
    const grad = ctx.createLinearGradient(x, y, x + grid.cellWidth, y + grid.cellHeight)
    grad.addColorStop(
      0,
      isLight
        ? isAlt
          ? 'rgba(254, 243, 199, 0.80)'
          : 'rgba(255, 251, 235, 0.90)'
        : isAlt
          ? 'rgba(32, 22, 16, 0.50)'
          : 'rgba(22, 14, 10, 0.40)',
    )
    grad.addColorStop(
      1,
      isLight
        ? isAlt
          ? 'rgba(253, 230, 138, 0.58)'
          : 'rgba(254, 243, 199, 0.68)'
        : isAlt
          ? 'rgba(18, 12, 8, 0.60)'
          : 'rgba(14, 8, 6, 0.50)',
    )
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(x + 2, y + 2, grid.cellWidth - 4, grid.cellHeight - 4, 6)
    ctx.fill()
    ctx.strokeStyle = isLight
      ? isAlt
        ? 'rgba(217, 119, 6, 0.35)'
        : 'rgba(245, 158, 11, 0.22)'
      : isAlt
        ? 'rgba(245, 158, 11, 0.22)'
        : 'rgba(217, 119, 6, 0.12)'
    ctx.lineWidth = 1
    ctx.stroke()
    const forgeRunes = ['ᚲ', 'ᛞ', 'ᛊ', 'ᚾ', 'ᛁ', 'ᛟ', 'ᛏ', 'ᛗ', 'ᚱ']
    ctx.fillStyle = isLight
      ? isAlt
        ? 'rgba(180, 83, 9, 0.40)'
        : 'rgba(217, 119, 6, 0.26)'
      : isAlt
        ? 'rgba(245, 158, 11, 0.18)'
        : 'rgba(217, 119, 6, 0.10)'
    ctx.font = '9px serif'
    ctx.fillText(forgeRunes[(r * grid.cols + c) % forgeRunes.length], x + 8, y + 14)
    return
  }

  if (grid.realm === 'jotunheim' || grid.realm === 'niflheim') {
    const grad = ctx.createLinearGradient(x, y, x, y + grid.cellHeight)
    grad.addColorStop(
      0,
      isLight
        ? isAlt
          ? 'rgba(224, 242, 254, 0.82)'
          : 'rgba(240, 249, 255, 0.92)'
        : isAlt
          ? 'rgba(12, 34, 52, 0.40)'
          : 'rgba(8, 24, 38, 0.30)',
    )
    grad.addColorStop(
      1,
      isLight
        ? isAlt
          ? 'rgba(186, 230, 253, 0.62)'
          : 'rgba(224, 242, 254, 0.72)'
        : isAlt
          ? 'rgba(6, 20, 32, 0.55)'
          : 'rgba(4, 14, 22, 0.45)',
    )
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(x + 2, y + 2, grid.cellWidth - 4, grid.cellHeight - 4, 6)
    ctx.fill()
    ctx.strokeStyle = isLight
      ? isAlt
        ? 'rgba(2, 132, 199, 0.35)'
        : 'rgba(56, 189, 248, 0.22)'
      : isAlt
        ? 'rgba(56, 189, 248, 0.22)'
        : 'rgba(14, 165, 233, 0.12)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = isLight ? 'rgba(2, 132, 199, 0.35)' : 'rgba(186, 230, 253, 0.16)'
    ctx.font = '8px serif'
    ctx.fillText('❄', x + grid.cellWidth - 14, y + 14)
    return
  }

  if (grid.realm === 'asgard' || grid.realm === 'alfheim') {
    const grad = ctx.createLinearGradient(x, y, x + grid.cellWidth, y + grid.cellHeight)
    grad.addColorStop(
      0,
      isLight
        ? isAlt
          ? 'rgba(254, 249, 195, 0.85)'
          : 'rgba(255, 253, 235, 0.94)'
        : isAlt
          ? 'rgba(45, 36, 18, 0.42)'
          : 'rgba(32, 24, 12, 0.32)',
    )
    grad.addColorStop(
      1,
      isLight
        ? isAlt
          ? 'rgba(254, 240, 138, 0.65)'
          : 'rgba(254, 249, 195, 0.75)'
        : isAlt
          ? 'rgba(28, 20, 10, 0.55)'
          : 'rgba(20, 14, 8, 0.45)',
    )
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(x + 2, y + 2, grid.cellWidth - 4, grid.cellHeight - 4, 6)
    ctx.fill()
    ctx.strokeStyle = isLight
      ? isAlt
        ? 'rgba(202, 138, 4, 0.38)'
        : 'rgba(234, 179, 8, 0.22)'
      : isAlt
        ? 'rgba(251, 191, 36, 0.25)'
        : 'rgba(245, 158, 11, 0.12)'
    ctx.lineWidth = 1
    ctx.stroke()
    return
  }

  if (grid.realm === 'helheim' || grid.realm === 'muspelheim') {
    if (isLight) {
      const grad = ctx.createLinearGradient(x, y, x + grid.cellWidth, y + grid.cellHeight)
      grad.addColorStop(0, isAlt ? 'rgba(254, 226, 226, 0.78)' : 'rgba(255, 241, 242, 0.90)')
      grad.addColorStop(1, isAlt ? 'rgba(254, 202, 202, 0.58)' : 'rgba(254, 226, 226, 0.68)')
      ctx.fillStyle = grad
    } else {
      ctx.fillStyle = isAlt ? 'rgba(38, 16, 12, 0.48)' : 'rgba(24, 10, 8, 0.38)'
    }
    ctx.beginPath()
    ctx.roundRect(x + 2, y + 2, grid.cellWidth - 4, grid.cellHeight - 4, 6)
    ctx.fill()
    ctx.strokeStyle = isLight
      ? isAlt
        ? 'rgba(220, 38, 38, 0.35)'
        : 'rgba(239, 68, 68, 0.20)'
      : isAlt
        ? 'rgba(239, 68, 68, 0.25)'
        : 'rgba(185, 28, 28, 0.14)'
    ctx.lineWidth = 1
    ctx.stroke()
    return
  }

  const grad = ctx.createLinearGradient(x, y, x + grid.cellWidth, y + grid.cellHeight)
  grad.addColorStop(
    0,
    isLight
      ? isAlt
        ? 'rgba(236, 253, 245, 0.82)'
        : 'rgba(240, 253, 244, 0.92)'
      : isAlt
        ? 'rgba(20, 36, 24, 0.42)'
        : 'rgba(14, 26, 18, 0.32)',
  )
  grad.addColorStop(
    1,
    isLight
      ? isAlt
        ? 'rgba(209, 250, 229, 0.62)'
        : 'rgba(236, 253, 245, 0.72)'
      : isAlt
        ? 'rgba(12, 22, 14, 0.55)'
        : 'rgba(8, 16, 10, 0.45)',
  )
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.roundRect(x + 2, y + 2, grid.cellWidth - 4, grid.cellHeight - 4, 6)
  ctx.fill()
  ctx.strokeStyle = isLight
    ? isAlt
      ? 'rgba(5, 150, 105, 0.35)'
      : 'rgba(16, 185, 129, 0.20)'
    : isAlt
      ? 'rgba(74, 222, 128, 0.22)'
      : 'rgba(34, 197, 94, 0.12)'
  ctx.lineWidth = 1
  ctx.stroke()
}

export function getGridLaneGlowColor(
  grid: GridRenderMetrics,
  isLight: boolean,
  isDwarvenWaterway: boolean,
): string {
  const isAndvariFalls = grid.city === 'andvaris-falls'
  if (isLight) {
    if (isAndvariFalls || grid.realm === 'jotunheim' || grid.realm === 'niflheim') {
      return 'rgba(2, 132, 199, 0.45)'
    }
    if (isDwarvenWaterway) {
      return 'rgba(13, 148, 136, 0.45)'
    }
    if (grid.realm === 'svartalfheim') {
      return 'rgba(217, 119, 6, 0.42)'
    }
    if (grid.realm === 'asgard') {
      return 'rgba(202, 138, 4, 0.45)'
    }
    if (grid.realm === 'helheim' || grid.realm === 'muspelheim') {
      return 'rgba(220, 38, 38, 0.42)'
    }
    return 'rgba(5, 150, 105, 0.42)'
  }
  if (isAndvariFalls || grid.realm === 'jotunheim' || grid.realm === 'niflheim') {
    return 'rgba(56, 189, 248, 0.28)'
  }
  if (isDwarvenWaterway) {
    return 'rgba(45, 212, 191, 0.28)'
  }
  if (grid.realm === 'svartalfheim') {
    return 'rgba(245, 158, 11, 0.25)'
  }
  if (grid.realm === 'asgard') {
    return 'rgba(251, 191, 36, 0.30)'
  }
  if (grid.realm === 'helheim' || grid.realm === 'muspelheim') {
    return 'rgba(239, 68, 68, 0.25)'
  }
  return 'rgba(74, 222, 128, 0.24)'
}
