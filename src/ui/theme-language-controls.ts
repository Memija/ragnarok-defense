import { SoundManager } from '@/engine/audio'
import { ensureLocaleLoaded, isSupportedLang, setCurrentLang, translations } from '@/i18n'
import { readStorageString, writeStorageString } from '@/utils/storage'

export interface ThemeLanguageCallbacks {
  onLanguageApplied(): void
  onScheduleCloseSettings(): void
  onCancelPendingClose(): void
}

export interface ThemeLanguageHandle {
  closeLanguageDropdown(): void
  applyLanguage(lang: string): Promise<void>
}

function getActiveDictionary(): Record<string, string> {
  const lang = document.body.dataset.lang || 'en'
  return translations[lang] || translations.en
}

function updateThemeButton(btn: HTMLElement, theme: string, dict: Record<string, string>): void {
  let text = dict.themeSystem
  let hint = dict.switchToLightMode || dict.toggleTheme || 'Toggle Theme'
  if (theme === 'light') {
    text = dict.themeLight
    hint = dict.switchToDarkMode || dict.toggleTheme || 'Toggle Theme'
  } else if (theme === 'dark') {
    text = dict.themeDark
    hint = dict.switchToSystemTheme || dict.toggleTheme || 'Toggle Theme'
  }

  btn.setAttribute('title', hint)
  const innerSpan = btn.querySelector('.theme-btn-text')
  if (innerSpan) {
    innerSpan.textContent = text
  } else {
    btn.textContent = text
  }
}

function applyThemeToBody(): void {
  const theme = document.body.dataset.theme || 'system'
  if (theme === 'system') {
    const prefersLight = !window.matchMedia('(prefers-color-scheme: dark)').matches
    document.body.dataset.activeTheme = prefersLight ? 'light' : 'dark'
  } else {
    document.body.dataset.activeTheme = theme
  }
  window.dispatchEvent(
    new CustomEvent('ragnarok-theme-changed', {
      detail: { activeTheme: document.body.dataset.activeTheme },
    }),
  )
}

function syncDocumentTranslations(dict: Record<string, string>): void {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n')
    if (key && dict[key]) {
      el.textContent = dict[key]
    }
  })
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title')
    if (key && dict[key]) {
      el.setAttribute('title', dict[key])
    }
  })
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria')
    if (key && dict[key]) {
      el.setAttribute('aria-label', dict[key])
    }
  })
}

/**
 * Initializes theme switching (system/light/dark) and the custom i18n language dropdown.
 * @param callbacks - Integration hooks with Settings modal lifecycle
 * @returns Handle exposing dropdown close and language application helpers
 */
export function initThemeAndLanguageControls(
  callbacks: ThemeLanguageCallbacks,
): ThemeLanguageHandle {
  const soundManager = SoundManager.getInstance()
  const themeToggleBtn = document.getElementById('theme-toggle')

  const savedTheme = readStorageString('ragnarok_theme') || 'system'
  document.body.dataset.theme = savedTheme
  applyThemeToBody()

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (document.body.dataset.theme === 'system') {
      applyThemeToBody()
    }
  })

  const applyLanguage = async (lang: string): Promise<void> => {
    const safeLang = isSupportedLang(lang) ? lang : 'en'
    await ensureLocaleLoaded(safeLang)
    setCurrentLang(safeLang)
    const dict = translations[safeLang] || translations.en
    document.body.dataset.lang = safeLang
    document.documentElement.lang = safeLang
    writeStorageString('ragnarok_lang', safeLang)

    syncDocumentTranslations(dict)

    if (themeToggleBtn) {
      updateThemeButton(themeToggleBtn, document.body.dataset.theme || 'system', dict)
    }

    callbacks.onLanguageApplied()
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: safeLang } }))
  }

  if (themeToggleBtn) {
    updateThemeButton(
      themeToggleBtn,
      document.body.dataset.theme || 'system',
      getActiveDictionary(),
    )
    themeToggleBtn.addEventListener('click', () => {
      soundManager.playClick()
      callbacks.onCancelPendingClose()
      const currentTheme = document.body.dataset.theme || 'system'
      const nextTheme =
        currentTheme === 'dark' ? 'system' : currentTheme === 'system' ? 'light' : 'dark'
      document.body.dataset.theme = nextTheme
      writeStorageString('ragnarok_theme', nextTheme)
      updateThemeButton(themeToggleBtn, nextTheme, getActiveDictionary())
      applyThemeToBody()
    })
  }

  let closeLanguageDropdown: () => void = () => {}
  const customSelect = document.getElementById('lang-select')
  const savedLang = readStorageString('ragnarok_lang') || 'en'

  if (customSelect) {
    const selected = customSelect.querySelector<HTMLElement>('.select-selected')
    const itemsList = customSelect.querySelector<HTMLElement>('.select-items')
    const items = itemsList ? Array.from(itemsList.querySelectorAll<HTMLElement>('div')) : []
    const parentRow = customSelect.closest('.settings-row')

    closeLanguageDropdown = () => {
      itemsList?.classList.add('select-hide')
      customSelect.classList.remove('is-open')
      parentRow?.classList.remove('is-open')
      selected?.classList.remove('select-arrow-active')
      selected?.setAttribute('aria-expanded', 'false')
    }

    const toggleLanguageDropdown = () => {
      if (!itemsList) {
        return
      }
      const isHidden = itemsList.classList.contains('select-hide')
      if (isHidden) {
        itemsList.classList.remove('select-hide')
        customSelect.classList.add('is-open')
        parentRow?.classList.add('is-open')
        selected?.classList.add('select-arrow-active')
        selected?.setAttribute('aria-expanded', 'true')
      } else {
        closeLanguageDropdown()
      }
    }

    const syncSelectedLangOption = (activeLang: string) => {
      items.forEach((opt) => {
        const isCurrent = opt.dataset.lang === activeLang
        opt.classList.toggle('is-selected', isCurrent)
        opt.setAttribute('aria-selected', isCurrent ? 'true' : 'false')
      })
    }

    const savedOption = customSelect.querySelector<HTMLElement>(`[data-lang="${savedLang}"]`)
    if (savedOption && selected) {
      selected.innerHTML = savedOption.innerHTML
      selected.dataset.lang = savedLang
    }
    syncSelectedLangOption(savedLang)
    void applyLanguage(savedLang)

    selected?.addEventListener('click', (event) => {
      event.stopPropagation()
      soundManager.playClick()
      toggleLanguageDropdown()
    })
    selected?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        soundManager.playClick()
        toggleLanguageDropdown()
      }
    })

    items.forEach((item) => {
      item.addEventListener('click', () => {
        const lang = item.dataset.lang || 'en'
        if (selected) {
          selected.innerHTML = item.innerHTML
          selected.dataset.lang = lang
        }
        syncSelectedLangOption(lang)
        closeLanguageDropdown()
        void applyLanguage(lang)
        callbacks.onScheduleCloseSettings()
      })
    })

    document.addEventListener('click', () => {
      closeLanguageDropdown()
    })
  } else {
    void applyLanguage(savedLang)
  }

  return {
    closeLanguageDropdown: () => closeLanguageDropdown(),
    applyLanguage,
  }
}
