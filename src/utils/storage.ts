const memoryCache = new Map<string, unknown>()

/**
 * Reads a cached value from the in-memory storage cache.
 * @param key - Storage key
 * @returns Cached value if present, otherwise undefined
 */
export function getMemoryCache<T>(key: string): T | undefined {
  return memoryCache.get(key) as T | undefined
}

/**
 * Stores a value in the in-memory storage cache.
 * @param key - Storage key
 * @param value - Value to cache
 */
export function setMemoryCache<T>(key: string, value: T): void {
  memoryCache.set(key, value)
}

/**
 * Removes a single key from the in-memory storage cache.
 * @param key - Storage key
 */
export function deleteMemoryCache(key: string): void {
  memoryCache.delete(key)
}

/**
 * Clears all entries from the in-memory storage cache (useful in tests and resets).
 */
export function clearMemoryCache(): void {
  memoryCache.clear()
}

/**
 * Safely reads a string value from localStorage without throwing on restricted environments.
 * @param key - Storage key
 * @returns Stored string or null
 */
export function readStorageString(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null
  } catch {
    return null
  }
}

/**
 * Safely writes a string value to localStorage without throwing on quota/privacy errors.
 * @param key - Storage key
 * @param value - Value to persist
 */
export function writeStorageString(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value)
    }
  } catch {
    // Storage unavailable (private mode / quota exceeded)
  }
}

/**
 * Safely removes a key from localStorage.
 * @param key - Storage key
 */
export function removeStorageItem(key: string): void {
  deleteMemoryCache(key)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key)
    }
  } catch {
    // Storage unavailable
  }
}

/**
 * Reads and caches a plain JSON object record from localStorage.
 * @param key - Storage key
 * @returns Parsed record object (empty object on missing/invalid JSON)
 */
export function getStoredObject<T>(key: string): Record<string, T> {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) as Record<string, T>
  }
  const raw = readStorageString(key)
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const record = parsed as Record<string, T>
        memoryCache.set(key, record)
        return record
      }
    } catch {
      // Fall through to empty object
    }
  }
  const empty: Record<string, T> = {}
  memoryCache.set(key, empty)
  return empty
}

/**
 * Persists a plain JSON object record to localStorage and updates the memory cache.
 * @param key - Storage key
 * @param obj - Record to persist
 */
export function setStoredObject<T>(key: string, obj: Record<string, T>): void {
  memoryCache.set(key, obj)
  writeStorageString(key, JSON.stringify(obj))
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key && memoryCache.has(event.key)) {
      memoryCache.delete(event.key)
    }
  })
}
