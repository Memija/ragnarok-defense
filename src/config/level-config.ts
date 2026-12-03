import { getStoredObject, removeStorageItem, setStoredObject } from '@/utils/storage'

export const DEFAULT_STARTING_CURRENCY = 150
export const MIN_STARTING_CURRENCY = 25
export const MAX_STARTING_CURRENCY = 9999

export const MIN_SLOTS = 1
export const MAX_SLOTS = 12

export const CONFIG_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
const BULK_FALLBACK_KEY = '*'

export const DEFAULT_LEVEL_STARTING_CURRENCY: Record<number, number> = {
  1: 150,
  2: 250,
  3: 350,
  4: 500,
  5: 650,
  6: 800,
  7: 1000,
  8: 1200,
  9: 1400,
  10: 1600,
}

const CURRENCY_STORAGE_KEY = 'ragnarok_level_starting_currency'
const SLOTS_STORAGE_KEY = 'ragnarok_level_slots'
export const INFINITE_LEVELS_STORAGE_KEY = 'ragnarok_level_infinite_resources'
export const INFINITE_RESOURCES_STORAGE_KEY = 'ragnarok_infinite_resources'

function clampCurrency(amount: number): number {
  return Math.min(MAX_STARTING_CURRENCY, Math.max(MIN_STARTING_CURRENCY, Math.round(amount)))
}

function clampSlots(slots: number): number {
  return Math.min(MAX_SLOTS, Math.max(MIN_SLOTS, Math.round(slots)))
}

function notifyConfigChange(level?: number): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('levelconfigchanged', { detail: { level } }))
  }
}

function notifyInfiniteResourcesChange(level: number | undefined, enabled: boolean): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('infiniteresourcessettingchanged', {
        detail: { level, enabled },
      }),
    )
  }
}

/**
 * Returns default slot limit for a given level.
 * Level 1: 4, Level 2: 5, ..., Level 7+: 10.
 * @param level - Campaign level index
 * @returns Default squad slot count
 */
export function getDefaultSlotLimit(level: number): number {
  return Math.min(10, Math.max(3, level + 3))
}

/**
 * Returns default starting currency for a given level.
 * @param level - Campaign level index
 * @returns Default starting realm currency
 */
export function getDefaultStartingCurrency(level: number): number {
  const lvl = Math.round(level)
  if (lvl in DEFAULT_LEVEL_STARTING_CURRENCY) {
    return DEFAULT_LEVEL_STARTING_CURRENCY[lvl]
  }
  if (lvl < 1) {
    return DEFAULT_LEVEL_STARTING_CURRENCY[1]
  }
  return Math.min(MAX_STARTING_CURRENCY, 1600 + (lvl - 10) * 200)
}

/**
 * Get starting currency for a specific level.
 * @param level - Campaign level index
 * @returns Configured or default starting currency
 */
export function getStartingCurrencyForLevel(level: number): number {
  const map = getStoredObject<number>(CURRENCY_STORAGE_KEY)
  const key = Math.round(level).toString()
  const val = key in map ? map[key] : map[BULK_FALLBACK_KEY]
  if (typeof val === 'number' && !Number.isNaN(val) && val >= MIN_STARTING_CURRENCY) {
    return clampCurrency(val)
  }
  return getDefaultStartingCurrency(level)
}

/**
 * Save starting currency for a specific level (clears infinite resources for that level).
 * @param level - Campaign level index
 * @param amount - Starting currency amount
 */
export function setStartingCurrencyForLevel(level: number, amount: number): void {
  const map = getStoredObject<number>(CURRENCY_STORAGE_KEY)
  const lvl = Math.round(level)
  const key = lvl.toString()
  delete map[BULK_FALLBACK_KEY]
  map[key] = clampCurrency(amount)
  setStoredObject(CURRENCY_STORAGE_KEY, map)

  const iMap = getStoredObject<boolean>(INFINITE_LEVELS_STORAGE_KEY)
  const hadInfinite = Boolean(iMap[key] ?? iMap[BULK_FALLBACK_KEY])
  if (hadInfinite) {
    delete iMap[BULK_FALLBACK_KEY]
    delete iMap[key]
    setStoredObject(INFINITE_LEVELS_STORAGE_KEY, iMap)
    notifyInfiniteResourcesChange(lvl, false)
  }

  notifyConfigChange(lvl)
}

/**
 * Save starting currency across all levels in bulk and clear infinite resources mode.
 * @param amount - Starting currency amount
 */
export function setStartingCurrencyForAllLevels(amount: number): void {
  const map = getStoredObject<number>(CURRENCY_STORAGE_KEY)
  const clamped = clampCurrency(amount)
  for (const lvl of CONFIG_LEVELS) {
    map[lvl.toString()] = clamped
  }
  map[BULK_FALLBACK_KEY] = clamped
  setStoredObject(CURRENCY_STORAGE_KEY, map)

  const iMap = getStoredObject<boolean>(INFINITE_LEVELS_STORAGE_KEY)
  if (Object.keys(iMap).length > 0) {
    setStoredObject(INFINITE_LEVELS_STORAGE_KEY, {})
    notifyInfiniteResourcesChange(undefined, false)
  }

  notifyConfigChange()
}

/**
 * Adjust starting currency by a relative delta across all levels in bulk.
 * @param delta - Relative currency offset
 */
export function adjustStartingCurrencyForAllLevels(delta: number): void {
  const map = getStoredObject<number>(CURRENCY_STORAGE_KEY)
  const nextValues: number[] = []
  for (const lvl of CONFIG_LEVELS) {
    const clamped = clampCurrency(getStartingCurrencyForLevel(lvl) + delta)
    map[lvl.toString()] = clamped
    nextValues.push(clamped)
  }
  if (nextValues.every((v) => v === nextValues[0])) {
    map[BULK_FALLBACK_KEY] = nextValues[0]
  } else {
    delete map[BULK_FALLBACK_KEY]
  }
  setStoredObject(CURRENCY_STORAGE_KEY, map)

  const iMap = getStoredObject<boolean>(INFINITE_LEVELS_STORAGE_KEY)
  if (Object.keys(iMap).length > 0) {
    setStoredObject(INFINITE_LEVELS_STORAGE_KEY, {})
    notifyInfiniteResourcesChange(undefined, false)
  }

  notifyConfigChange()
}

/**
 * Get squad slot limit for a specific level.
 * @param level - Campaign level index
 * @returns Configured or default slot limit
 */
export function getSlotLimitForLevel(level: number): number {
  const map = getStoredObject<number>(SLOTS_STORAGE_KEY)
  const key = Math.round(level).toString()
  const val = key in map ? map[key] : map[BULK_FALLBACK_KEY]
  if (typeof val === 'number' && !Number.isNaN(val) && val >= MIN_SLOTS) {
    return clampSlots(val)
  }
  return getDefaultSlotLimit(level)
}

/**
 * Save squad slot limit for a specific level.
 * @param level - Campaign level index
 * @param slots - Desired slot count
 */
export function setSlotLimitForLevel(level: number, slots: number): void {
  const map = getStoredObject<number>(SLOTS_STORAGE_KEY)
  const lvl = Math.round(level)
  delete map[BULK_FALLBACK_KEY]
  map[lvl.toString()] = clampSlots(slots)
  setStoredObject(SLOTS_STORAGE_KEY, map)
  notifyConfigChange(lvl)
}

/**
 * Save squad slot limit across all levels in bulk.
 * @param slots - Desired slot count
 */
export function setSlotLimitForAllLevels(slots: number): void {
  const map = getStoredObject<number>(SLOTS_STORAGE_KEY)
  const clamped = clampSlots(slots)
  for (const lvl of CONFIG_LEVELS) {
    map[lvl.toString()] = clamped
  }
  map[BULK_FALLBACK_KEY] = clamped
  setStoredObject(SLOTS_STORAGE_KEY, map)
  notifyConfigChange()
}

/**
 * Adjust squad slot limit by a relative delta across all levels in bulk.
 * @param delta - Relative slot offset
 */
export function adjustSlotLimitForAllLevels(delta: number): void {
  const map = getStoredObject<number>(SLOTS_STORAGE_KEY)
  const nextValues: number[] = []
  for (const lvl of CONFIG_LEVELS) {
    const clamped = clampSlots(getSlotLimitForLevel(lvl) + delta)
    map[lvl.toString()] = clamped
    nextValues.push(clamped)
  }
  if (nextValues.every((v) => v === nextValues[0])) {
    map[BULK_FALLBACK_KEY] = nextValues[0]
  } else {
    delete map[BULK_FALLBACK_KEY]
  }
  setStoredObject(SLOTS_STORAGE_KEY, map)
  notifyConfigChange()
}

/**
 * Check if infinite resources mode is enabled for a specific level.
 * @param level - Campaign level index
 * @returns True if infinite resources are enabled
 */
export function getInfiniteResourcesForLevel(level: number): boolean {
  const iMap = getStoredObject<boolean>(INFINITE_LEVELS_STORAGE_KEY)
  const key = Math.round(level).toString()
  if (key in iMap) {
    return Boolean(iMap[key])
  }
  return Boolean(iMap[BULK_FALLBACK_KEY])
}

/**
 * Set infinite resources mode for a specific level.
 * @param level - Campaign level index
 * @param enabled - Whether infinite resources are enabled
 */
export function setInfiniteResourcesForLevel(level: number, enabled: boolean): void {
  const iMap = getStoredObject<boolean>(INFINITE_LEVELS_STORAGE_KEY)
  const lvl = Math.round(level)
  const key = lvl.toString()
  delete iMap[BULK_FALLBACK_KEY]
  if (enabled) {
    iMap[key] = true
  } else {
    delete iMap[key]
  }
  setStoredObject(INFINITE_LEVELS_STORAGE_KEY, iMap)
  notifyInfiniteResourcesChange(lvl, enabled)
  notifyConfigChange(lvl)
}

/**
 * Set infinite resources mode across all levels in bulk.
 * @param enabled - Whether infinite resources are enabled
 */
export function setInfiniteResourcesForAllLevels(enabled: boolean): void {
  const nextMap: Record<string, boolean> = {}
  if (enabled) {
    for (const lvl of CONFIG_LEVELS) {
      nextMap[lvl.toString()] = true
    }
    nextMap[BULK_FALLBACK_KEY] = true
  }
  setStoredObject(INFINITE_LEVELS_STORAGE_KEY, nextMap)
  notifyInfiniteResourcesChange(undefined, enabled)
  notifyConfigChange()
}

/**
 * Check if a level has customized settings differing from defaults.
 * @param level - Campaign level index
 * @returns True if starting currency, slots, or infinite resources differ from defaults
 */
export function isLevelCustomized(level: number): boolean {
  const lvl = Math.round(level)
  return (
    getInfiniteResourcesForLevel(lvl) ||
    getStartingCurrencyForLevel(lvl) !== getDefaultStartingCurrency(lvl) ||
    getSlotLimitForLevel(lvl) !== getDefaultSlotLimit(lvl)
  )
}

/**
 * Reset a single level's settings to default.
 * @param level - Campaign level index
 */
export function resetLevelConfig(level: number): void {
  const cMap = getStoredObject<number>(CURRENCY_STORAGE_KEY)
  const sMap = getStoredObject<number>(SLOTS_STORAGE_KEY)
  const iMap = getStoredObject<boolean>(INFINITE_LEVELS_STORAGE_KEY)
  const lvl = Math.round(level)
  const key = lvl.toString()
  const hadInfinite = getInfiniteResourcesForLevel(lvl)
  delete cMap[BULK_FALLBACK_KEY]
  delete sMap[BULK_FALLBACK_KEY]
  delete iMap[BULK_FALLBACK_KEY]
  delete cMap[key]
  delete sMap[key]
  delete iMap[key]
  setStoredObject(CURRENCY_STORAGE_KEY, cMap)
  setStoredObject(SLOTS_STORAGE_KEY, sMap)
  setStoredObject(INFINITE_LEVELS_STORAGE_KEY, iMap)
  if (hadInfinite) {
    notifyInfiniteResourcesChange(lvl, false)
  }
  notifyConfigChange(lvl)
}

/**
 * Reset all levels' settings to default.
 */
export function resetAllLevelConfigs(): void {
  removeStorageItem(CURRENCY_STORAGE_KEY)
  removeStorageItem(SLOTS_STORAGE_KEY)
  removeStorageItem(INFINITE_LEVELS_STORAGE_KEY)
  removeStorageItem(INFINITE_RESOURCES_STORAGE_KEY)
  notifyInfiniteResourcesChange(undefined, false)
  notifyConfigChange()
}

/**
 * Copy a single level's configuration (starting currency, infinite state, and squad slots) to all levels.
 * @param sourceLevel - Source level index whose settings are broadcast
 */
export function applyLevelConfigToAllLevels(sourceLevel: number): void {
  const lvl = Math.round(sourceLevel)
  const currency = getStartingCurrencyForLevel(lvl)
  const isInfinite = getInfiniteResourcesForLevel(lvl)
  const slots = getSlotLimitForLevel(lvl)

  const cMap = getStoredObject<number>(CURRENCY_STORAGE_KEY)
  const sMap = getStoredObject<number>(SLOTS_STORAGE_KEY)
  for (const targetLvl of CONFIG_LEVELS) {
    cMap[targetLvl.toString()] = currency
    sMap[targetLvl.toString()] = slots
  }
  cMap[BULK_FALLBACK_KEY] = currency
  sMap[BULK_FALLBACK_KEY] = slots
  setStoredObject(CURRENCY_STORAGE_KEY, cMap)
  setStoredObject(SLOTS_STORAGE_KEY, sMap)

  const nextIMap: Record<string, boolean> = {}
  if (isInfinite) {
    for (const targetLvl of CONFIG_LEVELS) {
      nextIMap[targetLvl.toString()] = true
    }
    nextIMap[BULK_FALLBACK_KEY] = true
  }
  setStoredObject(INFINITE_LEVELS_STORAGE_KEY, nextIMap)

  notifyInfiniteResourcesChange(undefined, isInfinite)
  notifyConfigChange()
}

/**
 * Check if infinite resources mode is enabled (for a given level, defaults to level 1).
 * @param level - Campaign level index
 * @returns True if infinite resources are enabled
 */
export function getInfiniteResources(level = 1): boolean {
  return getInfiniteResourcesForLevel(level)
}

/**
 * Set infinite resources mode (for a given level, defaults to level 1).
 * @param enabled - Whether infinite resources are enabled
 * @param level - Campaign level index
 */
export function setInfiniteResources(enabled: boolean, level = 1): void {
  setInfiniteResourcesForLevel(level, enabled)
}
