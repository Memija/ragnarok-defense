import { SoundManager } from '@/engine/audio'
import type { Grid } from '@/engine/Grid'
import type { ParticleSystem } from '@/engine/ParticleSystem'
import type { Attacker } from '@/entities/Attacker'
import type { Defender } from '@/entities/Defender'
import type { Projectile } from '@/entities/Projectile'
import { SnowProjectile } from '@/entities/SnowProjectile'
import type { GameState } from '@/types'
import { Chomper, PotatoMine, Valkyrie } from '@/units/defenders'
import { Butter, FirePea } from '@/units/projectiles'

import type { BattleDebris, BattleDebrisKind, DyingEnemyVisual } from './types'
import { isDwarvenForgeCity, isDwarvenWaterwayCity } from './weather'

export interface CombatHost {
  readonly width: number
  readonly height: number
  readonly realm: string
  readonly city?: string
  readonly grid: Grid
  readonly defenders: Defender[]
  readonly attackers: Attacker[]
  readonly projectiles: Projectile[]
  readonly valkyries: Valkyrie[]
  readonly valkyrieAvailable: boolean[]
  readonly attackersByRow: Attacker[][]
  readonly defendersByRow: Defender[][]
  readonly battleDebris: BattleDebris[]
  readonly dyingEnemies: DyingEnemyVisual[]
  readonly particles: ParticleSystem
  gameState: GameState
  shakeTimer: number
  odinCommandTimer: number
  zombiesKilled: number
  computeOrdnanceDamage(baseDamage: number): number
  registerOrdnanceCast(heatAmount: number): void
  triggerScreenShake(duration: number, magnitude: number): void
  addFloatingText(x: number, y: number, text: string, color: string, isCritical?: boolean): void
}

export function updateRowBuckets(host: CombatHost): void {
  const numRows = host.grid ? host.grid.rows : 5
  while (host.attackersByRow.length < numRows) {
    host.attackersByRow.push([])
  }
  while (host.defendersByRow.length < numRows) {
    host.defendersByRow.push([])
  }
  for (let r = 0; r < numRows; r++) {
    host.attackersByRow[r].length = 0
    host.defendersByRow[r].length = 0
  }
  for (let i = 0; i < host.attackers.length; i++) {
    const a = host.attackers[i]
    if (a.row >= 0 && a.row < numRows) {
      host.attackersByRow[a.row].push(a)
    }
  }
  for (let i = 0; i < host.defenders.length; i++) {
    const d = host.defenders[i]
    if (!d.markedForDeletion && d.row >= 0 && d.row < numRows) {
      host.defendersByRow[d.row].push(d)
    }
  }
}

export function spawnBattleDebris(
  battleDebris: BattleDebris[],
  opts: {
    x: number
    y: number
    groundY: number
    kind: BattleDebrisKind
    vx?: number
    vy?: number
  },
): void {
  if (battleDebris.length > 36) {
    battleDebris.shift()
  }
  battleDebris.push({
    x: opts.x,
    y: opts.y,
    vx: opts.vx !== undefined ? opts.vx : 1.8 + Math.random() * 2.6,
    vy: opts.vy !== undefined ? opts.vy : -(4.2 + Math.random() * 2.4),
    rot: (Math.random() - 0.5) * 0.4,
    vRot: (Math.random() > 0.3 ? 1 : -1) * (0.14 + Math.random() * 0.14),
    groundY: opts.groundY,
    bounced: false,
    life: 0,
    maxLife: 1050 + Math.random() * 250,
    kind: opts.kind,
  })
}

export function handleEnemyArmorBreak(host: CombatHost, zombie: Attacker): void {
  if (!zombie.justBrokeArmor) {
    return
  }
  zombie.justBrokeArmor = false
  const zcx = zombie.x + zombie.width * 0.5
  const headY = zombie.y + 18
  const groundY = zombie.y + zombie.height - 6

  SoundManager.getInstance().playArmorBreak()
  if (zombie.armorStyle === 'iron_bucket') {
    spawnBattleDebris(host.battleDebris, {
      x: zcx,
      y: headY,
      groundY,
      kind: 'iron_bucket',
      vx: 2.4 + Math.random() * 2.2,
      vy: -5.2,
    })
    host.particles.emit(zcx, headY, '#cbd5e1', 12, 5, 3, 380)
    host.particles.emit(zcx, headY, '#fbbf24', 6, 4, 2, 260)
  } else if (zombie.armorStyle === 'bronze_cone') {
    spawnBattleDebris(host.battleDebris, {
      x: zcx,
      y: headY - 8,
      groundY,
      kind: 'bronze_cone',
      vx: 2.6 + Math.random() * 2.4,
      vy: -5.6,
    })
    host.particles.emit(zcx, headY - 6, '#f59e0b', 12, 5, 3, 380)
    host.particles.emit(zcx, headY - 6, '#fef08a', 6, 4, 2, 260)
  } else if (zombie.armorStyle === 'tower_shield') {
    zombie.mass = 1.1
    spawnBattleDebris(host.battleDebris, {
      x: zcx - 10,
      y: zombie.y + 42,
      groundY,
      kind: 'tower_shield',
      vx: 2.2 + Math.random() * 2.0,
      vy: -4.8,
    })
    host.particles.emit(zcx - 10, zombie.y + 42, '#0f766e', 12, 5, 3, 380)
    host.particles.emit(zcx - 10, zombie.y + 42, '#38bdf8', 8, 4.5, 2.5, 300)
  } else if (zombie.armorStyle === 'frost_helm') {
    spawnBattleDebris(host.battleDebris, {
      x: zcx - 4,
      y: headY - 2,
      groundY,
      kind: 'frost_helm',
      vx: 2.5 + Math.random() * 2.2,
      vy: -5.4,
    })
    host.particles.emit(zcx - 4, headY, '#bae6fd', 14, 5.2, 3.2, 400)
    host.particles.emit(zcx - 4, headY, '#38bdf8', 8, 4.5, 2.5, 320)
  } else if (zombie.armorStyle === 'runic_plate') {
    spawnBattleDebris(host.battleDebris, {
      x: zcx - 2,
      y: headY - 2,
      groundY,
      kind: 'jarl_crown',
      vx: 2.6 + Math.random() * 2.2,
      vy: -5.4,
    })
    host.particles.emit(zcx, zombie.y + 38, '#fbbf24', 14, 5.2, 3.2, 400)
    host.particles.emit(zcx, zombie.y + 38, '#94a3b8', 8, 4.5, 2.5, 320)
  }
}

function resolveProjectileHit(host: CombatHost, proj: Projectile, zombie: Attacker): void {
  const hitArmored = zombie.hasArmor()
  const isFire = proj instanceof FirePea
  const isButter = proj instanceof Butter
  const isIce = proj instanceof SnowProjectile
  const finalDamage = zombie.modifyProjectileDamage(proj.damage, isFire, isButter, isIce)
  zombie.takeDamage(finalDamage)

  if (hitArmored) {
    const isHeavyMetal =
      zombie.armorStyle === 'iron_bucket' ||
      zombie.armorStyle === 'tower_shield' ||
      zombie.armorStyle === 'frost_helm' ||
      zombie.armorStyle === 'runic_plate'
    SoundManager.getInstance().playArmorHit(isHeavyMetal)
    const sparkColor =
      zombie.armorStyle === 'tower_shield'
        ? isFire
          ? '#fb923c'
          : '#38bdf8'
        : zombie.armorStyle === 'frost_helm'
          ? isFire
            ? '#fb923c'
            : '#bae6fd'
          : zombie.armorStyle === 'runic_plate'
            ? '#fde047'
            : zombie.armorStyle === 'iron_bucket'
              ? '#e2e8f0'
              : '#fbbf24'
    host.particles.emit(proj.x + proj.width, proj.y + proj.height * 0.5, sparkColor, 5, 4, 2, 220)
  } else {
    SoundManager.getInstance().playHit()
  }

  handleEnemyArmorBreak(host, zombie)

  if (zombie.justEnraged) {
    zombie.justEnraged = false
    SoundManager.getInstance().playBerserkRoar()
    const zx = zombie.x + zombie.width * 0.5
    host.particles.emit(zx, zombie.y + 34, '#ef4444', 14, 4.8, 3, 360, -0.02)
    host.particles.emit(zx, zombie.y + 34, '#fb923c', 8, 3.8, 2.4, 300, -0.03)
    host.addFloatingText(zx, zombie.y - 16, 'RAGE! 🔥', '#fb923c', true)
  }

  let damageColor = '#ffffff'
  const px = proj.x + proj.width
  const py = proj.y + proj.height / 2
  if (isIce) {
    const chillMs = Math.round(5000 * (1 - zombie.frostResistance))
    if (chillMs > 0) {
      zombie.slowTimer = Math.max(zombie.slowTimer, chillMs)
    }
    damageColor = '#81d4fa'
    host.particles.emit(px, py, zombie.frostResistance > 0 ? '#e2e8f0' : '#81d4fa', 6, 3, 2, 200)
  } else if (isFire) {
    zombie.slowTimer = 0
    damageColor = '#ff9800'
    host.particles.emit(px, py, '#ff9800', 8, 4, 3, 300)
  } else if (isButter) {
    const stunned = zombie.applyStun(4000)
    damageColor = stunned ? '#ffeb3b' : '#cbd5e1'
    host.particles.emit(px, py, damageColor, stunned ? 8 : 5, 4, 3, stunned ? 300 : 200)
  } else if (zombie.enemyKind === 'troll' || zombie.enemyKind === 'small_troll') {
    host.particles.emit(px, py, '#94a3b8', 5, 3.2, 2.2, 220)
  } else if (zombie.enemyKind === 'frost_giant') {
    host.particles.emit(px, py, '#bae6fd', 5, 3.2, 2.2, 220)
  } else if (zombie.enemyKind === 'flame_drake' || zombie.enemyKind === 'magma_juggernaut') {
    host.particles.emit(px, py, '#fb923c', 5, 3.2, 2.2, 220)
  } else if (zombie.enemyKind === 'draugr_jarl') {
    host.particles.emit(px, py, '#fbbf24', 5, 3.2, 2.2, 220)
  } else {
    host.particles.emit(px, py, '#38bdf8', 5, 3, 2, 200)
  }

  host.addFloatingText(zombie.x + zombie.width / 2, zombie.y - 4, `-${finalDamage}`, damageColor)
  proj.markedForDeletion = true
}

function triggerPotatoMineBlast(host: CombatHost, defender: PotatoMine): void {
  defender.markedForDeletion = true
  const mineDamage = host.computeOrdnanceDamage(1800)
  host.registerOrdnanceCast(0.25)
  host.particles.emitExplosion(defender.x + defender.width / 2, defender.y + defender.height / 2)
  host.triggerScreenShake(400, 10)
  SoundManager.getInstance().playExplosion()
  host.addFloatingText(
    defender.x + defender.width / 2,
    defender.y - 10,
    `-${mineDamage} 💥`,
    mineDamage < 1100 ? '#7dd3fc' : '#ff5722',
    true,
  )
  const rowAttackers = host.attackersByRow[defender.row]
  if (!rowAttackers) {
    return
  }
  for (let zi = 0; zi < rowAttackers.length; zi++) {
    const z = rowAttackers[zi]
    if (!z.isFlying && Math.abs(z.x - defender.x) < 80) {
      if (mineDamage >= z.health) {
        z.overkilled = true
      }
      z.takeDamage(mineDamage)
      handleEnemyArmorBreak(host, z)
    }
  }
}

function resolveEnemyMeleeStrike(
  host: CombatHost,
  zombie: Attacker,
  targetDefender: Defender,
): void {
  zombie.onMeleeStrike()
  targetDefender.takeDamage(zombie.damage)
  SoundManager.getInstance().playEnemyAttack(zombie.attackStyle)

  const hitX = targetDefender.x + targetDefender.width * 0.65
  const hitY = targetDefender.y + targetDefender.height * 0.48
  if (zombie.attackStyle === 'heavy') {
    if (host.shakeTimer <= 0) {
      host.triggerScreenShake(140, zombie.enemyKind === 'magma_juggernaut' ? 4 : 3)
    }
    const groundCol =
      zombie.enemyKind === 'frost_giant'
        ? '#bae6fd'
        : zombie.enemyKind === 'magma_juggernaut'
          ? '#44403c'
          : '#94a3b8'
    const sparkCol =
      zombie.enemyKind === 'frost_giant'
        ? '#38bdf8'
        : zombie.enemyKind === 'magma_juggernaut'
          ? '#f97316'
          : zombie.enemyKind === 'draugr_jarl' && zombie.enraged
            ? '#ef4444'
            : '#fbbf24'
    host.particles.emit(hitX, targetDefender.y + targetDefender.height - 6, groundCol, 8, 4, 3, 320)
    host.particles.emit(hitX, hitY, sparkCol, 6, 3.5, 2.4, 240)
  } else if (zombie.attackStyle === 'fire_breath') {
    host.particles.emit(hitX, hitY, '#fb923c', 9, 4.2, 3, 280, -0.03)
    host.particles.emit(hitX, hitY, '#fef08a', 5, 3, 2, 210, -0.02)
  } else if (zombie.attackStyle === 'bite') {
    host.particles.emit(hitX, hitY, '#5eead4', 6, 3.6, 2.2, 200)
    host.particles.emit(hitX, hitY, '#ef4444', 4, 2.6, 2, 220)
  } else {
    const sparkCol = zombie.attackStyle === 'blade' ? '#e0f2fe' : '#fde047'
    host.particles.emit(hitX, hitY, sparkCol, 5, 3, 2, 200)
    host.particles.emit(hitX, hitY, '#ef4444', 3, 2.2, 2, 220)
  }
}

function evaluateAttackerLaneDefenders(
  host: CombatHost,
  zombie: Attacker,
  deltaTime: number,
): boolean {
  const rowDefs = host.defendersByRow[zombie.row]
  if (!rowDefs) {
    return false
  }
  let targetDefender: Defender | null = null

  for (let di = 0; di < rowDefs.length; di++) {
    const defender = rowDefs[di]
    if (defender.markedForDeletion || (zombie.isFlying && defender instanceof PotatoMine)) {
      continue
    }

    const directContact =
      zombie.x < defender.x + defender.width && zombie.x + zombie.width > defender.x
    const reachContact =
      zombie.attackReach > 0 &&
      zombie.x - zombie.attackReach < defender.x + defender.width &&
      zombie.x + zombie.width > defender.x

    if (!directContact && !reachContact) {
      continue
    }

    if (directContact && !zombie.isFlying && defender instanceof PotatoMine && defender.isArmed) {
      triggerPotatoMineBlast(host, defender)
      continue
    }

    if (
      directContact &&
      !zombie.isFlying &&
      defender instanceof Chomper &&
      !defender.isDigesting &&
      zombie.x - defender.x < defender.range &&
      zombie.x - defender.x > -20
    ) {
      if (zombie.maxHealth > 950 || zombie.winterTier >= 2) {
        zombie.takeDamage(600)
        handleEnemyArmorBreak(host, zombie)
        defender.isDigesting = true
        defender.digestTimer = Math.max(0, defender.digestDuration - 6500)
        host.addFloatingText(
          defender.x + defender.width,
          defender.y - 10,
          'Crunch! -600 🦷',
          '#ab47bc',
          true,
        )
        host.particles.emit(
          defender.x + defender.width,
          defender.y + defender.height / 2,
          '#ab47bc',
          16,
          5,
          4,
          300,
        )
        if (zombie.markedForDeletion) {
          targetDefender = null
          break
        }
      } else {
        zombie.swallowed = true
        zombie.markedForDeletion = true
        defender.isDigesting = true
        defender.digestTimer = 0
        host.addFloatingText(
          defender.x + defender.width,
          defender.y - 10,
          'Crunch! 🦷',
          '#ab47bc',
          true,
        )
        host.particles.emit(
          defender.x + defender.width,
          defender.y + defender.height / 2,
          '#ab47bc',
          20,
          5,
          4,
          300,
        )
        targetDefender = null
        break
      }
    }

    if (!targetDefender || defender.x > targetDefender.x) {
      targetDefender = defender
    }
  }

  if (zombie.markedForDeletion || !targetDefender) {
    return false
  }

  const atkRate = zombie.getEffectiveAttackRate()
  if (!zombie.isStunned) {
    zombie.attackTimer += zombie.isSlowed ? deltaTime * 0.5 : deltaTime
    if (zombie.attackTimer >= atkRate) {
      zombie.attackTimer -= atkRate
      resolveEnemyMeleeStrike(host, zombie, targetDefender)
    }
  }
  return true
}

export function checkCombatCollisions(host: CombatHost, deltaTime: number): void {
  for (let pi = 0; pi < host.projectiles.length; pi++) {
    const proj = host.projectiles[pi]
    if (proj.markedForDeletion) {
      continue
    }
    const rowZombies = host.attackersByRow[proj.row]
    if (!rowZombies || rowZombies.length === 0) {
      continue
    }
    for (let zi = 0; zi < rowZombies.length; zi++) {
      const zombie = rowZombies[zi]
      if (
        !zombie.markedForDeletion &&
        proj.x < zombie.x + zombie.width &&
        proj.x + proj.width > zombie.x
      ) {
        resolveProjectileHit(host, proj, zombie)
        break
      }
    }
  }

  const isWaterway = isDwarvenWaterwayCity(host.realm, host.city)
  const isForge = isDwarvenForgeCity(host.realm, host.city)

  for (const zombie of host.attackers) {
    if (zombie.x < host.grid.startX) {
      if (host.valkyrieAvailable[zombie.row]) {
        host.valkyrieAvailable[zombie.row] = false
        host.valkyries.push(
          new Valkyrie(
            host.grid.startX - 35,
            (zombie.row + 0.5) * host.grid.cellHeight - 37.5,
            zombie.row,
            host.realm,
            host.city,
          ),
        )
        host.odinCommandTimer = 1350
        host.triggerScreenShake(300, 6)
        SoundManager.getInstance().playWave()
      } else if (zombie.x < host.grid.startX - 70 && host.gameState === 'playing') {
        host.gameState = 'defeat'
        host.triggerScreenShake(1000, 15)
        SoundManager.getInstance().playDefeat()
      }
    }

    for (const valk of host.valkyries) {
      if (
        zombie.row === valk.row &&
        zombie.x < valk.x + valk.width &&
        zombie.x + zombie.width > valk.x
      ) {
        zombie.takeDamage(1000)
        const zx = zombie.x + zombie.width / 2
        const zy = zombie.y + zombie.height / 2
        if (isWaterway) {
          host.addFloatingText(zx, zombie.y - 10, '-1000 🌊', '#2dd4bf', true)
          host.particles.emit(zombie.x, zy, '#2dd4bf', 12, 5, 4, 300)
          host.particles.emit(zombie.x, zy, '#e0f2fe', 8, 3, 2, 200)
        } else if (isForge) {
          host.addFloatingText(zx, zombie.y - 10, '-1000 🔥', '#ff8c00', true)
          host.particles.emit(zombie.x, zy, '#ff3d00', 10, 5, 4, 300)
        } else {
          host.addFloatingText(zx, zombie.y - 10, '-1000 ⚡', '#ffd54f', true)
          host.particles.emit(zombie.x, zy, '#ffb300', 10, 5, 4, 300)
        }
      }
    }

    const isEating = evaluateAttackerLaneDefenders(host, zombie, deltaTime)
    if (!zombie.markedForDeletion) {
      zombie.isEating = isEating
      if (!isEating) {
        zombie.attackTimer = Math.min(zombie.attackTimer, zombie.getEffectiveAttackRate() * 0.4)
      }
    }
  }
}
