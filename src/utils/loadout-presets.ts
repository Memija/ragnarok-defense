import { getForeignUnitsMode } from '@/config/foreign-units-config'
import { getSlotLimitForLevel } from '@/config/level-config'
import {
  type DefenderInfo,
  getDefendersListForRealm,
  getSunflowerForRealm,
  isDefenderAllowedInRealm,
  type WorldId,
} from '@/data'
import { isKnownDefenderId, normalizeRealm } from '@/utils/squad-synergy'
import { readStorageString, writeStorageString } from '@/utils/storage'

export type SquadMixPreset = 'best' | 'heavy_attack' | 'fortified' | 'balanced'

export const LOADOUT_STORAGE_KEY = 'ragnarok_selected_defenders'

const PRIORITY_ORDER: readonly string[] = [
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

const HEAVY_ATTACK_TAIL: readonly string[] = [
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

const FORTIFIED_TAIL: readonly string[] = [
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

const BEST_COMPACT_TAIL: readonly string[] = [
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

const BEST_EXTENDED_TAIL: readonly string[] = [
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

function getAllowedRealmDefenders(normRealm: WorldId): {
  allowedDefenders: DefenderInfo[]
  allowedIds: Set<string>
} {
  const allowedDefenders = getDefendersListForRealm(normRealm).filter((d) =>
    isDefenderAllowedInRealm(d.id, normRealm),
  )
  return {
    allowedDefenders,
    allowedIds: new Set(allowedDefenders.map((d) => d.id)),
  }
}

function fillByOrder(
  order: readonly string[],
  allowedIds: Set<string>,
  allowedDefenders: DefenderInfo[],
  limit: number,
): string[] {
  if (limit <= 0) {
    return []
  }
  const result: string[] = []
  const seen = new Set<string>()
  for (const id of order) {
    if (allowedIds.has(id) && !seen.has(id)) {
      seen.add(id)
      result.push(id)
      if (result.length >= limit) {
        return result
      }
    }
  }
  for (const def of allowedDefenders) {
    if (!seen.has(def.id)) {
      seen.add(def.id)
      result.push(def.id)
      if (result.length >= limit) {
        break
      }
    }
  }
  return result
}

function pickPreferredSunflower(allowedIds: Set<string>, realm: WorldId): string {
  const hostSunflower = getSunflowerForRealm(realm)
  if (allowedIds.has(hostSunflower.id)) {
    return hostSunflower.id
  }
  if (allowedIds.has('sunflower')) {
    return 'sunflower'
  }
  for (const id of allowedIds) {
    if (id.startsWith('sunflower')) {
      return id
    }
  }
  return 'sunflower'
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
  const normRealm = normalizeRealm(realm)

  if (mixType === 'balanced') {
    return getRecommendedLoadout(level, normRealm)
  }

  const { allowedDefenders, allowedIds } = getAllowedRealmDefenders(normRealm)
  const preferredSunflowerId = pickPreferredSunflower(allowedIds, normRealm)

  let tail: readonly string[]
  if (mixType === 'heavy_attack') {
    tail = HEAVY_ATTACK_TAIL
  } else if (mixType === 'fortified') {
    tail = FORTIFIED_TAIL
  } else {
    tail = limit <= 6 ? BEST_COMPACT_TAIL : BEST_EXTENDED_TAIL
  }

  return fillByOrder([preferredSunflowerId, ...tail], allowedIds, allowedDefenders, limit)
}

/**
 * Returns the default recommended balanced loadout respecting realm foreign-unit rules.
 * @param level - Campaign level index
 * @param realm - Active defending realm
 * @returns Array of defender IDs
 */
export function getRecommendedLoadout(level: number, realm?: string): string[] {
  const limit = getDefenderSlotLimit(level)
  const normRealm = normalizeRealm(realm)

  if (getForeignUnitsMode() === 'allow') {
    return PRIORITY_ORDER.slice(0, limit)
  }

  const { allowedDefenders, allowedIds } = getAllowedRealmDefenders(normRealm)
  return fillByOrder(PRIORITY_ORDER, allowedIds, allowedDefenders, limit)
}

/**
 * Loads the player's saved squad loadout from storage, sanitizing disallowed, duplicate,
 * or unknown IDs and backfilling empty slots with recommended defenders.
 * @param level - Campaign level index
 * @param realm - Active defending realm
 * @returns Validated defender IDs array
 */
export function getSavedLoadout(level: number, realm?: string): string[] {
  const limit = getDefenderSlotLimit(level)
  const normRealm = normalizeRealm(realm)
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

    const hostSunflowerAlias = `sunflower_${normRealm}`
    const seen = new Set<string>()
    const valid: string[] = []

    for (const entry of parsed) {
      if (typeof entry !== 'string') {
        continue
      }
      const id = entry === hostSunflowerAlias ? 'sunflower' : entry
      if (seen.has(id) || !isKnownDefenderId(id)) {
        continue
      }
      if (mode !== 'allow' && !isDefenderAllowedInRealm(id, normRealm)) {
        continue
      }
      seen.add(id)
      valid.push(id)
    }

    if (valid.length === 0) {
      return recommended
    }

    for (const rec of recommended) {
      if (valid.length >= limit) {
        break
      }
      if (!seen.has(rec)) {
        seen.add(rec)
        valid.push(rec)
      }
    }

    return valid.slice(0, limit)
  } catch {
    return recommended
  }
}

/**
 * Persists the player's selected squad defender IDs to localStorage, deduplicating entries.
 * @param defenders - Array of defender IDs
 */
export function saveLoadout(defenders: string[]): void {
  const sanitized: string[] = []
  const seen = new Set<string>()
  for (const id of defenders) {
    if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
      seen.add(id)
      sanitized.push(id)
    }
  }
  writeStorageString(LOADOUT_STORAGE_KEY, JSON.stringify(sanitized))
}
