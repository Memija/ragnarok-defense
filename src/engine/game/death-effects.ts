import { SoundManager } from '@/engine/audio'
import type { Attacker } from '@/entities/Attacker'
import type { Defender } from '@/entities/Defender'
import {
  CherryBomb,
  Chomper,
  Einherjar,
  KernelPult,
  PeaShooter,
  PotatoMine,
  Repeater,
  SnowPea,
  SunFlower,
  Torchwood,
  WallNut,
} from '@/units/defenders'

import type { CombatHost } from './combat-system'
import { spawnBattleDebris } from './combat-system'
import type { BattleDebrisKind } from './types'

export function updateDebrisAndDying(host: CombatHost, deltaTime: number): void {
  const debrisTimeScale = deltaTime / 16
  for (let i = host.battleDebris.length - 1; i >= 0; i--) {
    const db = host.battleDebris[i]
    db.life += deltaTime
    db.x += db.vx * debrisTimeScale
    db.vy += 0.28 * debrisTimeScale
    db.y += db.vy * debrisTimeScale
    db.rot += db.vRot * debrisTimeScale
    if (db.y >= db.groundY) {
      db.y = db.groundY
      if (!db.bounced) {
        db.bounced = true
        db.vy = -Math.abs(db.vy) * 0.42
        db.vx *= 0.62
        db.vRot *= 0.55
      } else {
        db.vy = 0
        db.vx *= 0.85
        db.vRot *= 0.8
      }
    }
    if (db.life >= db.maxLife) {
      host.battleDebris.splice(i, 1)
    }
  }

  for (let i = host.dyingEnemies.length - 1; i >= 0; i--) {
    const de = host.dyingEnemies[i]
    de.timer += deltaTime
    const p = Math.min(1, de.timer / de.duration)
    const ease = 1 - Math.pow(1 - p, 2.4)
    const att = de.attacker
    if (att.overkilled) {
      att.scaleX = 1 + ease * 0.22
      att.scaleY = 1 - ease * 0.28
      att.offsetY = ease * 10
    } else {
      att.rotation = ease * 1.38
      att.offsetX = ease * 16
      att.offsetY = ease * 22
      att.recoilX = 0
    }
    de.soulY -= (deltaTime / 16) * 0.95
    if (de.timer >= de.duration) {
      host.dyingEnemies.splice(i, 1)
    }
  }
}

export function spawnDeathEffectsForAttacker(host: CombatHost, a: Attacker): void {
  if (a.swallowed) {
    return
  }
  const acx = a.x + a.width * 0.5
  const acy = a.y + a.height * 0.5
  const groundY = a.y + a.height - 5
  const isHeavy =
    a.enemyKind === 'troll' ||
    a.enemyKind === 'buckethead' ||
    a.enemyKind === 'shieldbearer' ||
    a.enemyKind === 'flame_drake' ||
    a.enemyKind === 'draugr_jarl' ||
    a.enemyKind === 'frost_giant' ||
    a.enemyKind === 'magma_juggernaut'
  SoundManager.getInstance().playEnemyDeath(isHeavy)

  if (a.enemyKind === 'magma_juggernaut') {
    if (host.shakeTimer <= 0) {
      host.triggerScreenShake(210, 5)
    }
    host.particles.emit(acx, acy, '#292524', 18, 5.6, 4.5, 540)
    host.particles.emit(acx, acy, '#f97316', 14, 5.0, 3.6, 480, -0.02)
    host.particles.emit(acx, acy - 6, '#fef08a', 10, 4.2, 2.6, 440, -0.03)
    spawnBattleDebris(host.battleDebris, {
      x: acx - 10,
      y: acy,
      groundY,
      kind: 'magma_slag',
      vx: -2.4,
      vy: -4.8,
    })
    spawnBattleDebris(host.battleDebris, {
      x: acx + 10,
      y: acy - 6,
      groundY,
      kind: 'magma_slag',
      vx: 2.8,
      vy: -5.2,
    })
  } else if (a.enemyKind === 'frost_giant') {
    if (host.shakeTimer <= 0) {
      host.triggerScreenShake(190, 4.5)
    }
    host.particles.emit(acx, acy, '#0284c7', 16, 5.4, 4.2, 520)
    host.particles.emit(acx, acy, '#bae6fd', 14, 4.8, 3.4, 460)
    host.particles.emit(acx, acy - 6, '#f0f9ff', 8, 4.0, 2.5, 440, -0.02)
    spawnBattleDebris(host.battleDebris, {
      x: acx - 10,
      y: acy,
      groundY,
      kind: 'ice_maul',
      vx: -2.2,
      vy: -4.6,
    })
    spawnBattleDebris(host.battleDebris, {
      x: acx + 9,
      y: acy - 5,
      groundY,
      kind: 'crag_stone',
      vx: 2.6,
      vy: -4.9,
    })
  } else if (a.enemyKind === 'draugr_jarl') {
    if (host.shakeTimer <= 0) {
      host.triggerScreenShake(150, 3.5)
    }
    host.particles.emit(acx, acy, '#991b1b', 14, 5.0, 3.6, 460)
    host.particles.emit(acx, acy, '#fbbf24', 12, 4.6, 3.0, 480, -0.02)
    host.particles.emit(acx, acy - 8, '#ef4444', 10, 3.8, 2.5, 460, -0.03)
    spawnBattleDebris(host.battleDebris, {
      x: acx - 10,
      y: acy - 2,
      groundY,
      kind: 'dane_axe',
      vx: -2.3,
      vy: -4.8,
    })
  } else if (a.enemyKind === 'troll') {
    if (host.shakeTimer <= 0) {
      host.triggerScreenShake(180, 4)
    }
    host.particles.emit(acx, acy, '#64748b', 18, 5.5, 4.5, 520)
    host.particles.emit(acx, acy, '#65a30d', 8, 4, 3, 420)
    host.particles.emit(acx, acy, '#fbbf24', 10, 4.5, 2.5, 460, -0.02)
    spawnBattleDebris(host.battleDebris, {
      x: acx - 8,
      y: acy,
      groundY,
      kind: 'crag_stone',
      vx: -2.2,
      vy: -4.5,
    })
    spawnBattleDebris(host.battleDebris, {
      x: acx + 10,
      y: acy - 6,
      groundY,
      kind: 'crag_stone',
      vx: 2.8,
      vy: -5.0,
    })
  } else if (a.enemyKind === 'flame_drake') {
    host.particles.emit(acx, acy, '#292524', 14, 5.2, 4.0, 460)
    host.particles.emit(acx, acy, '#fb923c', 12, 4.8, 3.2, 420, -0.03)
    host.particles.emit(acx, acy - 6, '#fef08a', 8, 3.5, 2.4, 380, -0.04)
    spawnBattleDebris(host.battleDebris, {
      x: acx - 6,
      y: acy,
      groundY: groundY + 8,
      kind: 'crag_stone',
      vx: -1.8,
      vy: -4.0,
    })
  } else if (a.enemyKind === 'fenrir_wolf') {
    host.particles.emit(acx, acy, '#334155', 12, 4.8, 3.2, 380)
    host.particles.emit(acx, acy - 4, '#5eead4', 10, 3.8, 2.4, 440, -0.03)
  } else if (a.enemyKind === 'berserker') {
    host.particles.emit(acx, acy, '#78350f', 12, 4.8, 3.4, 420)
    host.particles.emit(acx, acy - 8, '#ef4444', 12, 3.8, 2.6, 480, -0.03)
    spawnBattleDebris(host.battleDebris, {
      x: acx - 10,
      y: acy,
      groundY,
      kind: 'axe',
      vx: -2.4,
      vy: -4.6,
    })
    spawnBattleDebris(host.battleDebris, {
      x: acx + 6,
      y: acy - 4,
      groundY,
      kind: 'axe',
      vx: 2.1,
      vy: -4.8,
    })
  } else if (a.enemyKind === 'small_troll') {
    host.particles.emit(acx, acy, '#475569', 12, 4.5, 3.5, 420)
    host.particles.emit(acx, acy, '#a3e635', 6, 3.5, 2.5, 360)
    spawnBattleDebris(host.battleDebris, {
      x: acx - 6,
      y: acy,
      groundY,
      kind: 'club',
      vx: -1.8,
      vy: -4.2,
    })
  } else {
    const soulCol =
      a.enemyKind === 'buckethead' ? '#f87171' : a.enemyKind === 'conehead' ? '#fbbf24' : '#38bdf8'
    host.particles.emit(acx, acy, '#64748b', 12, 4.8, 3.2, 420)
    host.particles.emit(acx, acy - 8, soulCol, 10, 3.2, 2.5, 500, -0.03)
    const weaponKind: BattleDebrisKind =
      a.enemyKind === 'buckethead'
        ? 'axe'
        : a.enemyKind === 'conehead'
          ? 'mace'
          : a.enemyKind === 'shieldbearer'
            ? 'spear'
            : 'sword'
    spawnBattleDebris(host.battleDebris, {
      x: acx - 8,
      y: acy,
      groundY,
      kind: weaponKind,
      vx: -1.6 + Math.random() * 1.4,
      vy: -4.4,
    })
  }

  if (a.overkilled) {
    host.particles.emit(acx, acy, '#1e293b', 14, 6, 4, 480)
  }

  a.flashTimer = 0
  a.lastDamageTimer = 0
  a.isStunned = false
  if (host.dyingEnemies.length >= 18) {
    host.dyingEnemies.shift()
  }
  const wispColor =
    a.enemyKind === 'buckethead' || a.enemyKind === 'berserker'
      ? '#f87171'
      : a.enemyKind === 'flame_drake' || a.enemyKind === 'magma_juggernaut'
        ? '#fb923c'
        : a.enemyKind === 'frost_giant'
          ? '#7dd3fc'
          : a.enemyKind === 'draugr_jarl'
            ? '#f59e0b'
            : a.enemyKind === 'fenrir_wolf'
              ? '#5eead4'
              : a.enemyKind === 'conehead' || a.enemyKind === 'troll'
                ? '#fbbf24'
                : a.enemyKind === 'small_troll'
                  ? '#bef264'
                  : '#38bdf8'
  host.dyingEnemies.push({
    attacker: a,
    timer: 0,
    duration: a.overkilled ? 320 : 480,
    soulX: acx,
    soulY: a.y + 16,
    soulColor: wispColor,
  })
}

export function createDefenderForSlot(opts: {
  unitType: string
  x: number
  y: number
  row: number
  col: number
  realm: string
  sun: number
  isInfinite: boolean
}): Defender | null {
  const { unitType, x, y, row, col, realm, sun, isInfinite } = opts
  const canAfford = (cost: number) => isInfinite || sun >= cost

  if (unitType === 'peashooter' && canAfford(100)) {
    return new PeaShooter(x, y, row, col)
  }
  if ((unitType === 'sunflower' || unitType.startsWith('sunflower_')) && canAfford(50)) {
    const flowerRealm = unitType.startsWith('sunflower_')
      ? unitType.replace('sunflower_', '')
      : realm
    return new SunFlower(x, y, row, col, flowerRealm)
  }
  if (unitType === 'wallnut' && canAfford(50)) {
    return new WallNut(x, y, row, col)
  }
  if (unitType === 'torchwood' && canAfford(175)) {
    return new Torchwood(x, y, row, col)
  }
  if (unitType === 'cherrybomb' && canAfford(150)) {
    return new CherryBomb(x, y, row, col)
  }
  if (unitType === 'chomper' && canAfford(150)) {
    return new Chomper(x, y, row, col)
  }
  if (unitType === 'potatomine' && canAfford(25)) {
    return new PotatoMine(x, y, row, col)
  }
  if (unitType === 'snowpea' && canAfford(175)) {
    return new SnowPea(x, y, row, col)
  }
  if (unitType === 'repeater' && canAfford(200)) {
    return new Repeater(x, y, row, col)
  }
  if (unitType === 'kernelpult' && canAfford(100)) {
    return new KernelPult(x, y, row, col)
  }
  if (unitType === 'einherjar' && canAfford(225)) {
    return new Einherjar(x, y, row, col)
  }
  return null
}
