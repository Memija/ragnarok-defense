import {
  deleteMemoryCache,
  getMemoryCache,
  readStorageString,
  setMemoryCache,
  writeStorageString,
} from '@/utils/storage'

export type ForeignUnitsMode = 'allow' | 'disable' | 'limited'

export const ALLOW_FOREIGN_UNITS_STORAGE_KEY = 'ragnarok_allow_foreign_units'
export const FOREIGN_UNITS_MODE_STORAGE_KEY = 'ragnarok_foreign_units_mode'
export const LIMITED_FOREIGN_WORLDS_STORAGE_KEY = 'ragnarok_limited_foreign_worlds'

export const DEFAULT_FOREIGN_UNITS_MODE: ForeignUnitsMode = 'disable'

export const ALL_WORLD_IDS: string[] = [
  'asgard',
  'vanaheim',
  'midgard',
  'svartalfheim',
  'jotunheim',
  'niflheim',
  'muspelheim',
  'helheim',
  'alfheim',
]

/**
 * Get current policy for foreign units when defending the home world:
 * - 'allow': all foreign realm defenders permitted
 * - 'disable': foreign realm defenders disabled (only native home world defenders)
 * - 'limited': defenders from selected foreign realms permitted
 * @returns Active foreign units policy
 */
export function getForeignUnitsMode(): ForeignUnitsMode {
  const cached = getMemoryCache<ForeignUnitsMode>(FOREIGN_UNITS_MODE_STORAGE_KEY)
  if (cached !== undefined) {
    return cached
  }
  const mode = readStorageString(FOREIGN_UNITS_MODE_STORAGE_KEY)
  if (mode === 'allow' || mode === 'disable' || mode === 'limited') {
    setMemoryCache(FOREIGN_UNITS_MODE_STORAGE_KEY, mode)
    return mode
  }
  const legacy = readStorageString(ALLOW_FOREIGN_UNITS_STORAGE_KEY)
  if (legacy !== null) {
    const legacyMode: ForeignUnitsMode = legacy === 'true' ? 'allow' : 'disable'
    setMemoryCache(FOREIGN_UNITS_MODE_STORAGE_KEY, legacyMode)
    return legacyMode
  }
  setMemoryCache(FOREIGN_UNITS_MODE_STORAGE_KEY, DEFAULT_FOREIGN_UNITS_MODE)
  return DEFAULT_FOREIGN_UNITS_MODE
}

/**
 * Save foreign units policy ('allow' | 'disable' | 'limited') and emit change event.
 * @param mode - Policy to store
 */
export function setForeignUnitsMode(mode: ForeignUnitsMode): void {
  setMemoryCache(FOREIGN_UNITS_MODE_STORAGE_KEY, mode)
  deleteMemoryCache(ALLOW_FOREIGN_UNITS_STORAGE_KEY)
  writeStorageString(FOREIGN_UNITS_MODE_STORAGE_KEY, mode)
  writeStorageString(ALLOW_FOREIGN_UNITS_STORAGE_KEY, mode === 'allow' ? 'true' : 'false')
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('foreignunitssettingchanged', {
        detail: { mode, allowed: mode === 'allow', limitedWorlds: getLimitedForeignWorlds() },
      }),
    )
  }
}

/**
 * Backward-compatible helper for boolean checks.
 * @returns True if foreign units mode is 'allow'
 */
export function getAllowForeignUnits(): boolean {
  return getForeignUnitsMode() === 'allow'
}

/**
 * Backward-compatible helper for boolean setter.
 * @param allowed - True for 'allow', false for 'disable'
 */
export function setAllowForeignUnits(allowed: boolean): void {
  setForeignUnitsMode(allowed ? 'allow' : 'disable')
}

/**
 * Get list of world IDs allowed when in 'limited' mode.
 * Defaults to all nine realms if not customized yet.
 * @returns Array of allowed world IDs
 */
export function getLimitedForeignWorlds(): string[] {
  const cached = getMemoryCache<string[]>(LIMITED_FOREIGN_WORLDS_STORAGE_KEY)
  if (cached !== undefined) {
    return cached
  }
  const raw = readStorageString(LIMITED_FOREIGN_WORLDS_STORAGE_KEY)
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const sanitized = parsed.filter((item): item is string => typeof item === 'string')
        setMemoryCache(LIMITED_FOREIGN_WORLDS_STORAGE_KEY, sanitized)
        return sanitized
      }
    } catch {
      // Fall through to default world list
    }
  }
  const defaults = [...ALL_WORLD_IDS]
  setMemoryCache(LIMITED_FOREIGN_WORLDS_STORAGE_KEY, defaults)
  return defaults
}

/**
 * Save list of world IDs allowed in 'limited' mode.
 * @param worldIds - World IDs to permit in limited mode
 */
export function setLimitedForeignWorlds(worldIds: string[]): void {
  setMemoryCache(LIMITED_FOREIGN_WORLDS_STORAGE_KEY, worldIds)
  writeStorageString(LIMITED_FOREIGN_WORLDS_STORAGE_KEY, JSON.stringify(worldIds))
  if (typeof window !== 'undefined') {
    const mode = getForeignUnitsMode()
    window.dispatchEvent(
      new CustomEvent('foreignunitssettingchanged', {
        detail: { mode, allowed: mode === 'allow', limitedWorlds: worldIds },
      }),
    )
  }
}

/**
 * Check if a specific world is allowed in 'limited' mode.
 * @param worldId - World identifier to check
 * @returns True if the world is enabled in limited mode
 */
export function isForeignWorldAllowedInLimited(worldId: string): boolean {
  const allowedList = getLimitedForeignWorlds()
  return allowedList.includes(worldId.toLowerCase().trim())
}
