import { describe, expect, it } from 'vitest'

import { setForeignUnitsMode, setLimitedForeignWorlds, setSlotLimitForLevel } from '@/config'
import {
  getBestPossibleMixLoadout,
  getDefenderSlotLimit,
  getRecommendedLoadout,
  getSavedLoadout,
  LOADOUT_STORAGE_KEY,
  saveLoadout,
} from '@/utils/loadout-presets'

describe('loadout-presets utilities', () => {
  describe('preset generation and slot limits', () => {
    it('builds compact (<= 6 slots) and extended (> 6 slots) best mixes cleanly', () => {
      setForeignUnitsMode('allow')

      const compact = getBestPossibleMixLoadout(1, 'svartalfheim', 'best')
      expect(compact.length).toBe(getDefenderSlotLimit(1))
      expect(compact[0]).toBe('sunflower')
      expect(compact).toContain('peashooter')

      setSlotLimitForLevel(7, 8)
      const extended = getBestPossibleMixLoadout(7, 'svartalfheim', 'best')
      expect(extended.length).toBe(8)
      expect(extended[0]).toBe('sunflower')
      expect(extended[2]).toBe('repeater')
      expect(new Set(extended).size).toBe(extended.length)
    })

    it('supports heavy_attack, fortified, and balanced tactical presets', () => {
      setForeignUnitsMode('allow')

      const heavy = getBestPossibleMixLoadout(4, 'svartalfheim', 'heavy_attack')
      expect(heavy).toContain('repeater')
      expect(heavy).toContain('torchwood')

      const fortified = getBestPossibleMixLoadout(4, 'svartalfheim', 'fortified')
      expect(fortified).toContain('wallnut')
      expect(fortified).toContain('snowpea')

      const balanced = getBestPossibleMixLoadout(4, 'svartalfheim', 'balanced')
      expect(balanced).toEqual(getRecommendedLoadout(4, 'svartalfheim'))
    })

    it('respects native-only (disable) and limited foreign-world policies', () => {
      setForeignUnitsMode('disable')
      const nativeRec = getRecommendedLoadout(4, 'svartalfheim')
      expect(nativeRec.length).toBeGreaterThan(0)
      expect(nativeRec).not.toContain('einherjar')

      const nativeBest = getBestPossibleMixLoadout(4, 'svartalfheim', 'best')
      expect(nativeBest.length).toBeGreaterThan(0)
      expect(nativeBest).not.toContain('einherjar')

      setForeignUnitsMode('limited')
      setLimitedForeignWorlds(['asgard'])
      const withAsgard = getRecommendedLoadout(10, 'svartalfheim')
      expect(withAsgard).toContain('einherjar')
    })

    it('selects host sunflower in Midgard and falls back cleanly across realms', () => {
      setForeignUnitsMode('allow')
      const midgardMix = getBestPossibleMixLoadout(4, 'midgard', 'best')
      expect(midgardMix[0]).toBe('sunflower')

      const defaultMix = getBestPossibleMixLoadout(4)
      expect(defaultMix[0]).toBe('sunflower')
    })
  })

  describe('saved loadout persistence and sanitization', () => {
    it('deduplicates entries on save and normalizes host sunflower aliases on load', () => {
      setForeignUnitsMode('allow')
      saveLoadout([
        'sunflower_svartalfheim',
        'sunflower',
        'peashooter',
        'peashooter',
        '',
        'invalid_id',
        'toString',
        'constructor',
      ])

      const loaded = getSavedLoadout(1, 'svartalfheim')
      expect(loaded[0]).toBe('sunflower')
      expect(loaded[1]).toBe('peashooter')
      expect(new Set(loaded).size).toBe(loaded.length)
      expect(loaded.length).toBe(getDefenderSlotLimit(1))
      expect(loaded).not.toContain('invalid_id')
      expect(loaded).not.toContain('toString')
      expect(loaded).not.toContain('constructor')
    })

    it('filters disallowed foreign units and backfills with recommended native units', () => {
      setForeignUnitsMode('disable')
      localStorage.setItem(LOADOUT_STORAGE_KEY, JSON.stringify(['einherjar', 'sunflower']))

      const nativeLoaded = getSavedLoadout(1, 'svartalfheim')
      expect(nativeLoaded).not.toContain('einherjar')
      expect(nativeLoaded).toContain('sunflower')
      expect(new Set(nativeLoaded).size).toBe(nativeLoaded.length)
    })

    it('falls back to recommended loadout on missing, corrupt, empty, or invalid storage values', () => {
      setForeignUnitsMode('allow')
      const expected = getRecommendedLoadout(1, 'svartalfheim')

      expect(getSavedLoadout(1, 'svartalfheim')).toEqual(expected)

      localStorage.setItem(LOADOUT_STORAGE_KEY, '{bad-json')
      expect(getSavedLoadout(1, 'svartalfheim')).toEqual(expected)

      localStorage.setItem(LOADOUT_STORAGE_KEY, '[]')
      expect(getSavedLoadout(1, 'svartalfheim')).toEqual(expected)

      localStorage.setItem(LOADOUT_STORAGE_KEY, '{"not":"an-array"}')
      expect(getSavedLoadout(1, 'svartalfheim')).toEqual(expected)

      localStorage.setItem(
        LOADOUT_STORAGE_KEY,
        JSON.stringify(['only_invalid', 'toString', 'constructor', 42, null]),
      )
      expect(getSavedLoadout(1, 'svartalfheim')).toEqual(expected)
    })

    it('truncates saved loadouts that exceed the active level slot limit', () => {
      setForeignUnitsMode('allow')
      setSlotLimitForLevel(1, 3)
      saveLoadout(['sunflower', 'peashooter', 'wallnut', 'snowpea', 'repeater'])

      expect(getSavedLoadout(1, 'svartalfheim')).toEqual(['sunflower', 'peashooter', 'wallnut'])
    })
  })
})
