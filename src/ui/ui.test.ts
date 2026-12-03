import { describe, expect, it, vi } from 'vitest'

import {
  getDifficultyLevel,
  getForeignUnitsMode,
  getInfiniteResourcesForLevel,
  getSlotLimitForLevel,
  getStartingCurrencyForLevel,
  setForeignUnitsMode,
} from '@/config'
import { SoundManager } from '@/engine/audio'
import { mountAppDom } from '@/test/dom-fixture'
import { initUI } from '@/ui'
import { ForeignWorldsModal } from '@/ui/foreign-worlds-modal'

describe('UI settings and modals', () => {
  it('opens/closes Settings modal, switches tabs, handles backdrop and Escape key', () => {
    mountAppDom()
    const pause = vi.fn()
    const resume = vi.fn()
    window.__getGame = () =>
      ({
        gameState: 'playing',
        isPaused: false,
        level: 2,
        realm: 'svartalfheim',
        city: 'althjofs-wheel',
        pause,
        resume,
        stop: vi.fn(),
        resize: vi.fn(),
        startNextBattle: vi.fn(),
      }) as unknown as ReturnType<NonNullable<typeof window.__getGame>>

    initUI()

    const settingsBtn = document.getElementById('settings-btn') as HTMLButtonElement
    const settingsModal = document.getElementById('settings-modal') as HTMLElement
    const closeBtn = document.getElementById('close-settings-btn') as HTMLButtonElement
    const doneBtn = document.getElementById('done-settings-btn') as HTMLButtonElement
    const backdrop = settingsModal.querySelector('.settings-modal-backdrop') as HTMLElement

    expect(settingsModal.classList.contains('hidden')).toBe(true)
    settingsBtn.click()
    expect(settingsModal.classList.contains('hidden')).toBe(false)
    expect(pause).toHaveBeenCalled()

    // Switch tabs
    const gameplayTab = document.getElementById('tab-gameplay') as HTMLButtonElement
    const levelsTab = document.getElementById('tab-levels') as HTMLButtonElement
    const audioTab = document.getElementById('tab-audio') as HTMLButtonElement
    gameplayTab.click()
    expect(gameplayTab.getAttribute('aria-selected')).toBe('true')
    expect(document.getElementById('pane-gameplay')?.classList.contains('active')).toBe(true)

    levelsTab.click()
    expect(levelsTab.getAttribute('aria-selected')).toBe('true')

    audioTab.click()
    expect(audioTab.getAttribute('aria-selected')).toBe('true')

    // Close via close button
    closeBtn.click()
    expect(settingsModal.classList.contains('hidden')).toBe(true)
    expect(resume).toHaveBeenCalled()

    // Open via global hook with initial tab and close via Escape
    window.__openSettings?.('levels')
    expect(settingsModal.classList.contains('hidden')).toBe(false)
    expect(levelsTab.getAttribute('aria-selected')).toBe('true')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(settingsModal.classList.contains('hidden')).toBe(true)

    // Open via toggle button, close via backdrop & done button
    settingsBtn.click()
    backdrop.click()
    expect(settingsModal.classList.contains('hidden')).toBe(true)

    settingsBtn.click()
    doneBtn.click()
    expect(settingsModal.classList.contains('hidden')).toBe(true)

    // Toggle close by clicking settingsBtn while open
    settingsBtn.click()
    settingsBtn.click()
    expect(settingsModal.classList.contains('hidden')).toBe(true)
  })

  it('controls sound mute, volume slider, and keyboard M shortcut', () => {
    mountAppDom()
    initUI()
    const sm = SoundManager.getInstance()

    const soundToggle = document.getElementById('sound-toggle') as HTMLButtonElement
    const muteBtn = document.getElementById('volume-mute-btn') as HTMLButtonElement
    const slider = document.getElementById('master-volume-slider') as HTMLInputElement
    const badge = document.getElementById('volume-percent-display') as HTMLElement

    expect(sm.isMuted).toBe(false)
    soundToggle.click()
    expect(sm.isMuted).toBe(true)
    expect(badge.textContent).toBe('0%')

    muteBtn.click()
    expect(sm.isMuted).toBe(false)

    // Slider change to 0 sets volume to 0, positive restores volume
    slider.value = '0'
    slider.dispatchEvent(new Event('input'))
    expect(sm.volume).toBe(0)
    expect(badge.textContent).toBe('0%')

    slider.value = '65'
    slider.dispatchEvent(new Event('input'))
    expect(sm.isMuted).toBe(false)
    expect(Math.round(sm.volume * 100)).toBe(65)
    expect(badge.textContent).toBe('65%')

    slider.dispatchEvent(new Event('change'))

    // Keyboard M toggles mute when not focused in input
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }))
    expect(sm.isMuted).toBe(true)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'M' }))
    expect(sm.isMuted).toBe(false)
  })

  it('switches themes and languages cleanly', async () => {
    mountAppDom()
    initUI()

    const themeBtn = document.getElementById('theme-toggle') as HTMLButtonElement
    themeBtn.click()
    expect(document.body.dataset.activeTheme).toBe('light')
    themeBtn.click()
    expect(document.body.dataset.activeTheme).toBe('dark')

    // Language dropdown open, select German, and close outside click
    const langSelect = document.getElementById('lang-select') as HTMLElement
    const selected = langSelect.querySelector('.select-selected') as HTMLElement
    const deOption = langSelect.querySelector('[data-lang="de"]') as HTMLElement

    selected.click()
    expect(selected.getAttribute('aria-expanded')).toBe('true')
    deOption.click()
    await Promise.resolve()
    await Promise.resolve()
    expect(document.body.dataset.lang).toBe('de')
    expect(document.documentElement.lang).toBe('de')

    // Keyboard toggle on custom select
    selected.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    document.body.click()
    expect(selected.getAttribute('aria-expanded')).toBe('false')
  })

  it('updates difficulty, foreign units policy, and ForeignWorldsModal', async () => {
    mountAppDom()
    initUI()

    const hardBtn = document.querySelector<HTMLButtonElement>('[data-difficulty="hard"]')
    const extraHardBtn = document.querySelector<HTMLButtonElement>('[data-difficulty="extra_hard"]')
    hardBtn?.click()
    expect(getDifficultyLevel()).toBe('hard')
    extraHardBtn?.click()
    expect(getDifficultyLevel()).toBe('extra_hard')

    const allowBtn = document.querySelector<HTMLButtonElement>('[data-mode="allow"]')
    const limitedBtn = document.querySelector<HTMLButtonElement>('[data-mode="limited"]')
    const disableBtn = document.querySelector<HTMLButtonElement>('[data-mode="disable"]')

    allowBtn?.click()
    expect(getForeignUnitsMode()).toBe('allow')

    limitedBtn?.click()
    expect(getForeignUnitsMode()).toBe('limited')
    await new Promise((r) => setTimeout(r, 20))

    // Exercise ForeignWorldsModal directly and via settings button
    const fwModal = ForeignWorldsModal.getInstance() ?? new ForeignWorldsModal()
    fwModal.open()
    expect(fwModal.isOpen()).toBe(true)

    const deselectAllBtn = document.getElementById('deselect-all-foreign-worlds-btn')
    const selectAllBtn = document.getElementById('select-all-foreign-worlds-btn')
    const doneFwBtn = document.getElementById('done-foreign-worlds-btn')
    const closeFwBtn = document.getElementById('close-foreign-worlds-btn')

    deselectAllBtn?.click()
    selectAllBtn?.click()

    // Toggle a world card click & keyboard Enter
    const worldCard = document.querySelector<HTMLElement>(
      '#foreign-worlds-grid .foreign-world-card',
    )
    worldCard?.click()
    worldCard?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))

    // Escape closes ForeignWorldsModal (not Settings modal)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(fwModal.isOpen()).toBe(false)

    fwModal.open()
    doneFwBtn?.click()
    expect(fwModal.isOpen()).toBe(false)

    fwModal.open()
    closeFwBtn?.click()
    expect(fwModal.isOpen()).toBe(false)

    // Switch back to disable
    disableBtn?.click()
    expect(getForeignUnitsMode()).toBe('disable')
    setForeignUnitsMode('disable')
  })

  it('edits per-level and bulk level rules (currency, slots, presets, infinite, apply/reset)', () => {
    mountAppDom()
    initUI()

    const allPill = document.querySelector<HTMLButtonElement>('.level-pill[data-level="all"]')
    const lvl2Pill = document.querySelector<HTMLButtonElement>('.level-pill[data-level="2"]')
    const plusCur = document.getElementById('currency-plus-btn') as HTMLButtonElement
    const minusCur = document.getElementById('currency-minus-btn') as HTMLButtonElement
    const curInput = document.getElementById('level-currency-input') as HTMLInputElement
    const plusSlots = document.getElementById('slots-plus-btn') as HTMLButtonElement
    const minusSlots = document.getElementById('slots-minus-btn') as HTMLButtonElement
    const preset500 = document.querySelector<HTMLButtonElement>(
      '.cfg-preset-pill[data-amount="500"]',
    )
    const presetInf = document.querySelector<HTMLButtonElement>(
      '.cfg-preset-pill[data-amount="infinite"]',
    )
    const applyAllBtn = document.getElementById('apply-all-levels-btn') as HTMLButtonElement
    const resetSingleBtn = document.getElementById('reset-current-level-btn') as HTMLButtonElement
    const resetAllBtn = document.getElementById('reset-all-levels-btn') as HTMLButtonElement

    // Level 2 single-level controls
    lvl2Pill?.click()
    const baseCur = getStartingCurrencyForLevel(2)
    plusCur.click()
    expect(getStartingCurrencyForLevel(2)).toBe(baseCur + 50)
    minusCur.click()
    expect(getStartingCurrencyForLevel(2)).toBe(baseCur)

    curInput.value = '600'
    curInput.dispatchEvent(new Event('change'))
    expect(getStartingCurrencyForLevel(2)).toBe(600)

    const baseSlots = getSlotLimitForLevel(2)
    plusSlots.click()
    expect(getSlotLimitForLevel(2)).toBe(baseSlots + 1)
    minusSlots.click()
    expect(getSlotLimitForLevel(2)).toBe(baseSlots)

    preset500?.click()
    expect(getStartingCurrencyForLevel(2)).toBe(500)

    presetInf?.click()
    expect(getInfiniteResourcesForLevel(2)).toBe(true)
    presetInf?.click()
    expect(getInfiniteResourcesForLevel(2)).toBe(false)

    // Apply to all & Reset single
    applyAllBtn.click()
    expect(getStartingCurrencyForLevel(5)).toBe(500)
    resetSingleBtn.click()
    expect(getStartingCurrencyForLevel(2)).toBe(baseCur)

    // Bulk "All" pill operations
    allPill?.click()
    plusCur.click()
    minusCur.click()
    curInput.value = '750'
    curInput.dispatchEvent(new Event('change'))
    expect(getStartingCurrencyForLevel(3)).toBe(750)
    plusSlots.click()
    minusSlots.click()
    preset500?.click()
    expect(getStartingCurrencyForLevel(3)).toBe(500)
    presetInf?.click()
    expect(getInfiniteResourcesForLevel(3)).toBe(true)
    presetInf?.click()
    expect(getInfiniteResourcesForLevel(3)).toBe(false)

    resetAllBtn.click()
    expect(getStartingCurrencyForLevel(3)).not.toBe(500)
  })
})
