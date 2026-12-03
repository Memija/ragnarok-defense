import { describe, expect, it, vi } from 'vitest'

import { setForeignUnitsMode } from '@/config'
import {
  clearMemoryCache,
  deleteMemoryCache,
  escapeHtml,
  formatSlugTitle,
  getBestPossibleMixLoadout,
  getDefenderSlotLimit,
  getMemoryCache,
  getRecommendedLoadout,
  getSavedLoadout,
  getSquadSynergies,
  getStoredObject,
  readStorageString,
  removeStorageItem,
  saveLoadout,
  scopeSvgIds,
  setMemoryCache,
  setStoredObject,
  writeStorageString,
} from '@/utils'

describe('utils layer', () => {
  it('escapes HTML, formats slugs, and scopes SVG IDs safely', () => {
    expect(escapeHtml(`<script>"a" & 'b'</script>`)).toBe(
      '&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;',
    )
    expect(formatSlugTitle('althjofs-wheel')).toBe('Althjofs Wheel')
    expect(formatSlugTitle('sindris_forge')).toBe('Sindris Forge')

    const svg =
      '<svg><defs><linearGradient id="g1"></linearGradient></defs><rect fill="url(#g1)"/><use href="#g1" xlink:href="#g1"/></svg>'
    const scoped1 = scopeSvgIds(svg)
    const scoped2 = scopeSvgIds(scoped1)
    expect(scoped1).toMatch(/id="g1-u\d+"/)
    expect(scoped1).toMatch(/url\(#g1-u\d+\)/)
    expect(scoped1).toMatch(/href="#g1-u\d+"/)
    expect(scoped2).not.toBe(scoped1)
    expect(scopeSvgIds('<svg><rect/></svg>')).toBe('<svg><rect/></svg>')
  })

  it('handles storage memory cache, JSON objects, storage events, and errors safely', () => {
    setMemoryCache('k1', 123)
    expect(getMemoryCache<number>('k1')).toBe(123)
    deleteMemoryCache('k1')
    expect(getMemoryCache<number>('k1')).toBeUndefined()

    writeStorageString('test_str', 'hello')
    expect(readStorageString('test_str')).toBe('hello')
    removeStorageItem('test_str')
    expect(readStorageString('test_str')).toBeNull()

    setStoredObject('test_obj', { a: 1, b: 2 })
    expect(getStoredObject<number>('test_obj')).toEqual({ a: 1, b: 2 })

    // Cross-tab storage event invalidates memory cache
    window.dispatchEvent(new StorageEvent('storage', { key: 'test_obj' }))
    expect(getMemoryCache('test_obj')).toBeUndefined()
    expect(getStoredObject<number>('test_obj')).toEqual({ a: 1, b: 2 })

    // Invalid JSON or non-object returns empty record
    clearMemoryCache()
    localStorage.setItem('bad_json', '{invalid')
    expect(getStoredObject('bad_json')).toEqual({})
    localStorage.setItem('arr_json', '[1,2,3]')
    expect(getStoredObject('arr_json')).toEqual({})

    // Error resilience when localStorage throws
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    const rmSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readStorageString('x')).toBeNull()
    expect(() => writeStorageString('x', '1')).not.toThrow()
    expect(() => removeStorageItem('x')).not.toThrow()
    getSpy.mockRestore()
    setSpy.mockRestore()
    rmSpy.mockRestore()
  })

  it('computes squad synergies and tactical presets across modes and slot limits', () => {
    setForeignUnitsMode('allow')
    const full = getSquadSynergies(
      ['sunflower', 'wallnut', 'repeater', 'snowpea', 'kernelpult', 'torchwood', 'cherrybomb'],
      'svartalfheim',
    )
    expect(full.hasEconomy).toBe(true)
    expect(full.hasTank).toBe(true)
    expect(full.hasDPS).toBe(true)
    expect(full.hasCrowdControl).toBe(true)
    expect(full.hasBurstAOE).toBe(true)
    expect(full.hasFlameBoost).toBe(true)
    expect(full.hasFreezeCombo).toBe(true)
    expect(full.synergyScore).toBe(100)

    const empty = getSquadSynergies([], 'midgard')
    expect(empty.synergyScore).toBe(0)

    // Presets
    expect(getBestPossibleMixLoadout(1, 'svartalfheim', 'best').length).toBe(
      getDefenderSlotLimit(1),
    )
    expect(getBestPossibleMixLoadout(7, 'svartalfheim', 'best').length).toBe(
      getDefenderSlotLimit(7),
    )
    expect(getBestPossibleMixLoadout(4, 'svartalfheim', 'heavy_attack')).toContain('repeater')
    expect(getBestPossibleMixLoadout(4, 'svartalfheim', 'fortified')).toContain('wallnut')
    expect(getBestPossibleMixLoadout(4, 'svartalfheim', 'balanced')).toEqual(
      getRecommendedLoadout(4, 'svartalfheim'),
    )

    // Native-only mode
    setForeignUnitsMode('disable')
    const nativeOnly = getRecommendedLoadout(4, 'svartalfheim')
    expect(nativeOnly.length).toBeGreaterThan(0)

    // Save & load loadout + sanitization
    setForeignUnitsMode('allow')
    saveLoadout(['sunflower_svartalfheim', 'peashooter', 'invalid_id'])
    const loaded = getSavedLoadout(1, 'svartalfheim')
    expect(loaded[0]).toBe('sunflower')
    expect(loaded[1]).toBe('peashooter')
    expect(loaded).not.toContain('invalid_id')

    // Corrupt / empty saved loadout falls back to recommended
    localStorage.setItem('ragnarok_selected_defenders', '{bad')
    expect(getSavedLoadout(1, 'svartalfheim')).toEqual(getRecommendedLoadout(1, 'svartalfheim'))

    localStorage.setItem('ragnarok_selected_defenders', '[]')
    expect(getSavedLoadout(1, 'svartalfheim')).toEqual(getRecommendedLoadout(1, 'svartalfheim'))

    localStorage.setItem('ragnarok_selected_defenders', JSON.stringify(['only_invalid']))
    expect(getSavedLoadout(1, 'svartalfheim')).toEqual(getRecommendedLoadout(1, 'svartalfheim'))
  })
})
