import { describe, expect, it } from 'vitest'

import { setForeignUnitsMode, setLimitedForeignWorlds } from '@/config'
import {
  CANONICAL_WORLD_ORDER,
  CATEGORIES,
  CITY_LEVELS,
  createSvartalfheimLocations,
  DEFENDER_ICONS,
  DEFENDERS_LIST,
  DEFENDERS_MAP,
  getDefenderIcon,
  getDefenderInfo,
  getDefendersGroupedByWorld,
  getDefendersListForRealm,
  getLocalizedDefender,
  getLocalizedDefendersList,
  getLocalizedDefendersMap,
  getRawDefenderIcon,
  getRawDefenderInfo,
  getRealmCurrency,
  getRealmCurrencyName,
  getSunflowerForRealm,
  getWorldMeta,
  isCurrencyProducer,
  isDefenderAllowedInRealm,
  REALM_CURRENCIES,
  REALM_SUNFLOWERS,
  scopeSvgIds,
  WORLDS,
} from '@/data'

describe('data layer', () => {
  it('defines all nine realms, currencies, and categories consistently', () => {
    expect(CANONICAL_WORLD_ORDER).toHaveLength(9)
    expect(Object.keys(CATEGORIES).length).toBeGreaterThanOrEqual(4)

    for (const worldId of CANONICAL_WORLD_ORDER) {
      expect(WORLDS[worldId]).toBeDefined()
      expect(getWorldMeta(worldId)).toBe(WORLDS[worldId])
      expect(REALM_CURRENCIES[worldId]).toBeDefined()
      expect(getRealmCurrency(worldId)).toBe(REALM_CURRENCIES[worldId])
      expect(getRealmCurrencyName(worldId).length).toBeGreaterThan(0)
      expect(getSunflowerForRealm(worldId)).toBe(REALM_SUNFLOWERS[worldId])
    }

    // Fallback for unknown realm
    expect(getWorldMeta('unknown')).toBe(WORLDS.midgard)
    expect(getRealmCurrency('unknown')).toBe(REALM_CURRENCIES.midgard)
    expect(getRealmCurrencyName('unknown')).toBeTruthy()
    expect(getSunflowerForRealm('unknown')).toBe(REALM_SUNFLOWERS.midgard)
  })

  it('scopes inline SVG icons uniquely and handles raw lookups', () => {
    expect(Object.keys(DEFENDER_ICONS).length).toBeGreaterThanOrEqual(12)
    const raw = getRawDefenderIcon('peashooter')
    expect(raw).toContain('<svg')
    expect(getRawDefenderIcon('nonexistent')).toBe('⚔️')

    const iconA = getDefenderIcon('peashooter')
    const iconB = getDefenderIcon('peashooter')
    expect(iconA).toContain('<svg')
    expect(iconA).not.toBe(iconB)
    expect(scopeSvgIds('<div>no svg</div>')).toBe('<div>no svg</div>')
  })

  it('queries raw, localized, and realm-contextualized defenders', () => {
    expect(DEFENDERS_LIST.length).toBeGreaterThanOrEqual(12)
    expect(Object.keys(DEFENDERS_MAP).length).toBeGreaterThanOrEqual(DEFENDERS_LIST.length)

    // Currency producer detection
    expect(isCurrencyProducer(REALM_SUNFLOWERS.svartalfheim)).toBe(true)
    expect(isCurrencyProducer(DEFENDERS_MAP.peashooter)).toBe(false)

    // Raw lookup branches
    expect(getRawDefenderInfo('sunflower', 'svartalfheim')?.world).toBe('svartalfheim')
    expect(getRawDefenderInfo('sunflower')?.id).toBe('sunflower')
    expect(getRawDefenderInfo('sunflower_alfheim')?.world).toBe('alfheim')
    expect(getRawDefenderInfo('peashooter')).toBe(DEFENDERS_MAP.peashooter)
    expect(getRawDefenderInfo('missing_unit')).toBeUndefined()

    // Contextual list & maps
    const svList = getDefendersListForRealm('svartalfheim')
    expect(svList.some((d) => d.id === 'sunflower' && d.world === 'svartalfheim')).toBe(true)
    expect(svList.some((d) => d.id === 'sunflower_midgard')).toBe(true)
    expect(svList.some((d) => d.id === 'sunflower_alfheim')).toBe(true)

    const midgardList = getDefendersListForRealm('midgard')
    expect(midgardList.some((d) => d.id === 'sunflower_midgard')).toBe(false)

    expect(getLocalizedDefendersList('svartalfheim').length).toBe(svList.length)
    expect(getLocalizedDefendersList().length).toBe(DEFENDERS_LIST.length)

    const map = getLocalizedDefendersMap('svartalfheim')
    expect(map.sunflower).toBeDefined()
    expect(getLocalizedDefendersMap().peashooter).toBeDefined()

    const info = getDefenderInfo('sunflower_alfheim', 'svartalfheim')
    expect(info?.world).toBe('alfheim')
    expect(getDefenderInfo('peashooter', 'svartalfheim', false)?.icon).toBe(
      DEFENDERS_MAP.peashooter.icon,
    )
    expect(getDefenderInfo('unknown_id')).toBeUndefined()

    const customLoc = getLocalizedDefender({
      ...DEFENDERS_MAP.peashooter,
      id: 'custom_unit_xyz',
      origin: 'CustomOrigin',
    })
    expect(customLoc.name).toBe(DEFENDERS_MAP.peashooter.name)
  })

  it('enforces foreign-units realm filtering and world grouping', () => {
    setForeignUnitsMode('allow')
    expect(isDefenderAllowedInRealm('peashooter', 'svartalfheim')).toBe(true)

    setForeignUnitsMode('disable')
    expect(isDefenderAllowedInRealm('sunflower', 'svartalfheim')).toBe(true)
    expect(isDefenderAllowedInRealm('unknown', 'svartalfheim')).toBe(false)

    // Native Svartalfheim unit vs foreign unit
    const svNative = DEFENDERS_LIST.find((d) => d.world === 'svartalfheim')
    const foreignUnit = DEFENDERS_LIST.find(
      (d) => d.world !== 'svartalfheim' && !isCurrencyProducer(d),
    )
    if (svNative) {
      expect(isDefenderAllowedInRealm(svNative.id, 'svartalfheim')).toBe(true)
    }
    if (foreignUnit) {
      expect(isDefenderAllowedInRealm(foreignUnit.id, 'svartalfheim')).toBe(false)
      setForeignUnitsMode('limited')
      setLimitedForeignWorlds([foreignUnit.world])
      expect(isDefenderAllowedInRealm(foreignUnit.id, 'svartalfheim')).toBe(true)
      setLimitedForeignWorlds([])
      expect(isDefenderAllowedInRealm(foreignUnit.id, 'svartalfheim')).toBe(false)
    }

    const groups = getDefendersGroupedByWorld('svartalfheim')
    expect(groups.length).toBeGreaterThan(0)
    expect(groups[0].isHomeWorld).toBe(true)
    expect(groups[0].world.id).toBe('svartalfheim')
  })

  it('builds Svartalfheim campaign stronghold nodes with matching level indices', () => {
    const locations = createSvartalfheimLocations()
    expect(locations).toHaveLength(7)
    expect(Object.keys(CITY_LEVELS)).toHaveLength(7)
    for (const loc of locations) {
      expect(CITY_LEVELS[loc.id]).toBeGreaterThanOrEqual(1)
      expect(loc.name.length).toBeGreaterThan(0)
      expect(loc.px).toBeGreaterThanOrEqual(0)
      expect(loc.px).toBeLessThanOrEqual(1)
      expect(loc.py).toBeGreaterThanOrEqual(0)
      expect(loc.py).toBeLessThanOrEqual(1)
    }
  })
})
