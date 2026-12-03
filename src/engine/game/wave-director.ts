import {
  getDefaultStartingCurrency,
  getDifficultyProfile,
  getInfiniteResourcesForLevel,
  getStartingCurrencyForLevel,
} from '@/config'
import type { Attacker } from '@/entities/Attacker'
import { SunFlower } from '@/units/defenders'

import type {
  EnemyUnitKind,
  IncomingLaneWarning,
  ResourceAssessment,
  WaveDirectorContext,
  WaveKind,
  WaveSpec,
} from './types'

export function getWinterOnsetWave(level: number): number {
  const profile = getDifficultyProfile()
  const clampedLevel = Math.max(1, Math.min(10, level))
  return Math.min(8, 5 + Math.floor(clampedLevel / 3)) + profile.winterOnsetWaveOffset
}

export function evaluateWinterDepthCurve(scaledWave: number): number {
  if (scaledWave <= 1) {
    return 0
  }
  if (scaledWave <= 2) {
    return (scaledWave - 1) * 0.25
  }
  if (scaledWave <= 3) {
    return 0.25 + (scaledWave - 2) * 0.3
  }
  if (scaledWave <= 4) {
    return 0.55 + (scaledWave - 3) * 0.4
  }
  return 0.95 + (scaledWave - 4) * 0.72 + Math.pow(scaledWave - 4, 1.58) * 0.3
}

export function getResourceAssessment(
  ctx: WaveDirectorContext,
  forWave?: number,
): ResourceAssessment {
  const profile = getDifficultyProfile()
  const wave = Math.max(1, forWave ?? Math.max(1, ctx.currentWave))
  const isInfinite = getInfiniteResourcesForLevel(ctx.level)

  let deployedCost = 0
  let producerCount = 0
  for (let i = 0; i < ctx.defenders.length; i++) {
    const d = ctx.defenders[i]
    if (!d.markedForDeletion) {
      deployedCost += d.cost
      if (d instanceof SunFlower) {
        producerCount++
      }
    }
  }

  const defaultStart = getDefaultStartingCurrency(ctx.level)
  const configuredStart = getStartingCurrencyForLevel(ctx.level)
  let effectiveWealth: number
  let resourcePressure: number

  if (isInfinite) {
    effectiveWealth = 9999 + deployedCost + ctx.totalOrdnanceCast * 150
    ctx.peakResourcePower = Math.max(ctx.peakResourcePower, deployedCost)
    const effectiveDeployed = Math.max(deployedCost, ctx.peakResourcePower * 0.85)
    resourcePressure =
      (1.45 + effectiveDeployed / 1050 + ctx.ordnanceHeat * 0.45 + ctx.totalOrdnanceCast * 0.14) *
      profile.resourcePressureScale
  } else {
    const liveWealth = ctx.sun + deployedCost + producerCount * 95 + ctx.totalOrdnanceCast * 75
    ctx.peakResourcePower = Math.max(ctx.peakResourcePower, liveWealth)
    effectiveWealth = Math.max(liveWealth, ctx.peakResourcePower * 0.85, configuredStart)
    const expectedWealth = defaultStart + (wave - 1) * 145
    if (effectiveWealth >= expectedWealth) {
      const surplus = (effectiveWealth - expectedWealth) / Math.max(200, defaultStart * 1.3)
      resourcePressure =
        (Math.pow(surplus, 0.78) * 0.85 + ctx.ordnanceHeat * 0.32) * profile.resourcePressureScale
    } else {
      const deficitRatio = (expectedWealth - effectiveWealth) / Math.max(200, expectedWealth)
      resourcePressure =
        -Math.min(0.25, deficitRatio * 0.3) +
        ctx.ordnanceHeat * 0.25 * profile.resourcePressureScale
    }
  }

  const scaledWave = 1 + (wave - 1) * profile.winterRampSpeed
  let winterDepth = evaluateWinterDepthCurve(scaledWave)

  if (isInfinite || resourcePressure >= 2.2) {
    winterDepth += (wave - 1) * (isInfinite ? 0.55 : 0.26) * profile.winterRampSpeed
  }

  const posPressure = Math.max(0, resourcePressure)
  const empowerment =
    (posPressure * 0.48 +
      winterDepth * 0.56 +
      Math.max(0, winterDepth - 1.4) * posPressure * 0.22) *
    profile.empowermentScale

  return {
    isInfinite,
    deployedCost,
    producerCount,
    effectiveWealth,
    resourcePressure,
    winterDepth,
    empowerment,
  }
}

export function computeOrdnanceDamage(ctx: WaveDirectorContext, baseDamage: number): number {
  const profile = getDifficultyProfile()
  const assessment = getResourceAssessment(ctx)
  const dampen =
    1 +
    (ctx.ordnanceHeat * 0.55 + Math.max(0, assessment.winterDepth - 1.2) * 0.28) *
      profile.ordnanceDampenScale
  return Math.max(45, Math.round(baseDamage / dampen))
}

export function getInitialSpawnGraceMs(level: number, sun: number): number {
  const profile = getDifficultyProfile()
  const isInf = getInfiniteResourcesForLevel(level)
  if (isInf) {
    return Math.round(14000 * profile.graceMultiplier)
  }
  const baseGrace = Math.max(25000, 32000 - (level - 1) * 750)
  const defaultStart = getDefaultStartingCurrency(level)
  const actualStart = Math.max(sun, getStartingCurrencyForLevel(level))
  if (actualStart > defaultStart * 1.25) {
    const wealthRatio = actualStart / Math.max(100, defaultStart)
    const adjusted = Math.max(15000, Math.round(baseGrace / (1 + (wealthRatio - 1) * 0.22)))
    return Math.round(adjusted * profile.graceMultiplier)
  }
  return Math.round(baseGrace * profile.graceMultiplier)
}

export function generateWaveSpec(ctx: WaveDirectorContext, waveNumber: number): WaveSpec {
  const profile = getDifficultyProfile()
  const clampedLevel = Math.max(1, Math.min(10, ctx.level))
  const onsetWave = getWinterOnsetWave(ctx.level)
  const assessment = getResourceAssessment(ctx, waveNumber)
  const stepGrowth = 3 + Math.floor(clampedLevel / 4)

  let baseline = 3 + Math.ceil(clampedLevel * 0.8)
  if (waveNumber === 2) {
    baseline += Math.max(2, stepGrowth - 1)
  } else if (waveNumber > 2) {
    baseline += (waveNumber - 1) * stepGrowth + Math.max(0, waveNumber - 4) * 3
  }

  let kind: WaveKind = 'standard'
  if (waveNumber > onsetWave) {
    kind = (waveNumber - onsetWave) % 2 === 1 ? 'final' : 'major'
  } else if (waveNumber === onsetWave) {
    kind = 'major'
  } else if (
    waveNumber >= profile.earlyMajorMinWave &&
    (assessment.isInfinite || assessment.resourcePressure >= 2.6) &&
    waveNumber % 2 === 1
  ) {
    kind = 'major'
  }

  const resourceCountMult = 1 + Math.min(2.35, Math.max(-0.18, assessment.resourcePressure * 0.27))
  const kindMult = kind === 'final' ? 1.32 : kind === 'major' ? 1.18 : 1.0
  const count = Math.min(
    96,
    Math.max(3, Math.round(baseline * resourceCountMult * kindMult * profile.waveCountScale)),
  )

  return { waveNumber, count, kind }
}

export function computeSalvoSize(ctx: WaveDirectorContext, spec: WaveSpec): number {
  const profile = getDifficultyProfile()
  const assessment = getResourceAssessment(ctx, spec.waveNumber)
  const extraPressure = assessment.resourcePressure >= 3.2 || assessment.winterDepth >= 3.0 ? 1 : 0
  const cap = profile.maxSalvoSize
  if (spec.kind === 'final') {
    return Math.min(cap, 3 + Math.floor(Math.random() * 3) + extraPressure)
  }
  if (spec.kind === 'major') {
    return Math.min(cap, 3 + Math.floor(Math.random() * 2) + extraPressure)
  }
  if (
    cap <= 3 &&
    spec.waveNumber <= 2 &&
    !assessment.isInfinite &&
    assessment.resourcePressure < 1.0
  ) {
    return spec.count >= 6 && Math.random() > 0.5 ? 2 : 1
  }
  if (spec.waveNumber === 1 && !assessment.isInfinite && assessment.resourcePressure < 1.0) {
    return Math.min(cap, spec.count >= 8 && Math.random() > 0.5 ? 3 : 2)
  }
  return Math.min(cap, 2 + extraPressure + (spec.count >= 12 && Math.random() > 0.4 ? 1 : 0))
}

export function computeIntraSalvoGapMs(ctx: WaveDirectorContext, spec: WaveSpec): number {
  const profile = getDifficultyProfile()
  const assessment = getResourceAssessment(ctx, spec.waveNumber)
  const haste = 1 + Math.min(0.85, assessment.empowerment * 0.08)
  if (spec.kind === 'final') {
    return ((280 + Math.random() * 320) / haste) * profile.spawnGapMultiplier
  }
  if (spec.kind === 'major') {
    return ((340 + Math.random() * 380) / haste) * profile.spawnGapMultiplier
  }
  return ((440 + Math.random() * 440) / haste) * profile.spawnGapMultiplier
}

export function computeInterSalvoGapMs(ctx: WaveDirectorContext, spec: WaveSpec): number {
  const profile = getDifficultyProfile()
  const assessment = getResourceAssessment(ctx, spec.waveNumber)
  const haste = 1 + Math.min(1.4, assessment.empowerment * 0.12)
  const gapMult = profile.spawnGapMultiplier
  if (spec.kind === 'final') {
    return Math.max(780, (2050 + Math.random() * 600) / haste) * gapMult
  }
  if (spec.kind === 'major') {
    return Math.max(900, (2450 + Math.random() * 700) / haste) * gapMult
  }
  if (spec.waveNumber === 1) {
    return Math.max(1500, (4300 + Math.random() * 850) / haste) * gapMult
  }
  if (spec.waveNumber === 2) {
    return Math.max(1350, (3800 + Math.random() * 800) / haste) * gapMult
  }
  const base = Math.max(2400, 3500 - spec.waveNumber * 120)
  return Math.max(1050, (base + Math.random() * 700) / haste) * gapMult
}

export function computeInterWaveDelayMs(ctx: WaveDirectorContext, completedWave: number): number {
  const profile = getDifficultyProfile()
  const assessment = getResourceAssessment(ctx, completedWave + 1)
  const onsetWave = getWinterOnsetWave(ctx.level)
  const compress = 1 + Math.min(1.6, Math.max(0, assessment.empowerment - 0.5) * 0.16)
  const mult = profile.interWaveMultiplier
  if (completedWave >= onsetWave) {
    return Math.round(Math.max(13000, Math.round(34000 / compress)) * mult)
  }
  if (completedWave === 1) {
    return Math.round(Math.max(18000, Math.round(42000 / compress)) * mult)
  }
  if (completedWave === 2) {
    return Math.round(Math.max(17000, Math.round(40000 / compress)) * mult)
  }
  const base = Math.max(33000, 39000 - (ctx.level - 1) * 400)
  return Math.round(Math.max(15000, Math.round(base / compress)) * mult)
}

export function computeStragglerDelayMs(ctx: WaveDirectorContext, completedWave: number): number {
  const profile = getDifficultyProfile()
  const assessment = getResourceAssessment(ctx, completedWave + 1)
  const compress = 1 + Math.min(1.5, Math.max(0, assessment.empowerment - 0.5) * 0.18)
  return Math.round(Math.max(9000, Math.round(23000 / compress)) * profile.interWaveMultiplier)
}

export function computePostClearDelayMs(ctx: WaveDirectorContext, completedWave: number): number {
  const profile = getDifficultyProfile()
  const assessment = getResourceAssessment(ctx, completedWave + 1)
  const onsetWave = getWinterOnsetWave(ctx.level)
  const compress = 1 + Math.min(1.8, Math.max(0, assessment.empowerment - 0.4) * 0.2)
  const mult = profile.interWaveMultiplier
  if (completedWave >= onsetWave) {
    return Math.round(Math.max(4500, Math.round(11500 / compress)) * mult)
  }
  if (completedWave <= 2) {
    return Math.round(Math.max(7000, Math.round(14500 / compress)) * mult)
  }
  return Math.round(Math.max(5500, Math.round(12500 / compress)) * mult)
}

export function isHeavyEnemyKind(kind: EnemyUnitKind): boolean {
  return (
    kind === 'buckethead' ||
    kind === 'troll' ||
    kind === 'shieldbearer' ||
    kind === 'flame_drake' ||
    kind === 'draugr_jarl' ||
    kind === 'frost_giant' ||
    kind === 'magma_juggernaut'
  )
}

export function pickSpawnRowsForWave(
  count: number,
  rowCount: number,
  lastSpawnRow: number,
): { rows: number[]; lastRow: number } {
  const numRows = Math.max(1, rowCount)
  const chosen: number[] = []
  let prevRow = lastSpawnRow

  while (chosen.length < count) {
    const bag: number[] = []
    for (let r = 0; r < numRows; r++) {
      bag.push(r)
    }
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = bag[i]
      bag[i] = bag[j]
      bag[j] = tmp
    }
    if (numRows > 1 && bag[0] === prevRow) {
      const swapIdx = 1 + Math.floor(Math.random() * (numRows - 1))
      const tmp = bag[0]
      bag[0] = bag[swapIdx]
      bag[swapIdx] = tmp
    }
    for (let i = 0; i < bag.length && chosen.length < count; i++) {
      chosen.push(bag[i])
      prevRow = bag[i]
    }
  }

  return {
    rows: chosen,
    lastRow: chosen.length > 0 ? chosen[chosen.length - 1] : lastSpawnRow,
  }
}

export function resolveDynamicEnemyKind(
  baseKind: EnemyUnitKind,
  assessment: ResourceAssessment,
): EnemyUnitKind {
  const e = assessment.empowerment
  if (e < 1.8) {
    return baseKind
  }
  const isLight = baseKind === 'basic' || baseKind === 'small_troll' || baseKind === 'conehead'
  if (!isLight) {
    return baseKind
  }

  const promoteChance = Math.min(0.92, (e - 1.5) * 0.24)
  if (Math.random() > promoteChance) {
    return baseKind
  }

  const r = Math.random()
  if (e >= 4.2) {
    if (r > 0.76) {
      return 'frost_giant'
    }
    if (r > 0.54) {
      return 'magma_juggernaut'
    }
    if (r > 0.34) {
      return 'flame_drake'
    }
    if (r > 0.16) {
      return 'draugr_jarl'
    }
    return 'troll'
  }
  if (r > 0.75) {
    return 'draugr_jarl'
  }
  if (r > 0.5) {
    return 'flame_drake'
  }
  if (r > 0.25) {
    return 'buckethead'
  }
  return 'shieldbearer'
}

export function applyFimbulwinterScaling(attacker: Attacker, assessment: ResourceAssessment): void {
  const profile = getDifficultyProfile()
  const e = Math.max(0, assessment.empowerment)
  const hasBaseScale =
    profile.enemyHpMult !== 1 || profile.enemyDamageMult !== 1 || profile.enemySpeedMult !== 1
  if (e <= 0.05 && !hasBaseScale) {
    return
  }

  const empowerActive = e > 0.05
  const hpMult =
    profile.enemyHpMult *
    (empowerActive ? 1 + e * 0.55 + Math.pow(Math.max(0, e - 1.15), 1.75) * 0.4 : 1)
  const dmgMult =
    profile.enemyDamageMult *
    (empowerActive ? 1 + e * 0.36 + Math.pow(Math.max(0, e - 1.4), 1.45) * 0.34 : 1)
  const speedMult = profile.enemySpeedMult * (empowerActive ? 1 + Math.min(1.4, e * 0.095) : 1)
  const rateDiv = empowerActive ? 1 + Math.min(0.9, e * 0.085) : 1

  attacker.maxHealth = Math.max(10, Math.round(attacker.maxHealth * hpMult))
  attacker.health = attacker.maxHealth
  attacker.trailHealth = attacker.maxHealth
  if (attacker.armorThreshold > 0) {
    attacker.armorThreshold = Math.max(1, Math.round(attacker.armorThreshold * hpMult))
  }

  attacker.damage = Math.max(1, Math.round(attacker.damage * dmgMult))
  attacker.speed = attacker.speed * speedMult
  if (empowerActive) {
    attacker.attackRate = Math.max(460, Math.round(attacker.attackRate / rateDiv))
    attacker.frostResistance = Math.min(0.95, attacker.frostResistance + e * 0.1)
    attacker.stunResistance = Math.min(0.95, attacker.stunResistance + e * 0.11)
    attacker.winterTier = e >= 5.5 ? 3 : e >= 2.6 ? 2 : e >= 1.1 ? 1 : 0
  }
}

export function addIncomingLaneWarning(
  warnings: IncomingLaneWarning[],
  row: number,
  durationMs: number,
  isHeavy: boolean,
): void {
  const existing = warnings.find((w) => w.row === row)
  if (existing) {
    existing.timer = Math.max(existing.timer, durationMs)
    existing.maxTimer = Math.max(existing.maxTimer, durationMs)
    existing.isHeavy = existing.isHeavy || isHeavy
    return
  }
  warnings.push({
    row,
    timer: durationMs,
    maxTimer: durationMs,
    isHeavy,
  })
}
