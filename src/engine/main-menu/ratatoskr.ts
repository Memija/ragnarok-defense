import { getRatatoskrQuotes } from '@/i18n'

import { getBranchSurfaceInfo } from './tree-builder'
import type { Branch, RatatoskrState } from './types'

export interface RatatoskrRenderContext {
  ctx: CanvasRenderingContext2D
  r: RatatoskrState
  branches: Branch[]
  trunkCenterX: number
  mouseX: number
  mouseY: number
  time: number
  isLight: boolean
  onTriggerSpeak: () => void
}

function stepRatatoskrState(rc: RatatoskrRenderContext): void {
  const { r, branches, trunkCenterX, mouseX, mouseY, isLight, onTriggerSpeak } = rc
  if (r.branchIdx >= branches.length) {
    r.branchIdx = 0
  }
  const br = branches[r.branchIdx]
  const dt = 0.016

  if (r.state === 'running') {
    if (r.pauseTimer > 0) {
      r.pauseTimer -= dt
    } else {
      const movePx = r.speed * dt
      r.t += (movePx / Math.max(15, br.len)) * r.dir
      r.dist += movePx
      r.scurryTimer -= dt
      if (r.scurryTimer <= 0) {
        r.pauseTimer = 0.16 + Math.random() * 0.14
        r.scurryTimer = 1.4 + Math.random() * 1.6
      }
      if (Math.random() < 0.3) {
        r.trail.push({
          x: r.posX + (Math.random() - 0.5) * 8,
          y: r.posY + (Math.random() - 0.5) * 8,
          life: 1.0,
          r: 1.2 + Math.random() * 2.2,
          color: isLight ? '#f59e0b' : '#fbbf24',
        })
      }
    }

    r.transitionCooldown -= dt
    if (r.transitionCooldown <= 0 && (r.t >= 0.97 || r.t <= 0.03)) {
      const endX = r.dir > 0 ? br.x2 : br.x1
      const endY = r.dir > 0 ? br.y2 : br.y1
      const candidates: { idx: number; startT: number; dir: number }[] = []
      for (let i = 0; i < branches.length; i++) {
        if (i === r.branchIdx) {
          continue
        }
        const b = branches[i]
        if (Math.hypot(b.x1 - endX, b.y1 - endY) < 42) {
          candidates.push({ idx: i, startT: 0.04, dir: 1 })
        } else if (Math.hypot(b.x2 - endX, b.y2 - endY) < 42) {
          candidates.push({ idx: i, startT: 0.96, dir: -1 })
        }
      }
      if (candidates.length > 0 && Math.random() < 0.88) {
        const next = candidates[Math.floor(Math.random() * candidates.length)]
        r.branchIdx = next.idx
        r.t = next.startT
        r.dir = next.dir
        r.transitionCooldown = 0.5
      } else {
        r.dir *= -1
        r.transitionCooldown = 0.35
      }

      const roll = Math.random()
      if (roll < 0.35) {
        r.state = 'nibbling'
        r.stateTimer = 2.4 + Math.random() * 1.6
        r.acornScale = 0
      } else if (roll < 0.7) {
        r.state = 'lookout'
        r.stateTimer = 2.0 + Math.random() * 1.4
        r.bubbleTimer = r.stateTimer
        const quotes = getRatatoskrQuotes()
        r.bubbleText =
          Math.random() < 0.4
            ? ['✧ ᛉ ✧', '✦ ᚱᚨᛏ ✦', '🌰 ✨', '✧ ᚱ ✧', '✦ ᛇ ✦'][Math.floor(Math.random() * 5)]
            : quotes[Math.floor(Math.random() * quotes.length)]
      }
    }
  } else if (r.state === 'nibbling') {
    r.stateTimer -= dt
    r.acornScale = Math.min(1.0, r.acornScale + dt * 4.5)
    if (Math.random() < 0.25) {
      r.crunchParticles.push({
        x: r.posX + (Math.random() - 0.5) * 8,
        y: r.posY - 6,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 0.5 + Math.random() * 1.5,
        life: 1.0,
        color: Math.random() > 0.5 ? '#fde047' : '#f59e0b',
      })
    }
    if (r.stateTimer <= 0) {
      r.state = 'running'
      r.speed = 130 + Math.random() * 30
    }
  } else if (r.state === 'lookout') {
    r.stateTimer -= dt
    if (r.bubbleTimer > 0) {
      r.bubbleTimer -= dt
    }
    if (r.stateTimer <= 0) {
      r.state = 'running'
      r.speed = 130 + Math.random() * 30
    }
  }

  const info = getBranchSurfaceInfo(br, r.t, trunkCenterX)
  if (r.posX === 0 && r.posY === 0) {
    r.posX = info.x
    r.posY = info.y
  } else {
    r.posX += (info.x - r.posX) * 0.45
    r.posY += (info.y - r.posY) * 0.45
  }

  const dirSign = r.state === 'nibbling' || r.state === 'lookout' ? (r.dir >= 0 ? 1 : -1) : r.dir
  const targetHeading = Math.atan2(info.tanY * dirSign, info.tanX * dirSign)
  let angleDiff = targetHeading - r.heading
  while (angleDiff < -Math.PI) {
    angleDiff += Math.PI * 2
  }
  while (angleDiff > Math.PI) {
    angleDiff -= Math.PI * 2
  }
  r.heading += angleDiff * Math.min(1, dt * 14)

  if (Math.hypot(mouseX - r.posX, mouseY - r.posY) < 55) {
    if (r.state !== 'lookout' || r.bubbleTimer <= 0.2) {
      onTriggerSpeak()
    } else {
      r.stateTimer = Math.max(r.stateTimer, 2.2)
      r.bubbleTimer = Math.max(r.bubbleTimer, 2.2)
    }
  }
}

function drawRatatoskrParticles(
  ctx: CanvasRenderingContext2D,
  r: RatatoskrState,
  isLight: boolean,
): void {
  for (let i = r.trail.length - 1; i >= 0; i--) {
    const p = r.trail[i]
    p.life -= 0.025
    p.y -= 0.3
    if (p.life <= 0) {
      r.trail.splice(i, 1)
      continue
    }
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    ctx.fillStyle = p.color
    ctx.globalAlpha = p.life * (isLight ? 0.75 : 0.85)
    ctx.beginPath()
    ctx.arc(p.x, p.y, Math.max(0, p.r * p.life), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  for (let i = r.crunchParticles.length - 1; i >= 0; i--) {
    const cp = r.crunchParticles[i]
    cp.life -= 0.035
    cp.x += cp.vx
    cp.y += cp.vy
    if (cp.life <= 0) {
      r.crunchParticles.splice(i, 1)
      continue
    }
    ctx.save()
    ctx.fillStyle = cp.color
    ctx.globalAlpha = cp.life
    ctx.fillRect(cp.x, cp.y, 2.2, 2.2)
    ctx.restore()
  }
}

function drawRatatoskrBody(
  ctx: CanvasRenderingContext2D,
  r: RatatoskrState,
  time: number,
  isLight: boolean,
): void {
  let squashX = 0
  let gallopY = 0
  let pawRun = 0
  let tailWave = 0

  if (r.state === 'running' && r.pauseTimer <= 0) {
    const step = r.dist * 0.09
    squashX = Math.sin(step) * 2.2
    gallopY = -Math.abs(Math.sin(step)) * 3.6
    pawRun = Math.sin(step) * 5
    tailWave = -0.22 + Math.sin(step - 0.75) * 0.38
  } else if (r.state === 'nibbling') {
    tailWave = -0.12 + Math.sin(time * 12) * 0.2
  } else if (r.state === 'lookout') {
    tailWave = 0.12 + Math.sin(time * 4) * 0.15
  } else {
    tailWave = Math.sin(time * 6) * 0.25
  }

  ctx.save()
  ctx.translate(r.posX, r.posY + r.jumpY + gallopY)
  ctx.rotate(r.heading)
  if (Math.cos(r.heading) < -0.05) {
    ctx.scale(1, -1)
  }

  ctx.fillStyle = '#9a3412'
  if (r.state === 'running' && r.pauseTimer <= 0) {
    ctx.fillRect(-10 - pawRun * 0.6, 4, 3.5, 6.0)
    ctx.fillRect(-6 - pawRun * 0.6, 4, 3.5, 6.0)
    ctx.fillRect(6 + pawRun * 0.8, 4, 3.2, 6.0)
    ctx.fillRect(10 + pawRun * 0.8, 4, 3.2, 6.0)
  } else {
    ctx.beginPath()
    ctx.ellipse(-6, 5.5, 4.5, 2.5, 0, 0, Math.PI * 2)
    ctx.ellipse(6, 5.5, 4.0, 2.5, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.save()
  ctx.translate(-10, -3)
  ctx.rotate(tailWave)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(-16, -18, -6, -28)
  ctx.quadraticCurveTo(4, -36, -4, -42)
  ctx.quadraticCurveTo(-14, -34, -20, -18)
  ctx.quadraticCurveTo(-14, -6, 0, 0)
  ctx.closePath()
  ctx.fillStyle = '#c2410c'
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(-2, -4)
  ctx.quadraticCurveTo(-14, -18, -4, -28)
  ctx.quadraticCurveTo(2, -34, -4, -38)
  ctx.quadraticCurveTo(-10, -30, -15, -16)
  ctx.closePath()
  ctx.fillStyle = '#f97316'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(-4, -40, 5.5, 0, Math.PI * 2)
  ctx.fillStyle = '#fef08a'
  ctx.fill()

  ctx.save()
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(-4, -40, 2.5 + Math.sin(time * 6) * 1.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, -3, 14 + squashX, 8.5 - squashX * 0.5, -0.05, 0, Math.PI * 2)
  ctx.fillStyle = '#ea580c'
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(2, 0, 9.5 + squashX * 0.7, 5.5, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#fef08a'
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(11, -8)
  const headBob =
    r.state === 'nibbling'
      ? Math.sin(time * 26) * 1.5
      : r.state === 'lookout'
        ? Math.sin(time * 3) * 1.0
        : r.pauseTimer > 0
          ? Math.sin(time * 12) * 0.8
          : 0
  ctx.translate(0, headBob)

  ctx.beginPath()
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2)
  ctx.fillStyle = '#ea580c'
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(5, 2, 5.5, 4.0, 0.2, 0, Math.PI * 2)
  ctx.fillStyle = '#fdba74'
  ctx.fill()
  ctx.fillStyle = '#451a03'
  ctx.beginPath()
  ctx.arc(9.5, 1.5, 1.8, 0, Math.PI * 2)
  ctx.fill()

  const earTwitch = Math.sin(time * 7) * 0.18
  for (const [ex, ey, rot, tipX, tipY, endX, endY, dotX] of [
    [-4, -6, -0.2 + earTwitch, -2, -9, 4, -3, 0],
    [1, -7, 0.1 - earTwitch, 2, -9, 5, -2, 3],
  ] as const) {
    ctx.save()
    ctx.translate(ex, ey)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(tipX, tipY)
    ctx.lineTo(endX, endY)
    ctx.closePath()
    ctx.fillStyle = '#c2410c'
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(dotX, -5, 1.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.arc(2.5, -2, 2.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(3.2, -2.8, 1.1, 0, Math.PI * 2)
  ctx.arc(1.8, -1.2, 0.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.lineWidth = 0.8
  ctx.beginPath()
  ctx.moveTo(6, 3)
  ctx.lineTo(13, 1)
  ctx.moveTo(6, 4)
  ctx.lineTo(12, 6)
  ctx.stroke()
  ctx.restore()

  if (r.state === 'nibbling' && r.acornScale > 0.05) {
    ctx.save()
    ctx.translate(12, 0)
    ctx.scale(r.acornScale, r.acornScale)
    ctx.beginPath()
    ctx.ellipse(0, 2, 4.5, 6.0, 0.2, 0, Math.PI * 2)
    ctx.fillStyle = '#f59e0b'
    ctx.fill()
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.ellipse(0, 2, 2.8, 4.0, 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.beginPath()
    ctx.arc(0, -3, 4.5, Math.PI, Math.PI * 2)
    ctx.fillStyle = '#78350f'
    ctx.fill()
    ctx.strokeStyle = '#451a03'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(0, -3)
    ctx.lineTo(-1, -6)
    ctx.stroke()
    ctx.fillStyle = '#9a3412'
    ctx.beginPath()
    ctx.arc(-3, 0, 2.2, 0, Math.PI * 2)
    ctx.arc(3, 0, 2.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()
}

function drawRatatoskrBubble(
  ctx: CanvasRenderingContext2D,
  r: RatatoskrState,
  isLight: boolean,
): void {
  if (r.state !== 'lookout' || r.bubbleTimer <= 0) {
    return
  }
  const bAlpha = Math.min(1.0, r.bubbleTimer * 1.8)
  ctx.save()
  ctx.globalAlpha = bAlpha
  ctx.font = 'bold 11px "Outfit", -apple-system, sans-serif'
  const bubbleW = Math.max(54, ctx.measureText(r.bubbleText).width + 20)
  const bubbleH = 24
  const bx = r.posX
  const by = r.posY - 36

  ctx.beginPath()
  ctx.roundRect(bx - bubbleW / 2 - 2, by - bubbleH / 2 + 2, bubbleW + 4, bubbleH + 3, 13)
  ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.10)' : 'rgba(0, 0, 0, 0.35)'
  ctx.fill()

  ctx.beginPath()
  ctx.roundRect(bx - bubbleW / 2, by - bubbleH / 2, bubbleW, bubbleH, 12)
  ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.94)'
  ctx.fill()
  ctx.strokeStyle = isLight ? 'rgba(14, 165, 233, 0.85)' : 'rgba(56, 189, 248, 0.90)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(bx - 5, by + bubbleH / 2 - 1)
  ctx.lineTo(bx, by + bubbleH / 2 + 7)
  ctx.lineTo(bx + 5, by + bubbleH / 2 - 1)
  ctx.closePath()
  ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.94)'
  ctx.fill()
  ctx.strokeStyle = isLight ? 'rgba(14, 165, 233, 0.85)' : 'rgba(56, 189, 248, 0.90)'
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = isLight ? '#0369a1' : '#f0f9ff'
  ctx.fillText(r.bubbleText, bx, by)
  ctx.restore()
}

export function updateAndDrawRatatoskr(rc: RatatoskrRenderContext): void {
  if (rc.branches.length === 0) {
    return
  }
  stepRatatoskrState(rc)
  drawRatatoskrParticles(rc.ctx, rc.r, rc.isLight)
  drawRatatoskrBody(rc.ctx, rc.r, rc.time, rc.isLight)
  drawRatatoskrBubble(rc.ctx, rc.r, rc.isLight)
}
