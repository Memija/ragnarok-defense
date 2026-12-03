import { describe, expect, it, vi } from 'vitest'

import {
  adjustSlotLimitForAllLevels,
  adjustStartingCurrencyForAllLevels,
  ALL_WORLD_IDS,
  ALLOW_FOREIGN_UNITS_STORAGE_KEY,
  APP_CONFIG,
  applyLevelConfigToAllLevels,
  CONFIG_LEVELS,
  DEFAULT_DIFFICULTY,
  DEFAULT_FOREIGN_UNITS_MODE,
  DIFFICULTY_LEVELS,
  DIFFICULTY_PROFILES,
  DIFFICULTY_STORAGE_KEY,
  FOREIGN_UNITS_MODE_STORAGE_KEY,
  getAllowForeignUnits,
  getDefaultSlotLimit,
  getDefaultStartingCurrency,
  getDifficultyLevel,
  getDifficultyProfile,
  getEffectiveDpr,
  getForeignUnitsMode,
  getInfiniteResources,
  getInfiniteResourcesForLevel,
  getLimitedForeignWorlds,
  getNextUnlockedCity,
  getSlotLimitForLevel,
  getStartingCurrencyForLevel,
  getUnlockedCities,
  INFINITE_RESOURCES_STORAGE_KEY,
  INITIAL_UNLOCKED_CITY,
  isCityUnlocked,
  isDifficultyLevel,
  isForeignWorldAllowedInLimited,
  isLevelCustomized,
  LIMITED_FOREIGN_WORLDS_STORAGE_KEY,
  MAX_SLOTS,
  MAX_STARTING_CURRENCY,
  MIN_SLOTS,
  MIN_STARTING_CURRENCY,
  PROGRESSION_ORDER,
  resetAllLevelConfigs,
  resetLevelConfig,
  setAllowForeignUnits,
  setDifficultyLevel,
  setForeignUnitsMode,
  setInfiniteResources,
  setInfiniteResourcesForAllLevels,
  setInfiniteResourcesForLevel,
  setLimitedForeignWorlds,
  setSlotLimitForAllLevels,
  setSlotLimitForLevel,
  setStartingCurrencyForAllLevels,
  setStartingCurrencyForLevel,
} from '@/config'
import { clearMemoryCache } from '@/utils/storage'

describe('config layer', () => {
  it('exposes valid app config metadata', () => {
    expect(APP_CONFIG.version).toMatch(/^\d+\.\d+\.\d+/)
    expect(APP_CONFIG.defaultRealm).toBe('svartalfheim')
  })

  it('caps display effective DPR between 1 and 2', () => {
    const orig = window.devicePixelRatio
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 3 })
    expect(getEffectiveDpr()).toBe(2)
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1.5 })
    expect(getEffectiveDpr()).toBe(1.5)
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 0 })
    expect(getEffectiveDpr()).toBe(1)
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: orig })
  })

  it('manages difficulty profiles and persistence', () => {
    expect(getDifficultyLevel()).toBe(DEFAULT_DIFFICULTY)
    expect(isDifficultyLevel('hard')).toBe(true)
    expect(isDifficultyLevel('impossible')).toBe(false)

    const onChange = vi.fn()
    window.addEventListener('difficultysettingchanged', onChange)
    for (const diff of DIFFICULTY_LEVELS) {
      setDifficultyLevel(diff)
      expect(getDifficultyLevel()).toBe(diff)
      expect(getDifficultyProfile(diff)).toBe(DIFFICULTY_PROFILES[diff])
      expect(getDifficultyProfile()).toBe(DIFFICULTY_PROFILES[diff])
    }
    expect(onChange).toHaveBeenCalledTimes(DIFFICULTY_LEVELS.length)
    window.removeEventListener('difficultysettingchanged', onChange)

    // Invalid value falls back to default
    clearMemoryCache()
    localStorage.setItem(DIFFICULTY_STORAGE_KEY, 'corrupt')
    expect(getDifficultyLevel()).toBe(DEFAULT_DIFFICULTY)

    // Valid persisted value reads cleanly
    clearMemoryCache()
    localStorage.setItem(DIFFICULTY_STORAGE_KEY, 'extra_hard')
    expect(getDifficultyLevel()).toBe('extra_hard')
  })

  it('manages foreign units policy, legacy fallback, and limited worlds', () => {
    expect(getForeignUnitsMode()).toBe(DEFAULT_FOREIGN_UNITS_MODE)
    expect(getAllowForeignUnits()).toBe(false)

    setAllowForeignUnits(true)
    expect(getForeignUnitsMode()).toBe('allow')
    expect(getAllowForeignUnits()).toBe(true)

    setAllowForeignUnits(false)
    expect(getForeignUnitsMode()).toBe('disable')

    setForeignUnitsMode('limited')
    expect(getForeignUnitsMode()).toBe('limited')
    expect(getLimitedForeignWorlds()).toEqual(ALL_WORLD_IDS)
    expect(isForeignWorldAllowedInLimited('ASGARD')).toBe(true)

    setLimitedForeignWorlds(['svartalfheim', 'asgard'])
    expect(getLimitedForeignWorlds()).toEqual(['svartalfheim', 'asgard'])
    expect(isForeignWorldAllowedInLimited('asgard')).toBe(true)
    expect(isForeignWorldAllowedInLimited('midgard')).toBe(false)

    // Legacy boolean fallback
    clearMemoryCache()
    localStorage.removeItem(FOREIGN_UNITS_MODE_STORAGE_KEY)
    localStorage.setItem(ALLOW_FOREIGN_UNITS_STORAGE_KEY, 'true')
    expect(getForeignUnitsMode()).toBe('allow')

    clearMemoryCache()
    localStorage.setItem(ALLOW_FOREIGN_UNITS_STORAGE_KEY, 'false')
    expect(getForeignUnitsMode()).toBe('disable')

    // Corrupt limited worlds falls back to all worlds
    clearMemoryCache()
    localStorage.setItem(LIMITED_FOREIGN_WORLDS_STORAGE_KEY, '{broken')
    expect(getLimitedForeignWorlds()).toEqual(ALL_WORLD_IDS)

    clearMemoryCache()
    localStorage.setItem(LIMITED_FOREIGN_WORLDS_STORAGE_KEY, JSON.stringify(['midgard', 42]))
    expect(getLimitedForeignWorlds()).toEqual(['midgard'])
  })

  it('manages per-level slot limits, starting currency, infinite resources, and bulk updates', () => {
    expect(CONFIG_LEVELS.length).toBeGreaterThanOrEqual(7)
    expect(getDefaultSlotLimit(1)).toBeGreaterThanOrEqual(MIN_SLOTS)
    expect(getDefaultSlotLimit(7)).toBeLessThanOrEqual(MAX_SLOTS)
    expect(getDefaultStartingCurrency(1)).toBeGreaterThanOrEqual(MIN_STARTING_CURRENCY)
    expect(getDefaultStartingCurrency(99)).toBeGreaterThanOrEqual(MIN_STARTING_CURRENCY)
    expect(isLevelCustomized(1)).toBe(false)

    // Slot clamping
    setSlotLimitForLevel(1, 999)
    expect(getSlotLimitForLevel(1)).toBe(MAX_SLOTS)
    expect(isLevelCustomized(1)).toBe(true)
    setSlotLimitForLevel(1, -5)
    expect(getSlotLimitForLevel(1)).toBe(MIN_SLOTS)

    // Currency clamping
    setStartingCurrencyForLevel(1, 999999)
    expect(getStartingCurrencyForLevel(1)).toBe(MAX_STARTING_CURRENCY)
    setStartingCurrencyForLevel(1, -100)
    expect(getStartingCurrencyForLevel(1)).toBe(MIN_STARTING_CURRENCY)

    // Infinite resources per level & wrapper
    expect(getInfiniteResourcesForLevel(1)).toBe(false)
    expect(getInfiniteResources()).toBe(false)
    setInfiniteResourcesForLevel(1, true)
    expect(getInfiniteResourcesForLevel(1)).toBe(true)
    setInfiniteResources(true, 2)
    expect(getInfiniteResources(2)).toBe(true)
    expect(getInfiniteResourcesForLevel(2)).toBe(true)

    // Reset single level
    resetLevelConfig(1)
    expect(getSlotLimitForLevel(1)).toBe(getDefaultSlotLimit(1))
    expect(getStartingCurrencyForLevel(1)).toBe(getDefaultStartingCurrency(1))
    expect(getInfiniteResourcesForLevel(1)).toBe(false)

    // Bulk operations
    setSlotLimitForAllLevels(8)
    expect(getSlotLimitForLevel(3)).toBe(8)
    adjustSlotLimitForAllLevels(2)
    expect(getSlotLimitForLevel(3)).toBe(10)

    setStartingCurrencyForAllLevels(500)
    expect(getStartingCurrencyForLevel(4)).toBe(500)
    adjustStartingCurrencyForAllLevels(-100)
    expect(getStartingCurrencyForLevel(4)).toBe(400)

    setInfiniteResourcesForAllLevels(true)
    expect(getInfiniteResourcesForLevel(5)).toBe(true)
    setInfiniteResourcesForAllLevels(false)
    expect(getInfiniteResourcesForLevel(5)).toBe(false)

    setSlotLimitForLevel(1, 7)
    setStartingCurrencyForLevel(1, 300)
    setInfiniteResourcesForLevel(1, true)
    applyLevelConfigToAllLevels(1)
    expect(getSlotLimitForLevel(2)).toBe(7)
    expect(getStartingCurrencyForLevel(2)).toBe(300)
    expect(getInfiniteResourcesForLevel(2)).toBe(true)

    resetAllLevelConfigs()
    expect(isLevelCustomized(2)).toBe(false)
    expect(INFINITE_RESOURCES_STORAGE_KEY).toBe('ragnarok_infinite_resources')
  })

  it('tracks stronghold progression unlock rules', () => {
    expect(PROGRESSION_ORDER[0]).toBe(INITIAL_UNLOCKED_CITY)
    expect(getUnlockedCities()).toEqual([INITIAL_UNLOCKED_CITY])
    expect(isCityUnlocked(INITIAL_UNLOCKED_CITY)).toBe(true)
    expect(isCityUnlocked('nidavellir')).toBe(false)
    expect(getNextUnlockedCity(INITIAL_UNLOCKED_CITY)).toBeNull()
    expect(getNextUnlockedCity('unknown-city')).toBeNull()
  })
})
