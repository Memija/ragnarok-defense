import type { LocaleMeta, SupportedLang } from './types'

export const SUPPORTED_LANGS: readonly SupportedLang[] = ['en', 'de', 'id', 'bs', 'pl', 'sr-Cyrl']

export const LOCALE_META: Record<SupportedLang, LocaleMeta> = {
  en: { code: 'en', label: 'English', flag: '/flags/gb.png', flagAlt: 'EN' },
  de: { code: 'de', label: 'Deutsch', flag: '/flags/de.png', flagAlt: 'DE' },
  id: { code: 'id', label: 'Bahasa Indonesia', flag: '/flags/id.png', flagAlt: 'ID' },
  bs: { code: 'bs', label: 'Bosanski', flag: '/flags/ba.png', flagAlt: 'BA' },
  pl: { code: 'pl', label: 'Polski', flag: '/flags/pl.png', flagAlt: 'PL' },
  'sr-Cyrl': { code: 'sr-Cyrl', label: 'Српски', flag: '/flags/rs.png', flagAlt: 'RS' },
}

/**
 * Type guard checking whether a language code is supported by the game.
 * @param lang - Candidate language code
 * @returns True if supported
 */
export function isSupportedLang(lang: string | null | undefined): lang is SupportedLang {
  return Boolean(lang && (SUPPORTED_LANGS as readonly string[]).includes(lang))
}
