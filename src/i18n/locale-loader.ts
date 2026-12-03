import { isSupportedLang } from './locale-meta'
import { dict as enDict, quotes as enQuotes } from './locales/en'
import type { LocaleModule, SupportedLang, TranslationDictionary } from './types'

type LocaleLoader = () => Promise<LocaleModule>

const LOADERS: Record<Exclude<SupportedLang, 'en'>, LocaleLoader> = {
  de: () => import('./locales/de'),
  id: () => import('./locales/id'),
  bs: () => import('./locales/bs'),
  pl: () => import('./locales/pl'),
  'sr-Cyrl': () => import('./locales/sr-Cyrl'),
}

export const LOADABLE_LOCALES = Object.keys(LOADERS) as Exclude<SupportedLang, 'en'>[]

export const translations: Record<string, TranslationDictionary> = {
  en: enDict,
}

export const ratatoskrQuotes: Record<string, string[]> = {
  en: enQuotes,
}

const pendingLoads: Partial<Record<SupportedLang, Promise<void>>> = {}

/**
 * Lazily loads a non-English locale chunk once. Concurrent calls share the same request.
 * @param lang - Target locale code
 */
export async function ensureLocaleLoaded(lang: string): Promise<void> {
  if (!isSupportedLang(lang) || lang === 'en' || translations[lang]) {
    return
  }
  const existing = pendingLoads[lang]
  if (existing) {
    return existing
  }

  const loadPromise = LOADERS[lang]()
    .then((mod) => {
      translations[lang] = mod.dict
      ratatoskrQuotes[lang] = mod.quotes
    })
    .finally(() => {
      delete pendingLoads[lang]
    })

  pendingLoads[lang] = loadPromise
  return loadPromise
}

/**
 * Registers pre-loaded locale dictionaries synchronously (useful in unit tests).
 * @param locale - Locale code
 * @param mod - Dictionary and quotes module
 */
export function registerLocale(locale: SupportedLang, mod: LocaleModule): void {
  translations[locale] = mod.dict
  ratatoskrQuotes[locale] = mod.quotes
}
