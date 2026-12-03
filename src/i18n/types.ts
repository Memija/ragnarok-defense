export type SupportedLang = 'en' | 'de' | 'id' | 'bs' | 'pl' | 'sr-Cyrl'

export type TranslationDictionary = Record<string, string>

export interface LocaleModule {
  dict: TranslationDictionary
  quotes: string[]
}

export interface LocaleMeta {
  code: SupportedLang
  label: string
  flag: string
  flagAlt: string
}
