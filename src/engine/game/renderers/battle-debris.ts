import type { BattleDebris } from '../types'

export function drawBattleDebris(
  ctx: CanvasRenderingContext2D,
  battleDebris: readonly BattleDebris[],
): void {
  if (battleDebris.length === 0) {
    return
  }
  for (let i = 0; i < battleDebris.length; i++) {
    const db = battleDebris[i]
    const alpha = Math.max(0, 1 - Math.max(0, (db.life - db.maxLife * 0.65) / (db.maxLife * 0.35)))
    if (alpha <= 0.01) {
      continue
    }

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(db.x, db.y)
    ctx.rotate(db.rot)
    ctx.strokeStyle = '#090d16'
    ctx.lineWidth = 1.2

    switch (db.kind) {
      case 'frost_helm': {
        ctx.fillStyle = '#7dd3fc'
        ctx.beginPath()
        ctx.roundRect(-9, -7, 18, 14, 3)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#f0f9ff'
        ctx.beginPath()
        ctx.moveTo(-9, -4)
        ctx.lineTo(-14, -10)
        ctx.lineTo(-6, -7)
        ctx.moveTo(9, -4)
        ctx.lineTo(14, -10)
        ctx.lineTo(6, -7)
        ctx.closePath()
        ctx.fill()
        break
      }
      case 'jarl_crown': {
        ctx.fillStyle = '#1e293b'
        ctx.beginPath()
        ctx.roundRect(-8, -5, 16, 10, 2)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#fbbf24'
        ctx.beginPath()
        ctx.moveTo(-8, -4)
        ctx.lineTo(-5, -10)
        ctx.lineTo(0, -5)
        ctx.lineTo(5, -10)
        ctx.lineTo(8, -4)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'dane_axe': {
        ctx.strokeStyle = '#78350f'
        ctx.lineWidth = 2.8
        ctx.beginPath()
        ctx.moveTo(-12, 8)
        ctx.lineTo(10, -10)
        ctx.stroke()
        ctx.fillStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.arc(8, -8, 8, 0.2, 2.5)
        ctx.lineTo(6, -7)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'ice_maul': {
        ctx.strokeStyle = '#334155'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(-11, 7)
        ctx.lineTo(6, -6)
        ctx.stroke()
        ctx.fillStyle = '#7dd3fc'
        ctx.beginPath()
        ctx.roundRect(1, -12, 12, 9, 2)
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'magma_slag': {
        ctx.fillStyle = '#292524'
        ctx.beginPath()
        ctx.moveTo(-7, -4)
        ctx.lineTo(2, -7)
        ctx.lineTo(8, 0)
        ctx.lineTo(2, 7)
        ctx.lineTo(-7, 4)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#f97316'
        ctx.beginPath()
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2)
        ctx.fill()
        break
      }
      case 'tower_shield': {
        ctx.fillStyle = '#0f766e'
        ctx.beginPath()
        ctx.roundRect(-7, -14, 14, 28, 4)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#d97706'
        ctx.beginPath()
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2)
        ctx.fill()
        break
      }
      case 'iron_bucket': {
        ctx.fillStyle = '#94a3b8'
        ctx.beginPath()
        ctx.roundRect(-8, -7, 16, 14, 2)
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'bronze_cone': {
        ctx.fillStyle = '#d97706'
        ctx.beginPath()
        ctx.moveTo(0, -10)
        ctx.lineTo(8, 7)
        ctx.lineTo(-8, 7)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'spear': {
        ctx.strokeStyle = '#78350f'
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(-14, 0)
        ctx.lineTo(10, 0)
        ctx.stroke()
        ctx.fillStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.moveTo(-14, -3)
        ctx.lineTo(-22, 0)
        ctx.lineTo(-14, 3)
        ctx.closePath()
        ctx.fill()
        break
      }
      case 'axe': {
        ctx.strokeStyle = '#78350f'
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(-8, 6)
        ctx.lineTo(6, -6)
        ctx.stroke()
        ctx.fillStyle = '#cbd5e1'
        ctx.beginPath()
        ctx.arc(5, -5, 5.5, 0.3, 2.5)
        ctx.lineTo(4, -5)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'mace': {
        ctx.strokeStyle = '#57534e'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(-8, 5)
        ctx.lineTo(5, -5)
        ctx.stroke()
        ctx.fillStyle = '#fbbf24'
        ctx.beginPath()
        ctx.arc(6, -6, 4.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'club': {
        ctx.fillStyle = '#78350f'
        ctx.beginPath()
        ctx.roundRect(-10, -3.5, 20, 7, 3)
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'crag_stone': {
        ctx.fillStyle = '#475569'
        ctx.beginPath()
        ctx.moveTo(-6, -4)
        ctx.lineTo(2, -6)
        ctx.lineTo(7, 1)
        ctx.lineTo(1, 6)
        ctx.lineTo(-6, 3)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'sword':
      default: {
        ctx.fillStyle = '#cbd5e1'
        ctx.fillRect(-11, -1.8, 16, 3.6)
        ctx.fillStyle = '#d97706'
        ctx.fillRect(4, -4.5, 2.5, 9)
        break
      }
    }
    ctx.restore()
  }
}
