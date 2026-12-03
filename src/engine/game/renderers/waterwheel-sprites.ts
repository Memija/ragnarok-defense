export interface WheelSpriteResult {
  canvas: HTMLCanvasElement
  radius: number
}

export function buildAlthjofWheelSprite(
  dpr: number,
  wheelR: number,
  isLight: boolean,
): WheelSpriteResult {
  const half = Math.ceil(wheelR + 28)
  const size = half * 2
  const c = document.createElement('canvas')
  c.width = Math.ceil(size * dpr)
  c.height = Math.ceil(size * dpr)
  const ctx = c.getContext('2d')!
  ctx.scale(dpr, dpr)
  ctx.translate(half, half)

  const numBuckets = 16
  for (let bIdx = 0; bIdx < numBuckets; bIdx++) {
    const bAng = (bIdx * Math.PI * 2) / numBuckets
    ctx.save()
    ctx.rotate(bAng)

    ctx.fillStyle = isLight ? '#78350f' : '#451a03'
    ctx.beginPath()
    ctx.moveTo(wheelR - 14, -4)
    ctx.lineTo(wheelR + 13, -7)
    ctx.quadraticCurveTo(wheelR + 17, 2, wheelR + 9, 9)
    ctx.lineTo(wheelR - 14, 5)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(wheelR - 10, -5)
    ctx.lineTo(wheelR + 13, -7)
    ctx.quadraticCurveTo(wheelR + 16, 1, wheelR + 9, 8.5)
    ctx.stroke()

    ctx.fillStyle = 'rgba(45, 212, 191, 0.55)'
    ctx.beginPath()
    ctx.arc(wheelR + 4, 1.5, 4.2, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  for (let sIdx = 0; sIdx < numBuckets; sIdx++) {
    const sAng = (sIdx * Math.PI * 2) / numBuckets
    const isPrimary = sIdx % 2 === 0
    ctx.save()
    ctx.rotate(sAng)

    if (isPrimary) {
      ctx.strokeStyle = isLight ? '#475569' : '#1e293b'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(wheelR * 0.28, 0)
      ctx.lineTo(Math.cos(Math.PI / 8) * (wheelR - 14), Math.sin(Math.PI / 8) * (wheelR - 14))
      ctx.moveTo(wheelR * 0.28, 0)
      ctx.lineTo(Math.cos(-Math.PI / 8) * (wheelR - 14), Math.sin(-Math.PI / 8) * (wheelR - 14))
      ctx.stroke()

      const spokeGrad = ctx.createLinearGradient(0, -5, 0, 5)
      spokeGrad.addColorStop(0, '#92400e')
      spokeGrad.addColorStop(0.5, '#b45309')
      spokeGrad.addColorStop(1, '#451a03')
      ctx.fillStyle = spokeGrad
      ctx.fillRect(0, -5, wheelR - 10, 10)

      ctx.fillStyle = '#fbbf24'
      ctx.fillRect(wheelR * 0.36, -6, 4, 12)
      ctx.fillRect(wheelR * 0.72, -6, 4, 12)
    } else {
      ctx.fillStyle = isLight ? '#64748b' : '#16262e'
      ctx.fillRect(wheelR * 0.24, -2.5, wheelR - wheelR * 0.24 - 10, 5)
    }
    ctx.restore()
  }

  const gearRingR = wheelR * 0.56
  const ringTeeth = 24
  ctx.fillStyle = '#d97706'
  for (let gt = 0; gt < ringTeeth; gt++) {
    const ga = (gt * Math.PI * 2) / ringTeeth
    ctx.save()
    ctx.rotate(ga)
    ctx.fillRect(gearRingR - 2, -2.5, 6.5, 5)
    ctx.restore()
  }
  ctx.strokeStyle = '#b45309'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.arc(0, 0, gearRingR - 3, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#fde68a'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(0, 0, gearRingR - 3, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = isLight ? '#334155' : '#09151b'
  ctx.lineWidth = 16
  ctx.beginPath()
  ctx.arc(0, 0, wheelR - 6, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#b45309'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 0, wheelR + 1, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, wheelR + 2, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 2.6
  ctx.shadowColor = '#2dd4bf'
  ctx.shadowBlur = 7
  ctx.beginPath()
  ctx.arc(0, 0, wheelR - 14, 0, Math.PI * 2)
  ctx.stroke()
  ctx.shadowBlur = 0

  const wheelRunes = [
    'ᚨ',
    'ᛚ',
    'ᛏ',
    'ᚺ',
    'ᛃ',
    'ᛟ',
    'ᚠ',
    'ᛊ',
    '·',
    'ᚹ',
    'ᚺ',
    'ᛖ',
    'ᛖ',
    'ᛚ',
    'ᚲ',
    'ᚱ',
  ]
  ctx.font = `bold ${Math.max(8, Math.round(wheelR * 0.085))}px serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#99f6e4'
  ctx.shadowColor = '#14b8a6'
  ctx.shadowBlur = 5
  for (let ri = 0; ri < 16; ri++) {
    const rAng = (ri * Math.PI * 2) / 16 + Math.PI / 16
    ctx.save()
    ctx.rotate(rAng)
    ctx.translate(wheelR - 6, 0)
    ctx.rotate(Math.PI / 2)
    ctx.fillText(wheelRunes[ri], 0, 0)
    ctx.restore()
  }
  ctx.shadowBlur = 0

  ctx.fillStyle = '#fde047'
  for (let rv = 0; rv < 16; rv++) {
    const ra = (rv * Math.PI * 2) / 16
    ctx.beginPath()
    ctx.arc(Math.cos(ra) * (wheelR - 6), Math.sin(ra) * (wheelR - 6), 2.1, 0, Math.PI * 2)
    ctx.fill()
  }

  const hubR = Math.max(24, wheelR * 0.24)
  const hubGrad = ctx.createRadialGradient(-4, -4, 3, 0, 0, hubR)
  hubGrad.addColorStop(0, '#fbbf24')
  hubGrad.addColorStop(0.55, '#b45309')
  hubGrad.addColorStop(1, '#451a03')
  ctx.fillStyle = hubGrad
  ctx.beginPath()
  ctx.arc(0, 0, hubR, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#fde68a'
  ctx.lineWidth = 2.2
  ctx.stroke()

  ctx.fillStyle = '#042f2e'
  ctx.beginPath()
  ctx.arc(0, 0, hubR * 0.56, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#2dd4bf'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#99f6e4'
  ctx.shadowColor = '#14b8a6'
  ctx.shadowBlur = 8
  ctx.font = `bold ${Math.max(12, Math.round(hubR * 0.55))}px serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ᛟ', 0, 1)
  ctx.shadowBlur = 0

  return { canvas: c, radius: half }
}

export function buildMillPinionSprite(
  dpr: number,
  pinionR: number,
  isLight: boolean,
): WheelSpriteResult {
  const half = Math.ceil(pinionR + 14)
  const size = half * 2
  const c = document.createElement('canvas')
  c.width = Math.ceil(size * dpr)
  c.height = Math.ceil(size * dpr)
  const ctx = c.getContext('2d')!
  ctx.scale(dpr, dpr)
  ctx.translate(half, half)

  const numTeeth = 14
  ctx.fillStyle = '#d97706'
  for (let tIdx = 0; tIdx < numTeeth; tIdx++) {
    const ta = (tIdx * Math.PI * 2) / numTeeth
    ctx.save()
    ctx.rotate(ta)
    ctx.beginPath()
    ctx.moveTo(pinionR - 3, -4.2)
    ctx.lineTo(pinionR + 7, -2.6)
    ctx.lineTo(pinionR + 7, 2.6)
    ctx.lineTo(pinionR - 3, 4.2)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#fef08a'
    ctx.lineWidth = 0.9
    ctx.stroke()
    ctx.restore()
  }

  for (let sp = 0; sp < 6; sp++) {
    ctx.save()
    ctx.rotate((sp * Math.PI) / 3)
    ctx.fillStyle = '#92400e'
    ctx.fillRect(0, -3.5, pinionR - 4, 7)
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(4, -1.2, pinionR - 10, 2.4)
    ctx.restore()
  }

  ctx.strokeStyle = isLight ? '#92400e' : '#78350f'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.arc(0, 0, pinionR - 4, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(0, 0, pinionR - 2, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#0f2930'
  ctx.beginPath()
  ctx.arc(0, 0, Math.max(9, pinionR * 0.3), 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#2dd4bf'
  ctx.lineWidth = 1.8
  ctx.stroke()

  ctx.fillStyle = '#5eead4'
  ctx.beginPath()
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2)
  ctx.fill()

  return { canvas: c, radius: half }
}

export function buildWaterwheelSprite(
  dpr: number,
  wheelR: number,
  isLight: boolean,
): WheelSpriteResult {
  const half = Math.ceil(wheelR + 24)
  const size = half * 2
  const c = document.createElement('canvas')
  c.width = Math.ceil(size * dpr)
  c.height = Math.ceil(size * dpr)
  const ctx = c.getContext('2d')!
  ctx.scale(dpr, dpr)
  ctx.translate(half, half)

  ctx.strokeStyle = isLight ? '#475569' : '#0a1a20'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 3.5
  ctx.shadowColor = '#2dd4bf'
  ctx.shadowBlur = 8
  ctx.stroke()
  ctx.shadowBlur = 0

  ctx.strokeStyle = isLight ? '#0f766e' : '#042f2e'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.arc(0, 0, wheelR - 12, 0, Math.PI * 2)
  ctx.stroke()

  const rimRunes = ['ᚨ', 'ᛚ', 'ᛏ', 'ᛗ', 'ᚲ', 'ᚱ', 'ᚦ', 'ᛟ']
  ctx.font = 'bold 9.5px serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#5eead4'
  ctx.shadowColor = '#14b8a6'
  ctx.shadowBlur = 6
  for (let ri = 0; ri < 8; ri++) {
    const rAng = (ri * Math.PI * 2) / 8
    ctx.fillText(rimRunes[ri], Math.cos(rAng) * (wheelR - 6), Math.sin(rAng) * (wheelR - 6))
  }
  ctx.shadowBlur = 0

  const numPaddles = 16
  for (let pIdx = 0; pIdx < numPaddles; pIdx++) {
    const pAng = (pIdx * Math.PI * 2) / numPaddles
    ctx.save()
    ctx.rotate(pAng)

    ctx.fillStyle = isLight
      ? pIdx % 2 === 0
        ? '#64748b'
        : '#475569'
      : pIdx % 2 === 0
        ? '#111c22'
        : '#0b1317'
    ctx.fillRect(-4, 0, 8, wheelR - 10)

    ctx.fillStyle = '#0d9488'
    ctx.fillRect(-6, wheelR * 0.55 - 3, 12, 6)

    ctx.fillStyle = '#0f766e'
    ctx.beginPath()
    ctx.roundRect(wheelR - 14, -6, 26, 12, 3)
    ctx.fill()
    ctx.strokeStyle = '#5eead4'
    ctx.lineWidth = 1.4
    ctx.stroke()

    ctx.restore()
  }

  ctx.fillStyle = isLight ? '#475569' : '#081014'
  ctx.beginPath()
  ctx.arc(0, 0, 32, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 3.5
  ctx.stroke()

  ctx.fillStyle = '#0d9488'
  for (let g = 0; g < 10; g++) {
    const ga = (g * Math.PI * 2) / 10
    ctx.fillRect(Math.cos(ga) * 28 - 4, Math.sin(ga) * 28 - 4, 8, 8)
  }

  ctx.fillStyle = isLight ? '#0f766e' : '#042f2e'
  ctx.beginPath()
  ctx.arc(0, 0, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#5eead4'
  ctx.shadowColor = '#14b8a6'
  ctx.shadowBlur = 8
  ctx.font = 'bold 12px serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ᛱ', 0, 1)
  ctx.shadowBlur = 0

  return { canvas: c, radius: half }
}
