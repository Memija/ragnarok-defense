import {
  type DefenderInfo,
  DEFENDERS_MAP,
  getRawDefenderInfo,
  isCurrencyProducer,
  type WorldId,
} from '@/data'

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

/**
 * Normalizes an optional realm identifier, defaulting empty or whitespace-only values to `midgard`.
 * @param realm - Raw realm identifier
 * @returns Normalized `WorldId`
 */
export function normalizeRealm(realm?: string): WorldId {
  const trimmed = typeof realm === 'string' ? realm.toLowerCase().trim() : ''
  return (trimmed || 'midgard') as WorldId
}

/**
 * Safely checks whether a defender ID exists in the known defenders registry
 * without matching inherited `Object.prototype` properties.
 * @param id - Candidate defender identifier
 * @returns `true` if `id` is a recognized defender ID
 */
export function isKnownDefenderId(id: string): boolean {
  return id === 'sunflower' || Object.hasOwn(DEFENDERS_MAP, id)
}

/**
 * Computes tactical squad synergy pillars and combo bonuses for the selected defenders.
 * @param selectedIds - Array of selected defender IDs
 * @param realm - Optional active defending realm
 * @returns Synergy report with covered pillars and percentage score
 */
export function getSquadSynergies(selectedIds: string[], realm?: string): SquadSynergyReport {
  const normRealm = normalizeRealm(realm)
  const defenders: DefenderInfo[] = []
  const defenderIds = new Set<string>()

  for (const id of selectedIds) {
    if (!isKnownDefenderId(id)) {
      continue
    }
    const info = getRawDefenderInfo(id, normRealm)
    if (info && !defenderIds.has(info.id)) {
      defenderIds.add(info.id)
      defenders.push(info)
    }
  }

  const hasEconomy = defenders.some((d) => isCurrencyProducer(d))
  const hasTank = defenderIds.has('wallnut') || defenderIds.has('potatomine')
  const hasDedicatedDPS =
    defenderIds.has('peashooter') || defenderIds.has('repeater') || defenderIds.has('einherjar')
  const hasKernelPult = defenderIds.has('kernelpult')
  const hasSnowPea = defenderIds.has('snowpea')

  const hasDPS = hasDedicatedDPS || hasKernelPult
  const hasCrowdControl = hasSnowPea || (hasKernelPult && hasDedicatedDPS)
  const hasBurstAOE =
    defenderIds.has('cherrybomb') || defenderIds.has('jalapeno') || defenderIds.has('chomper')

  const hasFlameBoost =
    defenderIds.has('torchwood') && (defenderIds.has('repeater') || defenderIds.has('peashooter'))
  const hasFreezeCombo = hasSnowPea && hasKernelPult

  const pillars = [hasEconomy, hasTank, hasDPS, hasCrowdControl, hasBurstAOE]
  const coveredCount = pillars.filter(Boolean).length
  const totalPillars = pillars.length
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
