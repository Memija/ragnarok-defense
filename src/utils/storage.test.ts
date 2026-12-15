import { describe, expect, it, vi } from 'vitest'

import {
  clearMemoryCache,
  deleteMemoryCache,
  getMemoryCache,
  getStoredObject,
  readStorageString,
  removeStorageItem,
  setMemoryCache,
  setStoredObject,
  writeStorageString,
} from '@/utils/storage'

describe('storage utilities', () => {
  describe('memory cache helpers', () => {
    it('reads, writes, deletes individual keys, and clears all entries', () => {
      expect(getMemoryCache<number>('missing')).toBeUndefined()

      setMemoryCache('k1', 123)
      setMemoryCache('k2', 'hello')
      expect(getMemoryCache<number>('k1')).toBe(123)
      expect(getMemoryCache<string>('k2')).toBe('hello')

      deleteMemoryCache('k1')
      expect(getMemoryCache<number>('k1')).toBeUndefined()
      expect(getMemoryCache<string>('k2')).toBe('hello')

      clearMemoryCache()
      expect(getMemoryCache<string>('k2')).toBeUndefined()
    })
  })

  describe('string storage helpers', () => {
    it('reads, writes, and removes string entries while invalidating memory cache', () => {
      expect(readStorageString('missing_key')).toBeNull()

      writeStorageString('test_str', 'hello')
      expect(readStorageString('test_str')).toBe('hello')

      setMemoryCache('test_str', 'cached_value')
      removeStorageItem('test_str')
      expect(readStorageString('test_str')).toBeNull()
      expect(getMemoryCache('test_str')).toBeUndefined()
    })

    it('swallows storage exceptions when localStorage is blocked or full', () => {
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

    it('handles environments where localStorage is undefined', () => {
      vi.stubGlobal('localStorage', undefined)
      try {
        expect(readStorageString('missing')).toBeNull()
        expect(() => writeStorageString('missing', 'val')).not.toThrow()
        expect(() => removeStorageItem('missing')).not.toThrow()
      } finally {
        vi.unstubAllGlobals()
      }
    })
  })

  describe('JSON record storage helpers', () => {
    it('persists, reads, and serves cached plain object records', () => {
      setStoredObject('test_obj', { a: 1, b: 2 })
      expect(getStoredObject<number>('test_obj')).toEqual({ a: 1, b: 2 })

      // Subsequent reads hit memory cache without calling localStorage.getItem
      const getSpy = vi.spyOn(Storage.prototype, 'getItem')
      expect(getStoredObject<number>('test_obj')).toEqual({ a: 1, b: 2 })
      expect(getSpy).not.toHaveBeenCalled()
      getSpy.mockRestore()

      // Cache miss reloads from localStorage
      clearMemoryCache()
      expect(getStoredObject<number>('test_obj')).toEqual({ a: 1, b: 2 })
    })

    it('returns an empty record on missing, malformed, or non-object JSON values', () => {
      expect(getStoredObject('never_saved')).toEqual({})

      clearMemoryCache()
      localStorage.setItem('bad_json', '{invalid')
      expect(getStoredObject('bad_json')).toEqual({})

      localStorage.setItem('arr_json', '[1,2,3]')
      expect(getStoredObject('arr_json')).toEqual({})

      localStorage.setItem('null_json', 'null')
      expect(getStoredObject('null_json')).toEqual({})

      localStorage.setItem('primitive_json', '"hello"')
      expect(getStoredObject('primitive_json')).toEqual({})
    })

    it('strips prototype-pollution keys on both read and write', () => {
      localStorage.setItem(
        'polluted_read',
        '{"__proto__":{"polluted":true},"constructor":1,"prototype":2,"safe":42}',
      )
      const sanitizedRead = getStoredObject<number>('polluted_read')
      expect(sanitizedRead).toEqual({ safe: 42 })
      expect(Object.hasOwn(sanitizedRead, 'constructor')).toBe(false)
      expect(Object.hasOwn(sanitizedRead, 'prototype')).toBe(false)
      expect(({} as { polluted?: boolean }).polluted).toBeUndefined()

      const unsafeInput = JSON.parse(
        '{"__proto__":{"polluted":true},"constructor":1,"prototype":2,"ok":7}',
      ) as Record<string, number>
      setStoredObject('polluted_write', unsafeInput)
      expect(getStoredObject<number>('polluted_write')).toEqual({ ok: 7 })
      expect(localStorage.getItem('polluted_write')).toBe('{"ok":7}')
    })

    it('does not throw when persisting a non-serializable circular object', () => {
      const circular: Record<string, unknown> = {}
      circular.self = circular
      expect(() => setStoredObject('circular_obj', circular)).not.toThrow()
      expect(getMemoryCache('circular_obj')).toBeDefined()
    })
  })

  describe('cross-tab storage event invalidation', () => {
    it('invalidates only the modified key and ignores uncached keys', () => {
      setStoredObject('tab_a', { score: 10 })
      setMemoryCache('tab_b', 'keep')

      window.dispatchEvent(new StorageEvent('storage', { key: 'uncached_key' }))
      expect(getMemoryCache('tab_a')).toEqual({ score: 10 })
      expect(getMemoryCache('tab_b')).toBe('keep')

      window.dispatchEvent(new StorageEvent('storage', { key: 'tab_a' }))
      expect(getMemoryCache('tab_a')).toBeUndefined()
      expect(getMemoryCache('tab_b')).toBe('keep')
      expect(getStoredObject<number>('tab_a')).toEqual({ score: 10 })
    })

    it('clears the entire memory cache when storage is cleared (key === null)', () => {
      setMemoryCache('a', 1)
      setMemoryCache('b', 2)

      window.dispatchEvent(new StorageEvent('storage', { key: null }))
      expect(getMemoryCache('a')).toBeUndefined()
      expect(getMemoryCache('b')).toBeUndefined()
    })
  })
})
