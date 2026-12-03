import type { WaterwayAtmosBuildOpts, WaterwayAtmosBuildResult } from './waterway-atmos-althjof'
import { buildWaterwheelSprite } from './waterwheel-sprites'

export function buildAndvariAtmosCanvases(opts: WaterwayAtmosBuildOpts): WaterwayAtmosBuildResult {
  const { dpr, w, h, gridX, isLight, grid, city } = opts
  const riverTopY = h * 0.28
  const riverBotY = h * 0.78

  const backCanvas = buildAndvariBackCanvas({
    dpr,
    w,
    h,
    gridX,
    isLight,
    city,
    riverTopY,
    riverBotY,
  })
  const wheelR = Math.min(85, (riverBotY - riverTopY) * 0.5)
  const wheelSprite = buildWaterwheelSprite(dpr, wheelR, isLight)
  const frontCanvas = buildAndvariFrontCanvas({ dpr, w, h, isLight, grid })

  return {
    backCanvas,
    frontCanvas,
    waterwheelCanvas: wheelSprite.canvas,
    waterwheelRadius: wheelSprite.radius,
    pinionCanvas: null,
    pinionRadius: 0,
  }
}

function buildAndvariBackCanvas(opts: {
  dpr: number
  w: number
  h: number
  gridX: number
  isLight: boolean
  city?: string
  riverTopY: number
  riverBotY: number
}): HTMLCanvasElement {
  const { dpr, w, h, gridX, isLight, city, riverTopY, riverBotY } = opts
  const back = document.createElement('canvas')
  back.width = Math.ceil(w * dpr)
  back.height = Math.ceil(h * dpr)
  const bctx = back.getContext('2d')!
  bctx.scale(dpr, dpr)

  const skyGrad = bctx.createLinearGradient(gridX, 0, w, h * 0.7)
  if (isLight) {
    if (city === 'andvaris-falls') {
      skyGrad.addColorStop(0, '#f0f9ff')
      skyGrad.addColorStop(0.35, '#e0f2fe')
      skyGrad.addColorStop(0.75, '#bae6fd')
      skyGrad.addColorStop(1, '#7dd3fc')
    } else {
      skyGrad.addColorStop(0, '#f0fdfa')
      skyGrad.addColorStop(0.35, '#e6fffa')
      skyGrad.addColorStop(0.75, '#ccfbf1')
      skyGrad.addColorStop(1, '#99f6e4')
    }
  } else {
    skyGrad.addColorStop(0, '#0a161b')
    skyGrad.addColorStop(0.35, '#071015')
    skyGrad.addColorStop(0.75, '#04090c')
    skyGrad.addColorStop(1, '#020507')
  }
  bctx.fillStyle = skyGrad
  bctx.fillRect(gridX, 0, w - gridX, h)

  const riverGrad = bctx.createLinearGradient(gridX, riverTopY, gridX, riverBotY)
  if (isLight) {
    riverGrad.addColorStop(0, '#e0f2fe')
    riverGrad.addColorStop(0.3, '#bae6fd')
    riverGrad.addColorStop(0.65, '#7dd3fc')
    riverGrad.addColorStop(1, '#38bdf8')
  } else {
    riverGrad.addColorStop(0, '#04171d')
    riverGrad.addColorStop(0.3, '#0b323c')
    riverGrad.addColorStop(0.65, '#07242c')
    riverGrad.addColorStop(1, '#031116')
  }
  bctx.fillStyle = riverGrad
  bctx.fillRect(gridX, riverTopY, w - gridX, riverBotY - riverTopY)

  bctx.fillStyle = isLight ? '#cbd5e1' : '#060d10'
  bctx.beginPath()
  bctx.moveTo(gridX, 0)
  bctx.lineTo(gridX, h * 0.16)
  bctx.quadraticCurveTo(w * 0.45, h * 0.22, w * 0.55, h * 0.14)
  bctx.quadraticCurveTo(w * 0.68, h * 0.25, w * 0.82, h * 0.16)
  bctx.quadraticCurveTo(w * 0.92, h * 0.2, w, h * 0.12)
  bctx.lineTo(w, 0)
  bctx.closePath()
  bctx.fill()

  const stalactites = [
    { x: w * 0.38, len: 45, w: 14 },
    { x: w * 0.44, len: 65, w: 18 },
    { x: w * 0.52, len: 38, w: 12 },
    { x: w * 0.61, len: 75, w: 20 },
    { x: w * 0.69, len: 50, w: 15 },
    { x: w * 0.8, len: 80, w: 22 },
    { x: w * 0.89, len: 42, w: 14 },
    { x: w * 0.96, len: 60, w: 16 },
  ]
  bctx.fillStyle = isLight ? '#94a3b8' : '#0a1317'
  bctx.beginPath()
  for (let si = 0; si < stalactites.length; si++) {
    const st = stalactites[si]
    bctx.moveTo(st.x - st.w * 0.5, 0)
    bctx.lineTo(st.x + st.w * 0.5, 0)
    bctx.lineTo(st.x, st.len)
    bctx.closePath()
  }
  bctx.fill()
  return back
}

function buildAndvariFrontCanvas(opts: {
  dpr: number
  w: number
  h: number
  isLight: boolean
  grid: WaterwayAtmosBuildOpts['grid']
}): HTMLCanvasElement {
  const { dpr, w, h, isLight, grid } = opts
  const stripW = 88
  const stripLeft = w - stripW
  const front = document.createElement('canvas')
  front.width = Math.ceil(stripW * dpr)
  front.height = Math.ceil(h * dpr)
  const fctx = front.getContext('2d')!
  fctx.scale(dpr, dpr)
  fctx.translate(-stripLeft, 0)

  const rWallW = 56
  const rWallX = w - rWallW

  const rCastShadow = fctx.createLinearGradient(rWallX - 24, 0, rWallX, 0)
  rCastShadow.addColorStop(0, 'rgba(0, 0, 0, 0)')
  rCastShadow.addColorStop(1, isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(2, 6, 8, 0.72)')
  fctx.fillStyle = rCastShadow
  fctx.fillRect(rWallX - 24, 0, 24, h)

  const rWallGrad = fctx.createLinearGradient(rWallX, 0, w, 0)
  if (isLight) {
    rWallGrad.addColorStop(0, '#e2e8f0')
    rWallGrad.addColorStop(0.45, '#cbd5e1')
    rWallGrad.addColorStop(1, '#94a3b8')
  } else {
    rWallGrad.addColorStop(0, '#0b161b')
    rWallGrad.addColorStop(0.45, '#122229')
    rWallGrad.addColorStop(1, '#070f13')
  }
  fctx.fillStyle = rWallGrad
  fctx.fillRect(rWallX, 0, rWallW, h)

  const rCourses = [34, 30, 36, 32, 34, 28, 36]
  let rCurY = 0
  let rCIdx = 0
  while (rCurY < h) {
    const cH = rCourses[rCIdx % rCourses.length]
    const nextY = Math.min(h, rCurY + cH)
    fctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.14)' : 'rgba(2, 6, 8, 0.75)'
    fctx.fillRect(rWallX, nextY - 2, rWallW, 2.5)
    fctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(45, 212, 191, 0.09)'
    fctx.fillRect(rWallX, rCurY, rWallW, 1.5)
    const vJointX = rWallX + 18 + (rCIdx % 2) * 18
    fctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(2, 6, 8, 0.65)'
    fctx.fillRect(vJointX, rCurY, 2, cH)
    fctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.35)' : 'rgba(45, 212, 191, 0.06)'
    fctx.fillRect(vJointX + 2, rCurY, 1, cH)
    rCurY = nextY
    rCIdx++
  }

  const rSeepGrad = fctx.createLinearGradient(rWallX, 0, w, 0)
  rSeepGrad.addColorStop(0, isLight ? 'rgba(20, 184, 166, 0.18)' : 'rgba(20, 184, 166, 0.24)')
  rSeepGrad.addColorStop(0.6, isLight ? 'rgba(13, 148, 136, 0.06)' : 'rgba(13, 148, 136, 0.09)')
  rSeepGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  fctx.fillStyle = rSeepGrad
  fctx.fillRect(rWallX, 0, rWallW, h)

  fctx.fillStyle = isLight ? '#0d9488' : '#061014'
  fctx.fillRect(rWallX, 0, 11, h)
  const rBeamG = fctx.createLinearGradient(rWallX, 0, rWallX + 10, 0)
  if (isLight) {
    rBeamG.addColorStop(0, '#115e59')
    rBeamG.addColorStop(0.35, '#2dd4bf')
    rBeamG.addColorStop(0.75, '#0d9488')
    rBeamG.addColorStop(1, '#0f766e')
  } else {
    rBeamG.addColorStop(0, '#040b0e')
    rBeamG.addColorStop(0.35, '#14b8a6')
    rBeamG.addColorStop(0.75, '#0f766e')
    rBeamG.addColorStop(1, '#081419')
  }
  fctx.fillStyle = rBeamG
  fctx.fillRect(rWallX, 0, 10, h)

  for (let r = 0; r <= grid.rows; r++) {
    const ly = r * grid.cellHeight
    fctx.fillStyle = isLight ? '#94a3b8' : '#0a181f'
    fctx.beginPath()
    fctx.moveTo(rWallX - 4, ly - 5)
    fctx.lineTo(w, ly - 6)
    fctx.lineTo(w, ly + 6)
    fctx.lineTo(rWallX - 4, ly + 5)
    fctx.closePath()
    fctx.fill()
    fctx.strokeStyle = '#0f766e'
    fctx.lineWidth = 1.2
    fctx.stroke()

    fctx.fillStyle = '#b45309'
    fctx.fillRect(rWallX - 4, ly - 3.5, 14, 7)
    fctx.strokeStyle = '#f59e0b'
    fctx.lineWidth = 1
    fctx.strokeRect(rWallX - 4, ly - 3.5, 14, 7)
  }

  fctx.fillStyle = '#2dd4bf'
  fctx.shadowColor = '#2dd4bf'
  fctx.shadowBlur = 4
  fctx.beginPath()
  for (let ri = 0; ri < Math.floor(h / 26); ri++) {
    const ry = 13 + ri * 26
    fctx.moveTo(rWallX + 7.3, ry)
    fctx.arc(rWallX + 5, ry, 2.3, 0, Math.PI * 2)
  }
  fctx.fill()
  fctx.shadowBlur = 0

  const rEmbW = 28
  const rEmbX = rWallX + 18
  const rEmbTop = Math.max(24, h * 0.05)
  const rEmbFloor = Math.max(72, h * 0.16)
  fctx.fillStyle = isLight ? '#475569' : '#03070a'
  fctx.beginPath()
  fctx.moveTo(rEmbX, rEmbTop + rEmbW / 2)
  fctx.arc(rEmbX + rEmbW / 2, rEmbTop + rEmbW / 2, rEmbW / 2, Math.PI, 0)
  fctx.lineTo(rEmbX + rEmbW, rEmbFloor)
  fctx.lineTo(rEmbX, rEmbFloor)
  fctx.closePath()
  fctx.fill()
  const rForgeGlow = fctx.createRadialGradient(
    rEmbX + rEmbW / 2,
    rEmbTop + 24,
    2,
    rEmbX + rEmbW / 2,
    rEmbTop + 24,
    rEmbW * 0.75,
  )
  rForgeGlow.addColorStop(0, 'rgba(245, 158, 11, 0.42)')
  rForgeGlow.addColorStop(0.6, 'rgba(20, 184, 166, 0.15)')
  rForgeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  fctx.fillStyle = rForgeGlow
  fctx.fill()
  fctx.strokeStyle = '#0f766e'
  fctx.lineWidth = 2
  fctx.stroke()
  fctx.fillStyle = '#b45309'
  fctx.fillRect(rEmbX - 3, rEmbFloor - 4, rEmbW + 6, 5)
  fctx.fillStyle = '#14b8a6'
  fctx.fillRect(rEmbX - 4, rEmbFloor - 5, rEmbW + 8, 2)

  const rGateTop = h * 0.23
  const rGateH = h * 0.56
  const rGateW = 40
  const rGateX = rWallX + 12
  const rGateCenterX = rGateX + rGateW / 2

  fctx.fillStyle = isLight ? '#cbd5e1' : '#0a161c'
  fctx.beginPath()
  fctx.moveTo(rGateX - 4, rGateTop + 22)
  fctx.arc(rGateCenterX, rGateTop + 22, rGateW / 2 + 4, Math.PI, 0)
  fctx.lineTo(rGateX + rGateW + 4, rGateTop + rGateH)
  fctx.lineTo(rGateX - 4, rGateTop + rGateH)
  fctx.closePath()
  fctx.fill()
  fctx.strokeStyle = '#0f766e'
  fctx.lineWidth = 2
  fctx.stroke()

  fctx.fillStyle = isLight ? '#334155' : '#020507'
  fctx.beginPath()
  fctx.moveTo(rGateX, rGateTop + 22)
  fctx.arc(rGateCenterX, rGateTop + 22, rGateW / 2, Math.PI, 0)
  fctx.lineTo(rGateX + rGateW, rGateTop + rGateH)
  fctx.lineTo(rGateX, rGateTop + rGateH)
  fctx.closePath()
  fctx.fill()

  fctx.fillStyle = isLight ? '#e2e8f0' : '#162830'
  fctx.beginPath()
  fctx.moveTo(rGateCenterX - 8, rGateTop - 3)
  fctx.lineTo(rGateCenterX + 8, rGateTop - 3)
  fctx.lineTo(rGateCenterX + 6, rGateTop + 17)
  fctx.lineTo(rGateCenterX - 6, rGateTop + 17)
  fctx.closePath()
  fctx.fill()
  fctx.strokeStyle = '#14b8a6'
  fctx.lineWidth = 1.3
  fctx.stroke()
  fctx.fillStyle = '#2dd4bf'
  fctx.shadowColor = '#14b8a6'
  fctx.shadowBlur = 7
  fctx.font = 'bold 11px serif'
  fctx.textAlign = 'center'
  fctx.fillText('ᚦ', rGateCenterX, rGateTop + 12)
  fctx.shadowBlur = 0

  fctx.strokeStyle = isLight ? '#475569' : '#1e293b'
  fctx.lineWidth = 3.2
  const rNumBars = 3
  fctx.beginPath()
  for (let bar = 0; bar < rNumBars; bar++) {
    const bx = rGateX + 8 + bar * 12
    fctx.moveTo(bx, rGateTop + 20)
    fctx.lineTo(bx, rGateTop + rGateH - 6)
  }
  fctx.stroke()

  for (let rail = 0; rail < 3; rail++) {
    const ry = rGateTop + 42 + rail * (rGateH * 0.25)
    fctx.fillStyle = isLight ? '#0f766e' : '#0f272e'
    fctx.fillRect(rGateX + 2, ry - 3.5, rGateW - 4, 7)
    fctx.strokeStyle = '#14b8a6'
    fctx.lineWidth = 1
    fctx.strokeRect(rGateX + 2, ry - 3.5, rGateW - 4, 7)

    fctx.fillStyle = '#2dd4bf'
    fctx.beginPath()
    for (let rv = 0; rv < rNumBars; rv++) {
      const rvx = rGateX + 8 + rv * 12
      fctx.moveTo(rvx + 1.6, ry)
      fctx.arc(rvx, ry, 1.6, 0, Math.PI * 2)
    }
    fctx.fill()
  }

  const rSpillTop = rGateTop + rGateH - 30
  const rGateWater = fctx.createLinearGradient(rGateX, rSpillTop, rGateX, rGateTop + rGateH)
  rGateWater.addColorStop(0, 'rgba(13, 148, 136, 0.35)')
  rGateWater.addColorStop(0.5, 'rgba(45, 212, 191, 0.65)')
  rGateWater.addColorStop(1, 'rgba(204, 251, 241, 0.88)')
  fctx.fillStyle = rGateWater
  fctx.fillRect(rGateX + 2, rSpillTop, rGateW - 4, 30)

  fctx.fillStyle = isLight ? '#94a3b8' : '#081216'
  fctx.fillRect(rGateX - 4, rGateTop + rGateH - 5, rGateW + 8, 9)
  fctx.fillStyle = '#14b8a6'
  fctx.fillRect(rGateX - 4, rGateTop + rGateH - 5, rGateW + 8, 2)

  const rLanternYs = [Math.max(44, h * 0.19), Math.min(h - 36, rGateTop + rGateH + 34)]
  for (let li = 0; li < rLanternYs.length; li++) {
    const lx = rWallX + 18
    const ly = rLanternYs[li]
    fctx.fillStyle = isLight ? '#475569' : '#1e293b'
    fctx.fillRect(lx - 4, ly - 3, 14, 5)
    fctx.fillRect(lx - 1, ly - 12, 4, 12)
    fctx.fillStyle = isLight ? '#cbd5e1' : '#081216'
    fctx.beginPath()
    fctx.roundRect(lx - 7, ly - 22, 16, 17, 3)
    fctx.fill()
    fctx.strokeStyle = '#14b8a6'
    fctx.lineWidth = 1.4
    fctx.stroke()
  }

  return front
}
