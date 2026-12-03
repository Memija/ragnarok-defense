import { describe, expect, it } from 'vitest'

import {
  detectLang,
  ensureLocaleLoaded,
  getCurrentLang,
  getRatatoskrQuotes,
  isSupportedLang,
  LOADABLE_LOCALES,
  LOCALE_META,
  ratatoskrQuotes,
  setCurrentLang,
  SUPPORTED_LANGS,
  t,
  translations,
} from '@/i18n'

describe('i18n system', () => {
  it('maintains 100% translation key parity and Ratatoskr quotes across all supported locales', () => {
    expect(SUPPORTED_LANGS).toEqual(['en', 'de', 'id', 'bs', 'pl', 'sr-Cyrl'])
    expect(LOADABLE_LOCALES).toHaveLength(5)
    expect(Object.keys(LOCALE_META)).toHaveLength(6)

    const enKeys = Object.keys(translations.en).sort()
    expect(enKeys.length).toBeGreaterThan(100)

    for (const lang of SUPPORTED_LANGS) {
      expect(isSupportedLang(lang)).toBe(true)
      expect(translations[lang]).toBeDefined()
      const langKeys = Object.keys(translations[lang]).sort()
      expect(langKeys).toEqual(enKeys)

      for (const key of enKeys) {
        expect(translations[lang][key].trim().length).toBeGreaterThan(0)
      }

      const quotes = getRatatoskrQuotes(lang)
      expect(quotes.length).toBeGreaterThanOrEqual(5)
      expect(ratatoskrQuotes[lang]).toBe(quotes)
    }

    expect(isSupportedLang('xx')).toBe(false)
    expect(isSupportedLang(null)).toBe(false)
  })

  it('translates keys, falls back to English and raw key, and reacts to language changes', () => {
    setCurrentLang('en')
    expect(getCurrentLang()).toBe('en')
    expect(t('title')).toBe(translations.en.title)
    expect(t('title', 'de')).toBe(translations.de.title)
    expect(t('missing_translation_key_xyz')).toBe('missing_translation_key_xyz')
    expect(t('title', 'unsupported')).toBe(translations.en.title)

    // Language change event updates active language
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: 'pl' } }))
    expect(getCurrentLang()).toBe('pl')
    expect(getRatatoskrQuotes()).toBe(ratatoskrQuotes.pl)

    // Invalid detail falls back to detectLang()
    document.body.dataset.lang = 'bs'
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: 'invalid' } }))
    expect(getCurrentLang()).toBe('bs')

    // Reset to English
    setCurrentLang('en')
  })

  it('detects language from document attributes and localStorage', () => {
    delete document.body.dataset.lang
    document.documentElement.lang = ''
    localStorage.removeItem('ragnarok_lang')
    expect(detectLang()).toBe('en')

    localStorage.setItem('ragnarok_lang', 'id')
    expect(detectLang()).toBe('id')

    document.documentElement.lang = 'sr-Cyrl'
    expect(detectLang()).toBe('sr-Cyrl')

    document.body.dataset.lang = 'de'
    expect(detectLang()).toBe('de')
    document.documentElement.lang = 'en'
  })

  it('lazily loads non-English locales and deduplicates concurrent loads', async () => {
    const savedDe = translations.de
    delete translations.de

    await Promise.all([ensureLocaleLoaded('de'), ensureLocaleLoaded('de')])
    expect(translations.de).toBeDefined()
    expect(translations.de.title).toBe(savedDe.title)

    // Already loaded / English / unsupported are no-ops
    await ensureLocaleLoaded('en')
    await ensureLocaleLoaded('de')
    await ensureLocaleLoaded('xx')
  })
})
