import { removeStorageItem } from '@/utils/storage'

export const PROGRESSION_ORDER: readonly string[] = [
  'althjofs-wheel',
  'andvaris-falls',
  'ivaldis-workshop',
  'jarnsmida-quarry',
  'dvalins-depths',
  'sindris-forge',
  'nidavellir',
] as const

export const INITIAL_UNLOCKED_CITY = 'althjofs-wheel'

let hasClearedLegacyUnlock = false

/**
 * Returns the list of currently unlocked Svartalfheim strongholds.
 * @returns Array of unlocked city identifiers
 */
export function getUnlockedCities(): string[] {
  if (!hasClearedLegacyUnlock) {
    hasClearedLegacyUnlock = true
    removeStorageItem('ragnarok_svartalfheim_unlocked')
  }
  return [INITIAL_UNLOCKED_CITY]
}

/**
 * Checks whether a stronghold city ID is currently unlocked for play.
 * @param cityId - Stronghold slug
 * @returns True if unlocked
 */
export function isCityUnlocked(cityId: string): boolean {
  return getUnlockedCities().includes(cityId)
}

/**
 * Returns the next unlocked stronghold in campaign order, or null if none is unlocked.
 * @param currentCityId - Active stronghold slug
 * @returns Next unlocked stronghold slug, or null
 */
export function getNextUnlockedCity(currentCityId: string): string | null {
  const idx = PROGRESSION_ORDER.indexOf(currentCityId)
  if (idx !== -1 && idx < PROGRESSION_ORDER.length - 1) {
    const nextId = PROGRESSION_ORDER[idx + 1]
    if (isCityUnlocked(nextId)) {
      return nextId
    }
  }
  return null
}
