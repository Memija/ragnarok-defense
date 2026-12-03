import { getInfiniteResourcesForLevel } from '@/config'
import { getRealmCurrency } from '@/data'
import { SoundManager } from '@/engine/audio'
import type { Attacker } from '@/entities/Attacker'
import type { BattleContext, FloatingText } from '@/types'

import type { CombatHost } from './combat-system'
import { checkCombatCollisions, updateRowBuckets } from './combat-system'
import {
  createDefenderForSlot,
  spawnDeathEffectsForAttacker,
  updateDebrisAndDying,
} from './death-effects'
import type {
  IncomingLaneWarning,
  QueuedWaveSpawn,
  ResourceAssessment,
  WaveSpec,
  WeatherParticle,
} from './types'
import {
  addIncomingLaneWarning,
  applyFimbulwinterScaling,
  computeInterSalvoGapMs,
  computeInterWaveDelayMs,
  computeIntraSalvoGapMs,
  computePostClearDelayMs,
  computeSalvoSize,
  computeStragglerDelayMs,
  generateWaveSpec,
  getInitialSpawnGraceMs,
  getResourceAssessment,
  isHeavyEnemyKind,
  pickSpawnRowsForWave,
  resolveDynamicEnemyKind,
} from './wave-director'
import { instantiateEnemyUnit, pickEnemyUnitForWave } from './wave-roster'
import { stepWeatherParticles } from './weather'

export interface BattleLoopHost extends CombatHost, BattleContext {
  readonly level: number
  sun: number
  ordnanceHeat: number
  totalOrdnanceCast: number
  peakResourcePower: number
  wavePlan: WaveSpec[]
  currentWaveSpec: WaveSpec | null
  currentWave: number
  pendingWaveSpawns: QueuedWaveSpawn[]
  nextSpawnTimer: number
  interWaveTimer: number
  interWaveDuration: number
  lastSpawnRow: number
  laneWarnings: IncomingLaneWarning[]
  spawnGraceTimer: number
  zombiesSpawned: number
  realmEntranceTimer: number
  waveBannerTimer: number
  ambientCurrencyTimer: number
  ambientCurrencyInterval: number
  weatherParticles: WeatherParticle[]
  floatingTexts: FloatingText[]
  floatingTextPool: FloatingText[]
  announceWave(spec: WaveSpec): void
  updateUI(): void
  deselectUnit(): void
  handleEnemyArmorBreak(zombie: Attacker): void
}

export function startNextBattleWave(host: BattleLoopHost): void {
  const spec = generateWaveSpec(host, host.currentWave + 1)
  host.currentWave = spec.waveNumber
  host.currentWaveSpec = spec
  host.wavePlan.push(spec)
  host.announceWave(spec)

  const { rows, lastRow } = pickSpawnRowsForWave(
    spec.count,
    host.grid ? host.grid.rows : 5,
    host.lastSpawnRow,
  )
  host.lastSpawnRow = lastRow

  const leadInMs = spec.kind === 'major' || spec.kind === 'final' ? 3000 : 2400
  host.pendingWaveSpawns = []

  let remainingInSalvo = computeSalvoSize(host, spec)
  for (let i = 0; i < spec.count; i++) {
    const unitKind = pickEnemyUnitForWave(host, spec, i)
    let delayMs: number
    if (i === 0) {
      delayMs = leadInMs
      remainingInSalvo--
    } else if (remainingInSalvo > 0) {
      delayMs = computeIntraSalvoGapMs(host, spec)
      remainingInSalvo--
    } else {
      delayMs = computeInterSalvoGapMs(host, spec)
      remainingInSalvo = computeSalvoSize(host, spec) - 1
    }
    host.pendingWaveSpawns.push({ row: rows[i], unitKind, delayMs, warned: false })
  }

  if (host.pendingWaveSpawns.length > 0) {
    host.nextSpawnTimer = host.pendingWaveSpawns[0].delayMs
  }
}

function spawnQueuedBattleEnemy(host: BattleLoopHost, spawn: QueuedWaveSpawn): void {
  host.zombiesSpawned++
  const assessment: ResourceAssessment = getResourceAssessment(host)
  const unitKind = resolveDynamicEnemyKind(spawn.unitKind, assessment)
  if (isHeavyEnemyKind(unitKind)) {
    const existingWarn = host.laneWarnings.find((w) => w.row === spawn.row)
    if (existingWarn) {
      existingWarn.isHeavy = true
    }
  }

  const laneJitterY = (Math.random() - 0.5) * 8
  const spawnY = (spawn.row + 0.5) * host.grid.cellHeight - 45 + laneJitterY
  const spawnX = host.width + 10 + Math.random() * 18
  const spawned = instantiateEnemyUnit(unitKind, spawnX, spawnY, spawn.row)
  applyFimbulwinterScaling(spawned, assessment)
  host.attackers.push(spawned)
}

export function stepBattleWaveDirector(host: BattleLoopHost, deltaTime: number): void {
  if (host.spawnGraceTimer > 0) {
    host.spawnGraceTimer -= deltaTime
    if (host.spawnGraceTimer <= 0) {
      host.spawnGraceTimer = 0
      startNextBattleWave(host)
    }
    return
  }

  if (host.pendingWaveSpawns.length > 0) {
    host.nextSpawnTimer -= deltaTime
    let timeUntilSpawn = host.nextSpawnTimer
    for (let i = 0; i < host.pendingWaveSpawns.length; i++) {
      if (i > 0) {
        timeUntilSpawn += host.pendingWaveSpawns[i].delayMs
      }
      if (timeUntilSpawn > 1900) {
        break
      }
      const upcoming = host.pendingWaveSpawns[i]
      if (!upcoming.warned) {
        upcoming.warned = true
        addIncomingLaneWarning(
          host.laneWarnings,
          upcoming.row,
          Math.max(950, timeUntilSpawn + 350),
          isHeavyEnemyKind(upcoming.unitKind),
        )
      }
    }
    while (host.pendingWaveSpawns.length > 0 && host.nextSpawnTimer <= 0) {
      const ready = host.pendingWaveSpawns.shift()!
      spawnQueuedBattleEnemy(host, ready)
      if (host.pendingWaveSpawns.length > 0) {
        host.nextSpawnTimer += host.pendingWaveSpawns[0].delayMs
      } else {
        host.interWaveDuration = computeInterWaveDelayMs(host, host.currentWave)
        host.interWaveTimer = host.interWaveDuration
      }
    }
    return
  }

  if (host.attackers.length === 0) {
    host.interWaveTimer = Math.min(
      host.interWaveTimer,
      computePostClearDelayMs(host, host.currentWave),
    )
  } else {
    const completedSpec = host.currentWaveSpec
    const stragglerCap = completedSpec ? Math.max(1, Math.floor(completedSpec.count * 0.15)) : 1
    const elapsedInterWave = host.interWaveDuration - host.interWaveTimer
    if (elapsedInterWave >= 16000 && host.attackers.length <= stragglerCap) {
      host.interWaveTimer = Math.min(
        host.interWaveTimer,
        computeStragglerDelayMs(host, host.currentWave),
      )
    }
  }
  host.interWaveTimer -= deltaTime
  if (host.interWaveTimer <= 0) {
    host.interWaveTimer = 0
    startNextBattleWave(host)
  }
}

export function placeBattleUnit(
  host: BattleLoopHost,
  row: number,
  col: number,
  unitType: string,
): void {
  const occupantIndex = host.defenders.findIndex((d) => d.row === row && d.col === col)
  const isOccupied = occupantIndex !== -1

  if (unitType === 'shovel') {
    if (isOccupied) {
      const d = host.defenders[occupantIndex]
      host.particles.emit(d.x + d.width / 2, d.y + d.height / 2, '#795548', 20, 5, 4, 300)
      host.defenders.splice(occupantIndex, 1)
      SoundManager.getInstance().playExplosion()
      host.deselectUnit()
    }
    return
  }
  if (isOccupied) {
    return
  }

  const x = host.grid.startX + col * host.grid.cellWidth + (host.grid.cellWidth - 60) / 2
  const y = row * host.grid.cellHeight + (host.grid.cellHeight - 80) / 2
  const isInf = getInfiniteResourcesForLevel(host.level)

  if (unitType === 'jalapeno' && (isInf || host.sun >= 125)) {
    if (!isInf) {
      host.sun -= 125
    }
    host.updateUI()
    host.triggerScreenShake(450, 12)
    SoundManager.getInstance().playExplosion()
    const dragonDamage = host.computeOrdnanceDamage(1000)
    host.registerOrdnanceCast(1.15)
    const isDampened = dragonDamage < 650
    const rowAttackers = host.attackersByRow[row]
    if (rowAttackers) {
      for (let zi = 0; zi < rowAttackers.length; zi++) {
        const z = rowAttackers[zi]
        z.takeDamage(dragonDamage)
        host.handleEnemyArmorBreak(z)
        host.addFloatingText(
          z.x + z.width / 2,
          z.y,
          isDampened ? `-${dragonDamage} ❄️` : `-${dragonDamage} 🔥`,
          isDampened ? '#7dd3fc' : '#ff5722',
          true,
        )
      }
    }
    for (let i = 0; i < host.width; i += 40) {
      host.particles.emit(i, y + 20, '#ff5722', 15, 6, 5, 500)
      host.particles.emit(i, y + 20, '#ffeb3b', 10, 4, 3, 400)
    }
    host.deselectUnit()
    return
  }

  const unit = createDefenderForSlot({
    unitType,
    x,
    y,
    row,
    col,
    realm: host.realm,
    sun: host.sun,
    isInfinite: isInf,
  })
  if (unit) {
    host.defenders.push(unit)
    if (!isInf) {
      host.sun -= unit.cost
    }
    host.updateUI()
    SoundManager.getInstance().playPlant()
    host.particles.emit(x + 30, y + 40, '#ffd54f', 15, 4, 3, 400)
    host.deselectUnit()
  }
}

export function stepBattleSimulation(host: BattleLoopHost, deltaTime: number): void {
  if (host.realmEntranceTimer > 0) {
    host.realmEntranceTimer = Math.max(0, host.realmEntranceTimer - deltaTime / 1000)
  }
  if (host.waveBannerTimer > 0) {
    host.waveBannerTimer = Math.max(0, host.waveBannerTimer - deltaTime / 1000)
  }
  if (host.shakeTimer > 0) {
    host.shakeTimer = Math.max(0, host.shakeTimer - deltaTime)
  }
  if (host.odinCommandTimer > 0) {
    host.odinCommandTimer -= deltaTime
  }

  const dtScale = deltaTime / 16.667
  for (let i = host.floatingTexts.length - 1; i >= 0; i--) {
    const ft = host.floatingTexts[i]
    ft.life += deltaTime
    ft.y += ft.vy * dtScale
    ft.alpha = Math.max(0, 1 - ft.life / ft.maxLife)
    if (ft.life >= ft.maxLife) {
      const last = host.floatingTexts.pop()
      if (i < host.floatingTexts.length && last) {
        host.floatingTexts[i] = last
      }
      host.floatingTextPool.push(ft)
    }
  }

  stepWeatherParticles(
    host.weatherParticles,
    { width: host.width, height: host.height, realm: host.realm, city: host.city },
    dtScale,
  )

  for (let i = host.laneWarnings.length - 1; i >= 0; i--) {
    host.laneWarnings[i].timer -= deltaTime
    if (host.laneWarnings[i].timer <= 0) {
      host.laneWarnings.splice(i, 1)
    }
  }

  if (host.gameState === 'playing') {
    if (host.ordnanceHeat > 0) {
      host.ordnanceHeat = Math.max(0, host.ordnanceHeat - deltaTime * 0.00004)
    }
    if (host.realmEntranceTimer <= 0) {
      if (!getInfiniteResourcesForLevel(host.level)) {
        host.ambientCurrencyTimer += deltaTime
        if (host.ambientCurrencyTimer >= host.ambientCurrencyInterval) {
          host.ambientCurrencyTimer -= host.ambientCurrencyInterval
          host.sun += 25
          host.updateUI()
          const currency = getRealmCurrency(host.realm)
          const dropX =
            host.grid.startX +
            (0.15 + Math.random() * 0.55) * Math.max(120, host.width - host.grid.startX)
          const dropY = Math.max(48, host.height * 0.16 + Math.random() * (host.height * 0.25))
          host.addFloatingText(dropX, dropY, `+25 ${currency.symbol}`, currency.color, true)
          host.particles.emit(dropX, dropY, currency.particleColor, 12, 3.5, 2.5, 380)
          SoundManager.getInstance().playSun()
        }
      }
      stepBattleWaveDirector(host, deltaTime)
    }
  }

  updateRowBuckets(host)
  for (let i = 0; i < host.defenders.length; i++) {
    host.defenders[i].update(deltaTime, host)
  }
  for (let i = 0; i < host.attackers.length; i++) {
    host.attackers[i].update(deltaTime, host)
  }
  for (let i = 0; i < host.projectiles.length; i++) {
    host.projectiles[i].update(deltaTime, host)
  }
  for (let i = 0; i < host.valkyries.length; i++) {
    host.valkyries[i].update(deltaTime, host)
  }
  host.particles.update(deltaTime)
  updateDebrisAndDying(host, deltaTime)
  checkCombatCollisions(host, deltaTime)
  pruneDeletedBattleEntities(host)
}

export function pruneDeletedBattleEntities(host: BattleLoopHost): void {
  let writeDef = 0
  for (let i = 0; i < host.defenders.length; i++) {
    const d = host.defenders[i]
    if (d.markedForDeletion) {
      host.particles.emit(d.x + d.width * 0.5, d.y + d.height * 0.5, '#4caf50', 20, 5, 4, 400)
    } else {
      host.defenders[writeDef++] = d
    }
  }
  host.defenders.length = writeDef

  let writeAtt = 0
  for (let i = 0; i < host.attackers.length; i++) {
    const a = host.attackers[i]
    if (!a.markedForDeletion) {
      host.attackers[writeAtt++] = a
      continue
    }
    host.zombiesKilled++
    spawnDeathEffectsForAttacker(host, a)
  }
  host.attackers.length = writeAtt

  let writeProj = 0
  for (let i = 0; i < host.projectiles.length; i++) {
    if (!host.projectiles[i].markedForDeletion) {
      host.projectiles[writeProj++] = host.projectiles[i]
    }
  }
  host.projectiles.length = writeProj

  let writeValk = 0
  for (let i = 0; i < host.valkyries.length; i++) {
    if (!host.valkyries[i].markedForDeletion) {
      host.valkyries[writeValk++] = host.valkyries[i]
    }
  }
  host.valkyries.length = writeValk
}

export function resetWaveDirectorState(
  host: BattleLoopHost & { activeBannerWaveSpec: WaveSpec | null; waveAnnounced: boolean },
): void {
  host.wavePlan = []
  host.currentWaveSpec = null
  host.currentWave = 0
  host.pendingWaveSpawns = []
  host.nextSpawnTimer = 0
  host.interWaveTimer = 0
  host.interWaveDuration = 0
  host.lastSpawnRow = -1
  host.laneWarnings = []
  host.waveBannerTimer = 0
  host.activeBannerWaveSpec = null
  host.waveAnnounced = false
  host.zombiesSpawned = 0
  host.ordnanceHeat = 0
  host.totalOrdnanceCast = 0
  host.peakResourcePower = 0
  host.spawnGraceTimer = getInitialSpawnGraceMs(host.level, host.sun)
}
