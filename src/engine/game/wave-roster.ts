import { getDifficultyProfile } from '@/config'
import type { Attacker } from '@/entities/Attacker'
import {
  BasicZombie,
  BerserkerDraugr,
  BucketheadZombie,
  ConeheadZombie,
  DraugrJarl,
  FenrirRaider,
  FlameDrake,
  JotunnFrostbreaker,
  MagmaJuggernaut,
  ShieldwallDraugr,
  SmallTroll,
  Troll,
} from '@/units/attackers'

import type { EnemyUnitKind, ResourceAssessment, WaveDirectorContext, WaveSpec } from './types'
import { getResourceAssessment, getWinterOnsetWave } from './wave-director'

interface RosterRollParams {
  spec: WaveSpec
  spawnIndex: number
  effectiveWave: number
  effectiveStage: number
  isLateClimax: boolean
  spawnRatio: number
  rand: number
  assessment: ResourceAssessment
}

function pickFrostRealmEnemy(p: RosterRollParams): EnemyUnitKind {
  const { spec, spawnIndex, effectiveWave, effectiveStage, isLateClimax, spawnRatio, rand } = p
  const { count, kind } = spec

  if (effectiveWave <= 2) {
    return 'small_troll'
  }
  if (effectiveWave === 3 && !isLateClimax) {
    if (spawnRatio >= 0.65 && rand > 0.35) {
      return rand > 0.62 ? 'fenrir_wolf' : 'conehead'
    }
    return 'small_troll'
  }
  if (!isLateClimax) {
    if (kind === 'major' && spawnIndex === Math.floor(count / 2)) {
      if (effectiveStage >= 4) {
        return 'frost_giant'
      }
      if (effectiveStage >= 3) {
        return 'troll'
      }
      return 'shieldbearer'
    }
    if (spawnRatio >= 0.72 && rand > 0.45) {
      if (effectiveStage >= 3 && rand > 0.62) {
        return 'frost_giant'
      }
      return rand > 0.45 ? 'troll' : 'draugr_jarl'
    }
    if (effectiveStage >= 3 || kind === 'major') {
      if (effectiveStage >= 3 && rand > 0.86) {
        return 'draugr_jarl'
      }
      if (rand > 0.72) {
        return 'shieldbearer'
      }
      if (rand > 0.55) {
        return 'berserker'
      }
      if (rand > 0.36) {
        return 'fenrir_wolf'
      }
      if (rand > 0.2) {
        return 'conehead'
      }
      return 'small_troll'
    }
    if (rand > 0.66) {
      return 'fenrir_wolf'
    }
    if (rand > 0.36) {
      return 'conehead'
    }
    return 'small_troll'
  }
  if (spawnIndex === Math.floor(count / 2)) {
    return effectiveStage >= 4 ? 'frost_giant' : 'troll'
  }
  if (rand > 0.78) {
    return 'frost_giant'
  }
  if (rand > 0.62) {
    return 'troll'
  }
  if (rand > 0.48) {
    return 'draugr_jarl'
  }
  if (effectiveStage >= 5 && rand > 0.36) {
    return 'flame_drake'
  }
  if (rand > 0.25) {
    return 'shieldbearer'
  }
  if (rand > 0.14) {
    return 'berserker'
  }
  return 'fenrir_wolf'
}

function pickFireRealmEnemy(p: RosterRollParams): EnemyUnitKind {
  const { spec, spawnIndex, effectiveWave, effectiveStage, isLateClimax, spawnRatio, rand } = p
  const { count, kind } = spec

  if (effectiveWave <= 2) {
    return 'basic'
  }
  if (effectiveWave === 3 && !isLateClimax) {
    return spawnRatio >= 0.65 && rand > 0.4 ? 'fenrir_wolf' : 'basic'
  }
  if (!isLateClimax) {
    if (kind === 'major' && spawnIndex === Math.floor(count / 2)) {
      return effectiveStage >= 3 ? 'magma_juggernaut' : 'flame_drake'
    }
    if (effectiveStage >= 3 && spawnRatio >= 0.75 && rand > 0.58) {
      return 'magma_juggernaut'
    }
    if (spawnRatio >= 0.48 && rand > 0.55) {
      return rand > 0.75 ? 'draugr_jarl' : 'flame_drake'
    }
    if (rand > 0.68) {
      return 'berserker'
    }
    if (rand > 0.5) {
      return 'shieldbearer'
    }
    if (rand > 0.3) {
      return 'fenrir_wolf'
    }
    return 'basic'
  }
  if (spawnIndex === Math.floor(count / 2)) {
    return 'magma_juggernaut'
  }
  if (rand > 0.78) {
    return 'magma_juggernaut'
  }
  if (rand > 0.64) {
    return 'frost_giant'
  }
  if (rand > 0.44) {
    return 'flame_drake'
  }
  if (rand > 0.3) {
    return 'draugr_jarl'
  }
  if (rand > 0.18) {
    return 'berserker'
  }
  return 'shieldbearer'
}

function pickStandardEarlyEnemy(p: RosterRollParams): EnemyUnitKind | null {
  const { effectiveWave, effectiveStage, isLateClimax, spawnRatio, rand, assessment } = p
  if (isLateClimax) {
    return null
  }
  if (effectiveWave <= 2) {
    if (assessment.resourcePressure >= 1.2 && spawnRatio >= 0.55) {
      return rand > 0.5 ? 'conehead' : 'fenrir_wolf'
    }
    return 'basic'
  }
  if (effectiveWave === 3) {
    if (spawnRatio >= 0.62) {
      if (effectiveStage >= 2 && rand > 0.58) {
        return 'fenrir_wolf'
      }
      if (effectiveStage >= 3 && rand > 0.45) {
        return 'conehead'
      }
      if (rand > 0.4) {
        return 'small_troll'
      }
    }
    return 'basic'
  }
  if (effectiveWave === 4) {
    if (spawnRatio >= 0.7) {
      if (effectiveStage >= 3 && rand > 0.52) {
        return 'shieldbearer'
      }
      if (effectiveStage >= 2 && rand > 0.34) {
        return 'conehead'
      }
      if (rand > 0.42) {
        return 'fenrir_wolf'
      }
    }
    if (spawnRatio >= 0.48 && rand > 0.52) {
      return rand > 0.5 ? 'berserker' : 'small_troll'
    }
    return 'basic'
  }
  return null
}

function pickStandardMidAndClimaxEnemy(p: RosterRollParams): EnemyUnitKind {
  const { spec, spawnIndex, effectiveStage, isLateClimax, spawnRatio, rand } = p
  const { waveNumber, count, kind } = spec

  if (!isLateClimax) {
    if (kind === 'major' && spawnIndex === Math.floor(count / 2)) {
      if (effectiveStage >= 6) {
        return 'magma_juggernaut'
      }
      if (effectiveStage >= 5) {
        return 'frost_giant'
      }
      if (effectiveStage >= 4) {
        return 'draugr_jarl'
      }
      if (effectiveStage >= 3) {
        return 'shieldbearer'
      }
      return 'conehead'
    }
    if (effectiveStage >= 4 && spawnRatio >= 0.75 && rand > 0.42) {
      if (effectiveStage >= 6 && rand > 0.7) {
        return 'magma_juggernaut'
      }
      if (effectiveStage >= 5 && rand > 0.62) {
        return 'frost_giant'
      }
      if (rand > 0.5) {
        return 'draugr_jarl'
      }
      return effectiveStage >= 5 && rand > 0.45 ? 'flame_drake' : 'troll'
    }
    if (effectiveStage >= 3 && spawnRatio >= 0.45 && rand > 0.7) {
      return rand > 0.65 ? 'draugr_jarl' : 'buckethead'
    }
    if (effectiveStage >= 2 && rand > 0.76) {
      return 'shieldbearer'
    }
    if (effectiveStage >= 2 && rand > 0.62) {
      return 'berserker'
    }
    if (effectiveStage >= 2 && rand > 0.48) {
      return 'conehead'
    }
    if (rand > 0.34) {
      return 'fenrir_wolf'
    }
    if (rand > 0.18) {
      return 'small_troll'
    }
    return 'basic'
  }

  if (spawnIndex === Math.floor(count / 2)) {
    if (effectiveStage >= 6) {
      return waveNumber % 2 === 0 ? 'magma_juggernaut' : 'frost_giant'
    }
    if (effectiveStage >= 4) {
      return kind === 'final' ? 'frost_giant' : 'draugr_jarl'
    }
    return 'troll'
  }

  if (effectiveStage <= 3) {
    if (rand > 0.84) {
      return 'draugr_jarl'
    }
    if (rand > 0.7) {
      return 'troll'
    }
    if (rand > 0.54) {
      return 'buckethead'
    }
    if (rand > 0.38) {
      return 'shieldbearer'
    }
    if (rand > 0.24) {
      return 'berserker'
    }
    if (rand > 0.12) {
      return 'fenrir_wolf'
    }
    return 'conehead'
  }

  const juggCut = Math.max(0.8, 0.91 - (effectiveStage - 5) * 0.02)
  const frostCut = Math.max(0.64, 0.79 - (effectiveStage - 4) * 0.025)
  if (effectiveStage >= 5 && rand > juggCut) {
    return 'magma_juggernaut'
  }
  if (rand > frostCut) {
    return 'frost_giant'
  }
  if (rand > 0.55) {
    return 'draugr_jarl'
  }
  if (rand > 0.4) {
    return 'flame_drake'
  }
  if (rand > 0.29) {
    return 'troll'
  }
  if (rand > 0.19) {
    return 'buckethead'
  }
  if (rand > 0.1) {
    return 'shieldbearer'
  }
  return rand > 0.45 ? 'berserker' : 'fenrir_wolf'
}

export function pickEnemyUnitForWave(
  ctx: WaveDirectorContext,
  spec: WaveSpec,
  spawnIndex: number,
): EnemyUnitKind {
  const profile = getDifficultyProfile()
  const { waveNumber, count, kind } = spec
  const assessment = getResourceAssessment(ctx, waveNumber)
  const onsetWave = getWinterOnsetWave(ctx.level)
  const pacedWave = Math.max(1, Math.round(1 + (waveNumber - 1) * profile.rosterEscalationSpeed))
  const effectiveWave = pacedWave + Math.floor(Math.max(0, assessment.resourcePressure) * 0.85)
  const effectiveStage =
    ctx.level +
    Math.floor(assessment.winterDepth * 1.15) +
    Math.floor(Math.max(0, assessment.resourcePressure) * 0.95)
  const isLateClimax =
    kind === 'final' ||
    waveNumber >= onsetWave ||
    (kind === 'major' && effectiveStage >= 4) ||
    assessment.empowerment >= 2.4
  const spawnRatio = count > 1 ? spawnIndex / (count - 1) : 1
  const rand = Math.random()

  const params: RosterRollParams = {
    spec,
    spawnIndex,
    effectiveWave,
    effectiveStage,
    isLateClimax,
    spawnRatio,
    rand,
    assessment,
  }

  if (ctx.realm === 'jotunheim' || ctx.realm === 'niflheim') {
    return pickFrostRealmEnemy(params)
  }
  if (ctx.realm === 'muspelheim') {
    return pickFireRealmEnemy(params)
  }

  const early = pickStandardEarlyEnemy(params)
  if (early) {
    return early
  }
  return pickStandardMidAndClimaxEnemy(params)
}

export function instantiateEnemyUnit(
  unitKind: EnemyUnitKind,
  spawnX: number,
  spawnY: number,
  row: number,
): Attacker {
  switch (unitKind) {
    case 'magma_juggernaut':
      return new MagmaJuggernaut(spawnX, spawnY, row)
    case 'frost_giant':
      return new JotunnFrostbreaker(spawnX, spawnY, row)
    case 'draugr_jarl':
      return new DraugrJarl(spawnX, spawnY, row)
    case 'troll':
      return new Troll(spawnX, spawnY - 10, row)
    case 'flame_drake':
      return new FlameDrake(spawnX, spawnY, row)
    case 'buckethead':
      return new BucketheadZombie(spawnX, spawnY, row)
    case 'shieldbearer':
      return new ShieldwallDraugr(spawnX, spawnY, row)
    case 'berserker':
      return new BerserkerDraugr(spawnX, spawnY, row)
    case 'conehead':
      return new ConeheadZombie(spawnX, spawnY, row)
    case 'fenrir_wolf':
      return new FenrirRaider(spawnX, spawnY, row)
    case 'small_troll':
      return new SmallTroll(spawnX, spawnY + 5, row)
    case 'basic':
    default:
      return new BasicZombie(spawnX, spawnY, row)
  }
}
