import type { Grid } from '@/engine/Grid'

import type { WaterwayAtmosDrawOpts } from './atmosphere-waterway'
import type { GameSpriteCacheStore } from './sprite-caches'
import { MOTE_SPRITE_LOGICAL } from './sprite-caches'

const TAU = Math.PI * 2

export function drawWaterwayRightThreshold(
  ctx: CanvasRenderingContext2D,
  params: {
    width: number
    height: number
    city?: string
    grid: Grid
    frontCanvas: HTMLCanvasElement | null
    sprites: GameSpriteCacheStore
  },
): void {
  const { width: w, height: h, city, grid, frontCanvas, sprites } = params
  const time = performance.now() / 1000

  ctx.save()
  if (city === 'althjofs-wheel') {
    if (frontCanvas) {
      ctx.drawImage(frontCanvas, w - 46, 0, 46, h)
    }

    const gateWallX = w - 22
    const rows = grid.rows
    const cellH = grid.cellHeight

    ctx.strokeStyle = 'rgba(240, 253, 250, 0.80)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let r = 0; r < rows; r++) {
      const portalBot = (r + 1) * cellH - 7
      for (let wl = 0; wl < 2; wl++) {
        const wy = portalBot - 11 + wl * 6
        const phase = -time * 5.0 + r * 1.3 + wl * 1.7
        ctx.moveTo(gateWallX - 6, wy)
        for (let wx = gateWallX - 6; wx <= w - 2; wx += 5) {
          ctx.lineTo(wx, wy + Math.sin(wx * 0.25 + phase) * 1.6)
        }
      }
    }
    ctx.stroke()

    const pierHalo = sprites.getRadialHaloSprite(
      'pier-lantern',
      'rgba(94, 234, 212, 0.42)',
      'rgba(20, 184, 166, 0.16)',
      0.55,
    )
    for (let r = 0; r <= rows; r++) {
      const ly = Math.max(7, Math.min(h - 7, r * cellH))
      const pulse = 0.78 + Math.sin(time * 3.8 + r * 1.4) * 0.22
      const hr = 16 * pulse
      ctx.globalAlpha = pulse
      ctx.drawImage(pierHalo, gateWallX + 12 - hr, ly - hr, hr * 2, hr * 2)
    }
    ctx.globalAlpha = 1
  } else {
    const rWallW = 56
    const rWallX = w - rWallW
    const rGateTop = h * 0.23
    const rGateH = h * 0.56
    const rGateW = 40
    const rGateX = rWallX + 12
    const rSpillTop = rGateTop + rGateH - 30

    if (frontCanvas) {
      ctx.drawImage(frontCanvas, w - 88, 0, 88, h)
    }

    const rGateRunes = ['ᚦ', 'ᚢ', 'ᚱ', 'ᛋ']
    const rRuneGlow = 0.5 + Math.sin(time * 2.0 + 1.1) * 0.25
    ctx.fillStyle = `rgba(45, 212, 191, ${rRuneGlow})`
    ctx.font = 'bold 10px serif'
    ctx.textAlign = 'center'
    for (let ri = 0; ri < rGateRunes.length; ri++) {
      ctx.fillText(rGateRunes[ri], rWallX + 5.5, rGateTop + 48 + ri * 38)
    }

    ctx.strokeStyle = 'rgba(240, 253, 250, 0.85)'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    for (let wLine = 0; wLine < 3; wLine++) {
      const wY = rSpillTop + 7 + wLine * 8
      const wPhase = -time * 4.5 + wLine * 1.6
      ctx.moveTo(rGateX + 3, wY)
      for (let wx = rGateX + 3; wx <= rGateX + rGateW - 3; wx += 5) {
        ctx.lineTo(wx, wY + Math.sin(wx * 0.22 + wPhase) * 2.0)
      }
    }
    ctx.stroke()

    const rLanternYs = [Math.max(44, h * 0.19), Math.min(h - 36, rGateTop + rGateH + 34)]
    const rHaloSprite = sprites.getRadialHaloSprite(
      'teal-lantern',
      'rgba(45, 212, 191, 0.42)',
      'rgba(13, 148, 136, 0.15)',
      0.5,
    )
    for (let li = 0; li < rLanternYs.length; li++) {
      const lx = rWallX + 18
      const ly = rLanternYs[li]
      const rFlicker = Math.sin(time * 6.4 + li * 2.3 + 1.0) * 0.18 + 0.82
      const hr = 30 * rFlicker
      ctx.globalAlpha = rFlicker
      ctx.drawImage(rHaloSprite, lx + 1 - hr, ly - 13 - hr, hr * 2, hr * 2)
      ctx.globalAlpha = 1

      ctx.fillStyle = `rgba(204, 251, 241, ${0.92 * rFlicker})`
      ctx.beginPath()
      ctx.arc(lx + 1, ly - 13, 4.2, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
}

export function drawAndvariLiveAtmosphere(
  ctx: CanvasRenderingContext2D,
  params: {
    opts: WaterwayAtmosDrawOpts
    time: number
    waterwheelCanvas: HTMLCanvasElement | null
    waterwheelRadius: number
  },
): void {
  const { opts, time, waterwheelCanvas, waterwheelRadius } = params
  const { width: w, height: h, isLight, grid, weatherParticles, sprites } = opts
  const gridX = grid.startX
  const riverTopY = h * 0.28
  const riverBotY = h * 0.78

  ctx.save()
  for (let wi = 0; wi < 14; wi++) {
    const streamT = (time * 0.8 + wi * 0.23) % 1
    const wy = riverTopY + 16 + ((wi * 22) % (riverBotY - riverTopY - 32))
    const wxStart = gridX + streamT * (w - gridX)
    const wLen = 70 + (wi % 5) * 35
    const wGrad = ctx.createLinearGradient(wxStart, wy, wxStart + wLen, wy)
    wGrad.addColorStop(0, 'rgba(20, 184, 166, 0)')
    wGrad.addColorStop(0.4, `rgba(45, 212, 191, ${0.35 + (wi % 3) * 0.12})`)
    wGrad.addColorStop(0.8, `rgba(56, 189, 248, ${0.45 + (wi % 3) * 0.15})`)
    wGrad.addColorStop(1, 'rgba(20, 184, 166, 0)')
    ctx.strokeStyle = wGrad
    ctx.lineWidth = 1.8 + (wi % 3) * 0.8
    ctx.beginPath()
    ctx.moveTo(wxStart, wy)
    ctx.quadraticCurveTo(wxStart + wLen * 0.5, wy + Math.sin(time * 3 + wi) * 5, wxStart + wLen, wy)
    ctx.stroke()
  }
  ctx.restore()

  const crystalStalactites = [
    { x: w * 0.38, len: 45, idx: 0 },
    { x: w * 0.44, len: 65, idx: 1 },
    { x: w * 0.61, len: 75, idx: 3 },
    { x: w * 0.8, len: 80, idx: 5 },
    { x: w * 0.89, len: 42, idx: 6 },
    { x: w * 0.96, len: 60, idx: 7 },
  ]
  for (let ci = 0; ci < crystalStalactites.length; ci++) {
    const st = crystalStalactites[ci]
    const cPulse = Math.sin(time * 2.2 + st.idx * 1.5) * 0.25 + 0.75
    ctx.fillStyle = `rgba(20, 184, 166, ${0.22 * cPulse})`
    ctx.beginPath()
    ctx.arc(st.x, st.len + 7, 10, 0, TAU)
    ctx.fill()
    ctx.fillStyle = `rgba(45, 212, 191, ${0.8 * cPulse})`
    ctx.beginPath()
    ctx.moveTo(st.x, st.len - 3)
    ctx.lineTo(st.x + 4, st.len + 10)
    ctx.lineTo(st.x, st.len + 16)
    ctx.lineTo(st.x - 4, st.len + 10)
    ctx.closePath()
    ctx.fill()
  }

  const bY = riverTopY - 14
  ctx.fillStyle = isLight ? '#94a3b8' : '#0a151b'
  ctx.fillRect(gridX, bY, w - gridX, 14)
  ctx.fillStyle = '#14b8a6'
  ctx.fillRect(gridX, bY - 2, w - gridX, 2.5)

  for (let pi = 0; pi < 3; pi++) {
    const px = w * (0.46 + pi * 0.2)
    ctx.fillStyle = isLight ? '#cbd5e1' : '#071216'
    ctx.fillRect(px - 14, bY + 14, 28, riverBotY - bY - 14)
    ctx.strokeStyle = isLight ? '#0d9488' : '#115e59'
    ctx.lineWidth = 1.5
    ctx.strokeRect(px - 14, bY + 14, 28, riverBotY - bY - 14)

    ctx.fillStyle = '#0f766e'
    ctx.fillRect(px - 16, bY + 12, 32, 5)

    ctx.fillStyle = isLight ? '#64748b' : '#03080a'
    ctx.beginPath()
    ctx.arc(px, riverBotY - 30, 10, Math.PI, 0)
    ctx.rect(px - 10, riverBotY - 30, 20, 30)
    ctx.fill()

    const pFoamGrad = ctx.createRadialGradient(px, riverBotY - 2, 2, px, riverBotY - 2, 22)
    pFoamGrad.addColorStop(0, 'rgba(224, 242, 254, 0.75)')
    pFoamGrad.addColorStop(0.5, 'rgba(45, 212, 191, 0.4)')
    pFoamGrad.addColorStop(1, 'rgba(14, 165, 233, 0)')
    ctx.fillStyle = pFoamGrad
    ctx.beginPath()
    ctx.ellipse(px, riverBotY - 2, 24, 7, 0, 0, TAU)
    ctx.fill()
  }

  const wheelX = w * 0.9
  const wheelY = riverTopY + (riverBotY - riverTopY) * 0.42
  const wheelR = Math.min(85, (riverBotY - riverTopY) * 0.5)
  const wheelRot = (time * 0.48) % TAU

  ctx.save()
  ctx.globalAlpha = 0.42

  const chuteX = wheelX - wheelR * 0.42
  const chuteY = bY + 12
  ctx.fillStyle = isLight ? '#94a3b8' : '#081419'
  ctx.fillRect(chuteX - 30, chuteY, 50, 16)
  ctx.strokeStyle = '#14b8a6'
  ctx.lineWidth = 2
  ctx.strokeRect(chuteX - 30, chuteY, 50, 16)

  const pourGrad = ctx.createLinearGradient(
    chuteX + 15,
    chuteY,
    chuteX + 26,
    wheelY - wheelR * 0.72,
  )
  pourGrad.addColorStop(0, 'rgba(240, 253, 250, 0.95)')
  pourGrad.addColorStop(0.4, 'rgba(45, 212, 191, 0.85)')
  pourGrad.addColorStop(1, 'rgba(14, 165, 233, 0.75)')
  ctx.fillStyle = pourGrad
  ctx.beginPath()
  ctx.moveTo(chuteX + 18, chuteY + 12)
  ctx.quadraticCurveTo(chuteX + 28, chuteY + 28, chuteX + 32, wheelY - wheelR * 0.7)
  ctx.lineTo(chuteX + 18, wheelY - wheelR * 0.7)
  ctx.quadraticCurveTo(chuteX + 16, chuteY + 28, chuteX + 8, chuteY + 12)
  ctx.closePath()
  ctx.fill()

  for (let si = 0; si < 5; si++) {
    const sPhase = (time * 3.8 + si * 0.25) % 1
    const spX = chuteX + 25 + Math.sin(si * 2.3) * 18 * sPhase
    const spY = wheelY - wheelR * 0.7 - sPhase * 16 + sPhase * sPhase * 20
    ctx.fillStyle = `rgba(240, 253, 250, ${(1 - sPhase) * 0.9})`
    ctx.beginPath()
    ctx.arc(spX, spY, 2 + (1 - sPhase) * 2, 0, TAU)
    ctx.fill()
  }

  ctx.save()
  ctx.translate(wheelX, wheelY)
  ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.65)'
  ctx.beginPath()
  ctx.arc(6, 6, wheelR + 8, 0, TAU)
  ctx.fill()

  ctx.rotate(wheelRot)
  if (waterwheelCanvas) {
    const wr = waterwheelRadius
    ctx.drawImage(waterwheelCanvas, -wr, -wr, wr * 2, wr * 2)
  }
  ctx.restore()

  const foamBaseY = wheelY + wheelR - 4
  const foamGrad = ctx.createRadialGradient(wheelX, foamBaseY, 12, wheelX, foamBaseY, wheelR * 0.92)
  foamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
  foamGrad.addColorStop(0.3, 'rgba(153, 246, 228, 0.8)')
  foamGrad.addColorStop(0.65, 'rgba(45, 212, 191, 0.4)')
  foamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = foamGrad
  ctx.beginPath()
  ctx.ellipse(wheelX, foamBaseY, wheelR * 0.92, 30, 0, 0, TAU)
  ctx.fill()

  for (let wDrop = 0; wDrop < 9; wDrop++) {
    const dropPhase = (time * 2.2 + wDrop * 0.35) % 1
    const dropX = wheelX - wheelR * 0.55 + Math.sin(wDrop * 2) * 28
    const dropY = wheelY - wheelR * 0.2 + dropPhase * (wheelR * 0.98)
    ctx.fillStyle = `rgba(224, 242, 254, ${(1 - dropPhase) * 0.85})`
    ctx.beginPath()
    ctx.arc(dropX, dropY, 2.5 + dropPhase * 3, 0, TAU)
    ctx.fill()
  }
  ctx.restore()

  for (let f = 0; f < 3; f++) {
    const fX = gridX + ((time * 22 + f * 260) % (w - gridX))
    const fY = riverBotY - 18 + f * 10
    const fogG = ctx.createRadialGradient(fX, fY, 0, fX, fY, 180)
    fogG.addColorStop(0, 'rgba(45, 212, 191, 0.12)')
    fogG.addColorStop(0.5, 'rgba(20, 184, 166, 0.05)')
    fogG.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = fogG
    ctx.fillRect(fX - 180, fY - 60, 360, 120)
  }

  const sprayLargeSprite = sprites.getMoteSprite('#a5f3fc', '#14b8a6', 6)
  const spraySmallSprite = sprites.getMoteSprite('#2dd4bf', '#14b8a6', 6)
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < weatherParticles.length; i++) {
    const p = weatherParticles[i]
    const isLarge = p.size > 2.6
    const sprite = isLarge ? sprayLargeSprite : spraySmallSprite
    ctx.globalAlpha = isLarge ? p.alpha * 0.65 : p.alpha * 0.85
    const drawSz = MOTE_SPRITE_LOGICAL * (p.size / 4)
    ctx.drawImage(sprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
