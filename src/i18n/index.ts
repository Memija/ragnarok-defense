import { readStorageString } from '@/utils/storage'

import {
  ensureLocaleLoaded,
  LOADABLE_LOCALES,
  ratatoskrQuotes,
  registerLocale,
  translations,
} from './locale-loader'
import { isSupportedLang, LOCALE_META, SUPPORTED_LANGS } from './locale-meta'
import type { LocaleMeta, LocaleModule, SupportedLang, TranslationDictionary } from './types'

export {
  ensureLocaleLoaded,
  isSupportedLang,
  LOADABLE_LOCALES,
  LOCALE_META,
  ratatoskrQuotes,
  registerLocale,
  SUPPORTED_LANGS,
  translations,
}
export type { LocaleMeta, LocaleModule, SupportedLang, TranslationDictionary }

let cachedCurrentLang: SupportedLang = 'en'

/**
 * Resolves the active language from document attributes or localStorage, defaulting to English.
 * @returns Active supported language code
 */
export function detectLang(): SupportedLang {
  if (typeof document !== 'undefined') {
    const docLang = document.body?.dataset?.lang || document.documentElement?.lang
    if (isSupportedLang(docLang)) {
      return docLang
    }
  }
  const saved = readStorageString('ragnarok_lang')
  if (isSupportedLang(saved)) {
    return saved
  }
  return 'en'
}

cachedCurrentLang = detectLang()

if (typeof window !== 'undefined') {
  window.addEventListener('languagechange', (event: Event) => {
    const detail = (event as CustomEvent<{ lang?: string }>).detail
    const lang = detail?.lang
    if (isSupportedLang(lang)) {
      cachedCurrentLang = lang
    } else {
      cachedCurrentLang = detectLang()
    }
  })
}

/**
 * Sets the active in-memory locale used by `t()` and `getRatatoskrQuotes()`.
 * @param lang - Supported language code
 */
export function setCurrentLang(lang: SupportedLang): void {
  if (isSupportedLang(lang)) {
    cachedCurrentLang = lang
  }
}

/**
 * Returns the currently active language code.
 * @returns Active supported language code
 */
export function getCurrentLang(): SupportedLang {
  return cachedCurrentLang
}

/**
 * Translates a flat localization key into the active (or explicitly requested) language.
 * Falls back to English and then to the raw key if missing.
 * @param key - Translation key
 * @param lang - Optional explicit language override
 * @returns Localized string
 */
export function t(key: string, lang?: string): string {
  const current = lang || cachedCurrentLang
  const dict = translations[current] || translations.en
  return dict[key] || translations.en?.[key] || key
}

/**
 * Returns Ratatoskr's localized world-tree chatter quotes.
 * @param lang - Optional explicit language override
 * @returns Array of localized quotes
 */
export function getRatatoskrQuotes(lang?: string): string[] {
  const current = lang || getCurrentLang()
  return ratatoskrQuotes[current] || ratatoskrQuotes.en
}
