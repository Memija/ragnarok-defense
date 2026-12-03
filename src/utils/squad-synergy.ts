import { getForeignUnitsMode } from '@/config/foreign-units-config'
import { getSlotLimitForLevel } from '@/config/level-config'
import {
  type DefenderInfo,
  DEFENDERS_MAP,
  getDefendersListForRealm,
  getRawDefenderInfo,
  getSunflowerForRealm,
  isCurrencyProducer,
  isDefenderAllowedInRealm,
  type WorldId,
} from '@/data'
import { readStorageString, writeStorageString } from '@/utils/storage'

export type SquadMixPreset = 'best' | 'heavy_attack' | 'fortified' | 'balanced'

export interface SquadSynergyReport {
  hasEconomy: boolean
  hasTank: boolean
  hasDPS: boolean
  hasCrowdControl: boolean
  hasBurstAOE: boolean
  hasFlameBoost: boolean
  hasFreezeCombo: boolean
  synergyScore: number
  coveredCount: number
  totalPillars: number
}

const LOADOUT_STORAGE_KEY = 'ragnarok_selected_defenders'

const PRIORITY_ORDER = [
  'sunflower',
  'peashooter',
  'wallnut',
  'potatomine',
  'snowpea',
  'repeater',
  'kernelpult',
  'chomper',
  'cherrybomb',
  'einherjar',
  'torchwood',
  'jalapeno',
]

function fillByOrder(
  order: readonly string[],
  allowedIds: Set<string>,
  allowedDefenders: DefenderInfo[],
  limit: number,
): string[] {
  const result: string[] = []
  for (const id of order) {
    if (allowedIds.has(id) && !result.includes(id)) {
      result.push(id)
      if (result.length >= limit) {
        break
      }
    }
  }
  for (const def of allowedDefenders) {
    if (result.length >= limit) {
      break
    }
    if (!result.includes(def.id)) {
      result.push(def.id)
    }
  }
  return result.slice(0, limit)
}

function pickPreferredSunflower(allowedIds: Set<string>, realm: WorldId): string {
  const hostSunflower = getSunflowerForRealm(realm)
  if (allowedIds.has(hostSunflower.id)) {
    return hostSunflower.id
  }
  if (allowedIds.has('sunflower')) {
    return 'sunflower'
  }
  const anySunflower = Array.from(allowedIds).find((id) => id.startsWith('sunflower'))
  return anySunflower ?? 'sunflower'
}

/**
 * Calculates squad capacity for a given level.
 * @param level - Campaign level index
 * @returns Configured or default squad slot limit
 */
export function getDefenderSlotLimit(level: number): number {
  return getSlotLimitForLevel(level)
}

/**
 * Computes tactical squad synergy pillars and combo bonuses for the selected defenders.
 * @param selectedIds - Array of selected defender IDs
 * @param realm - Optional active defending realm
 * @returns Synergy report with covered pillars and percentage score
 */
export function getSquadSynergies(selectedIds: string[], realm?: string): SquadSynergyReport {
  const normRealm = (realm || 'midgard').toLowerCase().trim() as WorldId
  const defenders = selectedIds
    .map((id) => getRawDefenderInfo(id, normRealm) || DEFENDERS_MAP[id])
    .filter((d): d is DefenderInfo => Boolean(d))

  const hasEconomy = defenders.some((d) => isCurrencyProducer(d))
  const hasTank = defenders.some((d) => d.id === 'wallnut' || d.id === 'potatomine')
  const hasDedicatedDPS = defenders.some(
    (d) => d.id === 'peashooter' || d.id === 'repeater' || d.id === 'einherjar',
  )
  const hasKernelPult = defenders.some((d) => d.id === 'kernelpult')
  const hasSnowPea = defenders.some((d) => d.id === 'snowpea')

  const hasDPS = hasDedicatedDPS || hasKernelPult
  const hasCrowdControl = hasSnowPea || (hasKernelPult && hasDedicatedDPS)
  const hasBurstAOE = defenders.some(
    (d) => d.id === 'cherrybomb' || d.id === 'jalapeno' || d.id === 'chomper',
  )

  const hasFlameBoost =
    defenders.some((d) => d.id === 'torchwood') &&
    defenders.some((d) => d.id === 'repeater' || d.id === 'peashooter')
  const hasFreezeCombo = hasSnowPea && hasKernelPult

  const pillars = [hasEconomy, hasTank, hasDPS, hasCrowdControl, hasBurstAOE]
  const coveredCount = pillars.filter(Boolean).length
  const totalPillars = 5
  const synergyScore = Math.round((coveredCount / totalPillars) * 100)

  return {
    hasEconomy,
    hasTank,
    hasDPS,
    hasCrowdControl,
    hasBurstAOE,
    hasFlameBoost,
    hasFreezeCombo,
    synergyScore,
    coveredCount,
    totalPillars,
  }
}

/**
 * Generates an optimal defender loadout for the given level, realm, and tactical preset.
 * @param level - Campaign level index
 * @param realm - Active defending realm
 * @param mixType - Tactical preset name
 * @returns Array of selected defender IDs up to slot limit
 */
export function getBestPossibleMixLoadout(
  level: number,
  realm?: string,
  mixType: SquadMixPreset = 'best',
): string[] {
  const limit = getDefenderSlotLimit(level)
  const normRealm = (typeof realm === 'string' ? realm : 'midgard').toLowerCase().trim() as WorldId
  const defendersList = getDefendersListForRealm(normRealm)
  const allowedDefenders = defendersList.filter((d) => isDefenderAllowedInRealm(d.id, normRealm))
  const allowedIds = new Set(allowedDefenders.map((d) => d.id))
  const preferredSunflowerId = pickPreferredSunflower(allowedIds, normRealm)

  if (mixType === 'balanced') {
    return getRecommendedLoadout(level, normRealm)
  }

  if (mixType === 'heavy_attack') {
    const heavyOrder = [
      preferredSunflowerId,
      'repeater',
      'torchwood',
      'peashooter',
      'wallnut',
      'cherrybomb',
      'einherjar',
      'jalapeno',
      'potatomine',
      'kernelpult',
      'snowpea',
      'chomper',
    ]
    return fillByOrder(heavyOrder, allowedIds, allowedDefenders, limit)
  }

  if (mixType === 'fortified') {
    const fortOrder = [
      preferredSunflowerId,
      'wallnut',
      'snowpea',
      'kernelpult',
      'potatomine',
      'repeater',
      'peashooter',
      'chomper',
      'cherrybomb',
      'einherjar',
      'jalapeno',
      'torchwood',
    ]
    return fillByOrder(fortOrder, allowedIds, allowedDefenders, limit)
  }

  const bestOrder =
    limit <= 6
      ? [
          preferredSunflowerId,
          'wallnut',
          'peashooter',
          'snowpea',
          'cherrybomb',
          'potatomine',
          'repeater',
          'kernelpult',
          'einherjar',
          'jalapeno',
          'chomper',
          'torchwood',
        ]
      : [
          preferredSunflowerId,
          'wallnut',
          'repeater',
          'snowpea',
          'cherrybomb',
          'potatomine',
          'kernelpult',
          'einherjar',
          'peashooter',
          'jalapeno',
          'torchwood',
          'chomper',
        ]

  return fillByOrder(bestOrder, allowedIds, allowedDefenders, limit)
}

/**
 * Returns the default recommended balanced loadout respecting realm foreign-unit rules.
 * @param level - Campaign level index
 * @param realm - Active defending realm
 * @returns Array of defender IDs
 */
export function getRecommendedLoadout(level: number, realm?: string): string[] {
  const limit = getDefenderSlotLimit(level)
  const normRealm = (typeof realm === 'string' ? realm : 'midgard').toLowerCase().trim()
  const mode = getForeignUnitsMode()

  if (mode === 'allow') {
    return PRIORITY_ORDER.slice(0, limit)
  }

  const allowed = PRIORITY_ORDER.filter((id) => isDefenderAllowedInRealm(id, normRealm))
  const defendersList = getDefendersListForRealm(normRealm)
  for (const def of defendersList) {
    if (isDefenderAllowedInRealm(def.id, normRealm) && !allowed.includes(def.id)) {
      allowed.push(def.id)
    }
  }

  return allowed.slice(0, limit)
}

/**
 * Loads the player's saved squad loadout from storage, sanitizing disallowed or unknown IDs.
 * @param level - Campaign level index
 * @param realm - Active defending realm
 * @returns Validated defender IDs array
 */
export function getSavedLoadout(level: number, realm?: string): string[] {
  const limit = getDefenderSlotLimit(level)
  const normRealm = (typeof realm === 'string' ? realm : 'midgard').toLowerCase().trim()
  const mode = getForeignUnitsMode()
  const recommended = getRecommendedLoadout(level, normRealm)

  const raw = readStorageString(LOADOUT_STORAGE_KEY)
  if (!raw) {
    return recommended
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return recommended
    }
    let valid = parsed
      .filter((id): id is string => typeof id === 'string')
      .map((id) => (id === `sunflower_${normRealm}` ? 'sunflower' : id))
      .filter((id) => Boolean(DEFENDERS_MAP[id]) || id === 'sunflower')
    if (mode !== 'allow') {
      valid = valid.filter((id) => isDefenderAllowedInRealm(id, normRealm))
    }
    if (valid.length === 0) {
      return recommended
    }
    for (const rec of recommended) {
      if (valid.length >= limit) {
        break
      }
      if (!valid.includes(rec)) {
        valid.push(rec)
      }
    }
    return valid.slice(0, limit)
  } catch {
    return recommended
  }
}

/**
 * Persists the player's selected squad defender IDs to localStorage.
 * @param defenders - Array of defender IDs
 */
export function saveLoadout(defenders: string[]): void {
  writeStorageString(LOADOUT_STORAGE_KEY, JSON.stringify(defenders))
}
