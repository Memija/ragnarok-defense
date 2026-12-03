import type { WeatherParticle } from '../types'
import type { GameSpriteCacheStore } from './sprite-caches'
import { MOTE_SPRITE_LOGICAL } from './sprite-caches'

export interface ForgeAtmosOpts {
  width: number
  height: number
  gridX: number
  time: number
  isLight: boolean
  weatherParticles: readonly WeatherParticle[]
  sprites: GameSpriteCacheStore
}

export function drawForgeAtmosphere(ctx: CanvasRenderingContext2D, opts: ForgeAtmosOpts): void {
  const { width: w, height: h, gridX, time, isLight, weatherParticles, sprites } = opts
  ctx.save()

  const skyGrad = ctx.createLinearGradient(gridX, 0, w, h * 0.55)
  if (isLight) {
    skyGrad.addColorStop(0, '#fef9c3')
    skyGrad.addColorStop(0.4, '#fef3c7')
    skyGrad.addColorStop(1, '#fde68a')
  } else {
    skyGrad.addColorStop(0, '#202e20')
    skyGrad.addColorStop(0.4, '#131c13')
    skyGrad.addColorStop(1, '#080c08')
  }
  ctx.fillStyle = skyGrad
  ctx.fillRect(gridX, 0, w - gridX, h)

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let ri = 0; ri < 2; ri++) {
    const rayPulse = 0.018 + Math.sin(time * 0.35 + ri * 2.0) * 0.008
    const rayGrad = ctx.createLinearGradient(gridX, 0, w, h)
    rayGrad.addColorStop(0, `rgba(230,210,150,${rayPulse})`)
    rayGrad.addColorStop(0.6, `rgba(180,160,100,${rayPulse * 0.3})`)
    rayGrad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = rayGrad
    const rx0 = gridX + 30 + ri * 220
    const rw2 = 55 + ri * 30
    ctx.beginPath()
    ctx.moveTo(rx0 - rw2, 0)
    ctx.lineTo(rx0 + rw2, 0)
    ctx.lineTo(rx0 + rw2 * 1.8 + w * 0.3, h)
    ctx.lineTo(rx0 - rw2 * 0.5 + w * 0.3, h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.restore()

  const falls = [
    { x: w * 0.415, topY: 0, botY: h * 0.96, width: 22 },
    { x: w * 0.635, topY: 0, botY: h * 0.96, width: 18 },
    { x: w * 0.855, topY: 0, botY: h * 0.96, width: 14 },
  ]
  for (let fi = 0; fi < falls.length; fi++) {
    const fl = falls[fi]
    const fallH = fl.botY - fl.topY
    const wobble = Math.sin(time * 1.2 + fi) * 4
    const wfGrad = ctx.createLinearGradient(fl.x, fl.topY, fl.x, fl.botY)
    wfGrad.addColorStop(0, 'rgba(220,240,255,0.90)')
    wfGrad.addColorStop(0.3, 'rgba(190,220,248,0.80)')
    wfGrad.addColorStop(0.7, 'rgba(160,200,235,0.65)')
    wfGrad.addColorStop(1, 'rgba(140,185,220,0.30)')
    ctx.fillStyle = wfGrad
    ctx.beginPath()
    ctx.moveTo(fl.x - fl.width * 0.5 + wobble, fl.topY)
    ctx.quadraticCurveTo(
      fl.x - fl.width * 0.3,
      fl.topY + fallH * 0.5,
      fl.x - fl.width * 0.5 - wobble,
      fl.botY,
    )
    ctx.lineTo(fl.x + fl.width * 0.5 - wobble, fl.botY)
    ctx.quadraticCurveTo(
      fl.x + fl.width * 0.3,
      fl.topY + fallH * 0.5,
      fl.x + fl.width * 0.5 + wobble,
      fl.topY,
    )
    ctx.closePath()
    ctx.fill()

    const streakAlpha = 0.7 + Math.sin(time * 2.2 + fi) * 0.15
    const streakGrad = ctx.createLinearGradient(fl.x, fl.topY, fl.x, fl.botY * 0.85)
    streakGrad.addColorStop(0, `rgba(255,255,255,${streakAlpha})`)
    streakGrad.addColorStop(0.5, `rgba(230,245,255,${streakAlpha * 0.6})`)
    streakGrad.addColorStop(1, 'rgba(210,235,255,0)')
    ctx.fillStyle = streakGrad
    ctx.fillRect(fl.x - 3, fl.topY, 6, fallH * 0.85)

    const mistPulse = 0.35 + Math.sin(time * 0.9 + fi * 1.5) * 0.08
    const mistGrad = ctx.createRadialGradient(fl.x, fl.botY, 0, fl.x, fl.botY, fl.width * 5.5)
    mistGrad.addColorStop(0, `rgba(210,228,245,${mistPulse})`)
    mistGrad.addColorStop(0.5, `rgba(180,205,230,${mistPulse * 0.5})`)
    mistGrad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = mistGrad
    ctx.beginPath()
    ctx.ellipse(fl.x, fl.botY, fl.width * 5.5, fl.width * 2.2, 0, 0, Math.PI * 2)
    ctx.fill()

    for (let mv = 0; mv < 5; mv++) {
      const mt = (time * 0.25 + fi * 0.3 + mv * 0.22) % 1
      const mx2 = fl.x + Math.sin(mt * 4 + mv) * fl.width * 2
      const my2 = fl.botY - mt * 75
      ctx.beginPath()
      ctx.arc(mx2, my2, 8 + mt * 22, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(190,215,235,${(1 - mt) * 0.28})`
      ctx.fill()
    }
  }

  ctx.fillStyle = isLight ? '#cbd5e1' : '#1a2218'
  ctx.beginPath()
  ctx.moveTo(gridX, h)
  ctx.lineTo(gridX, h * 0.55)
  ctx.quadraticCurveTo(w * 0.42, h * 0.38, w * 0.55, h * 0.48)
  ctx.quadraticCurveTo(w * 0.65, h * 0.34, w * 0.75, h * 0.42)
  ctx.quadraticCurveTo(w * 0.85, h * 0.28, w, h * 0.36)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = isLight ? '#94a3b8' : '#121810'
  ctx.beginPath()
  ctx.moveTo(gridX, h)
  ctx.lineTo(gridX, h * 0.62)
  ctx.quadraticCurveTo(w * 0.38, h * 0.44, w * 0.48, h * 0.54)
  ctx.quadraticCurveTo(w * 0.58, h * 0.38, w * 0.68, h * 0.5)
  ctx.quadraticCurveTo(w * 0.8, h * 0.3, w * 0.9, h * 0.44)
  ctx.lineTo(w, h * 0.42)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = isLight ? '#64748b' : '#0b100a'
  ctx.beginPath()
  ctx.moveTo(gridX, h)
  ctx.lineTo(gridX, h * 0.72)
  ctx.quadraticCurveTo(w * 0.36, h * 0.58, w * 0.44, h * 0.66)
  ctx.quadraticCurveTo(w * 0.53, h * 0.5, w * 0.62, h * 0.62)
  ctx.quadraticCurveTo(w * 0.74, h * 0.44, w * 0.84, h * 0.58)
  ctx.quadraticCurveTo(w * 0.93, h * 0.38, w, h * 0.52)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  const mossPositions = [w * 0.39, w * 0.51, w * 0.63, w * 0.76, w * 0.88]
  for (let mi = 0; mi < mossPositions.length; mi++) {
    const mx = mossPositions[mi]
    const mossGrad = ctx.createLinearGradient(mx, h * 0.4, mx, h * 0.82)
    mossGrad.addColorStop(0, 'rgba(28,45,12,0)')
    mossGrad.addColorStop(0.3, `rgba(22,38,8,${0.45 + (mi % 3) * 0.1})`)
    mossGrad.addColorStop(1, 'rgba(12,20,4,0)')
    ctx.fillStyle = mossGrad
    ctx.beginPath()
    ctx.ellipse(mx, h * 0.62, 8 + (mi % 3) * 4, h * 0.2, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = isLight ? '#14532d' : '#0c0e06'
  const treeBases = [
    { x: w * 0.38, y: h * 0.44, s: 1.0 },
    { x: w * 0.41, y: h * 0.42, s: 1.3 },
    { x: w * 0.44, y: h * 0.4, s: 0.9 },
    { x: w * 0.56, y: h * 0.3, s: 1.1 },
    { x: w * 0.6, y: h * 0.28, s: 1.4 },
    { x: w * 0.64, y: h * 0.31, s: 0.8 },
    { x: w * 0.75, y: h * 0.25, s: 1.2 },
    { x: w * 0.79, y: h * 0.23, s: 1.0 },
    { x: w * 0.83, y: h * 0.25, s: 0.9 },
    { x: w * 0.9, y: h * 0.32, s: 1.1 },
    { x: w * 0.94, y: h * 0.3, s: 0.8 },
  ]
  for (const tr of treeBases) {
    const th2 = 26 * tr.s
    const tw2 = 9 * tr.s
    ctx.beginPath()
    ctx.moveTo(tr.x, tr.y - th2)
    ctx.lineTo(tr.x - tw2, tr.y)
    ctx.lineTo(tr.x + tw2, tr.y)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(tr.x, tr.y - th2 * 0.6)
    ctx.lineTo(tr.x - tw2 * 1.3, tr.y + th2 * 0.15)
    ctx.lineTo(tr.x + tw2 * 1.3, tr.y + th2 * 0.15)
    ctx.closePath()
    ctx.fill()
  }

  ctx.fillStyle = isLight ? '#92400e' : '#2a1e0c'
  ctx.beginPath()
  ctx.moveTo(w * 0.48, h * 0.5)
  ctx.lineTo(w * 0.48, h * 0.52)
  ctx.lineTo(w * 0.74, h * 0.47)
  ctx.lineTo(w * 0.74, h * 0.45)
  ctx.closePath()
  ctx.fill()
  for (let ai = 0; ai < 3; ai++) {
    const ax = w * (0.51 + ai * 0.075)
    const ay = h * (0.5 - ai * 0.005)
    ctx.fillStyle = isLight ? '#b45309' : '#1c1408'
    ctx.beginPath()
    ctx.arc(ax, ay, 12, Math.PI, 0)
    ctx.rect(ax - 12, ay, 24, 18)
    ctx.fill()
  }
  ctx.strokeStyle = `rgba(160,100,20,${0.6 + Math.sin(time * 0.5) * 0.1})`
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(w * 0.48, h * 0.5)
  ctx.lineTo(w * 0.74, h * 0.45)
  ctx.stroke()
  ctx.fillStyle = isLight ? '#92400e' : '#1a1208'
  ctx.fillRect(w * 0.548 - 5, h * 0.5, 10, h * 0.18)
  ctx.fillRect(w * 0.623 - 5, h * 0.47, 10, h * 0.2)

  const caves = [
    { x: w * 0.46, y: h * 0.58, r: 22 },
    { x: w * 0.7, y: h * 0.5, r: 18 },
    { x: w * 0.88, y: h * 0.45, r: 14 },
  ]
  for (let ci = 0; ci < caves.length; ci++) {
    const cv = caves[ci]
    const cavePulse = Math.sin(time * 1.8 + ci * 1.4) * 0.12 + 0.88
    const caveGlow = ctx.createRadialGradient(cv.x, cv.y, 0, cv.x, cv.y, cv.r * 2.8 * cavePulse)
    caveGlow.addColorStop(0, `rgba(255,200,60,${0.5 * cavePulse})`)
    caveGlow.addColorStop(0.4, `rgba(220,110,10,${0.22 * cavePulse})`)
    caveGlow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = caveGlow
    ctx.beginPath()
    ctx.arc(cv.x, cv.y, cv.r * 2.8, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = isLight ? '#451a03' : '#060402'
    ctx.beginPath()
    ctx.arc(cv.x, cv.y, cv.r * cavePulse, Math.PI, 0)
    ctx.rect(cv.x - cv.r, cv.y, cv.r * 2, cv.r * 0.8)
    ctx.fill()

    ctx.fillStyle = `rgba(255,240,120,${0.75 * cavePulse})`
    ctx.beginPath()
    ctx.ellipse(cv.x, cv.y, cv.r * 0.45, cv.r * 0.3, 0, 0, Math.PI * 2)
    ctx.fill()

    for (let ss = 0; ss < 3; ss++) {
      const st = (time * 0.18 + ci * 0.35 + ss * 0.28) % 1
      const salpha = (1 - st) * 0.18
      ctx.beginPath()
      ctx.arc(cv.x + Math.sin(st * 3.5 + ss) * 7, cv.y - st * 60 - 10, 5 + st * 14, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(50,38,18,${salpha})`
      ctx.fill()
    }
  }

  const fogGrad = ctx.createLinearGradient(gridX, h * 0.8, gridX, h)
  fogGrad.addColorStop(0, 'rgba(0,0,0,0)')
  fogGrad.addColorStop(0.4, 'rgba(100,130,120,0.10)')
  fogGrad.addColorStop(1, 'rgba(80,115,110,0.28)')
  ctx.fillStyle = fogGrad
  ctx.fillRect(gridX, h * 0.8, w - gridX, h * 0.2)

  const emberSprite = sprites.getMoteSprite(
    isLight ? '#d97706' : '#ffc850',
    isLight ? '#d97706' : '#ffaa00',
    isLight ? 4 : 5,
  )
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
  for (let i = 0; i < weatherParticles.length; i++) {
    const p = weatherParticles[i]
    const sparkAlpha = p.alpha * (0.35 + Math.sin(time * 2.5 + p.x * 0.01) * 0.2)
    ctx.globalAlpha = isLight ? Math.min(0.9, sparkAlpha * 0.9) : Math.min(1, sparkAlpha * 0.5)
    const drawSz = MOTE_SPRITE_LOGICAL * ((p.size * 0.7) / 4)
    ctx.drawImage(emberSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.restore()
}
