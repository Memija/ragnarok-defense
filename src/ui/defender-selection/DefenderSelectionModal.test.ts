import { describe, expect, it, vi } from 'vitest'

import { setDifficultyLevel, setForeignUnitsMode, setInfiniteResourcesForLevel } from '@/config'
import { mountAppDom } from '@/test/dom-fixture'
import { DefenderSelectionModal } from '@/ui/defender-selection'

describe('DefenderSelectionModal', () => {
  it('opens, filters by realm, applies presets, toggles cards, and confirms squad', () => {
    mountAppDom()
    setForeignUnitsMode('allow')

    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    const modal = new DefenderSelectionModal()

    modal.open({
      realm: 'svartalfheim',
      city: 'althjofs-wheel',
      level: 4,
      initialSelected: ['sunflower', 'peashooter', 'wallnut'],
      isMidGame: false,
      onConfirm,
      onCancel,
    })

    const modalEl = document.getElementById('defender-modal') as HTMLElement
    expect(modalEl.classList.contains('hidden')).toBe(false)
    expect(modal.getActiveLevel()).toBe(4)

    // Switch world filter tabs
    const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('#category-tabs .cat-tab'))
    expect(tabs.length).toBeGreaterThan(1)
    tabs[1].scrollIntoView = vi.fn()
    tabs[0].scrollIntoView = vi.fn()
    tabs[1].click()
    tabs[0].click()

    // Open presets dropdown and test every preset
    const splitArrow = document.getElementById('mix-presets-btn')
    splitArrow?.click()
    const presetItems = Array.from(
      document.querySelectorAll<HTMLButtonElement>('#mix-presets-menu .preset-menu-item'),
    )
    expect(presetItems.length).toBeGreaterThan(0)
    for (const item of presetItems) {
      item.click()
    }
    const primaryMixBtn = document.getElementById('best-mix-btn')
    primaryMixBtn?.click()

    // Clear roster and verify warning modal when incomplete / missing producer
    const clearBtn = document.getElementById('clear-roster-btn')
    clearBtn?.click()

    // Pick only 1 combat unit (no producer, incomplete)
    const peaCard = document.querySelector<HTMLElement>('.roster-card[data-unit="peashooter"]')
    peaCard?.click()
    const confirmBtn = document.getElementById('confirm-defenders-btn')
    confirmBtn?.click()

    const warnModal = document.getElementById('squad-warning-modal')
    expect(warnModal?.classList.contains('hidden')).toBe(false)

    // Dismiss warning via Escape, then use Auto-Pick button to fill balanced squad
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(warnModal?.classList.contains('hidden')).toBe(true)

    const autoPickBtn = document.getElementById('auto-pick-btn')
    autoPickBtn?.click()

    // Confirm full valid squad
    confirmBtn?.click()
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(modalEl.classList.contains('hidden')).toBe(true)
  })

  it('guards mid-game open, handles reactive settings updates, warning proceed, and cancel', () => {
    mountAppDom()
    setForeignUnitsMode('disable')

    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    const modal = new DefenderSelectionModal()

    // Mid-game guard keeps modal closed
    modal.open({
      realm: 'svartalfheim',
      city: 'andvaris-falls',
      level: 2,
      initialSelected: ['peashooter'],
      isMidGame: true,
      onConfirm,
      onCancel,
    })
    expect(document.getElementById('defender-modal')?.classList.contains('hidden')).toBe(true)

    // Normal open
    modal.open({
      realm: 'svartalfheim',
      city: 'andvaris-falls',
      level: 2,
      initialSelected: ['sunflower'],
      isMidGame: false,
      onConfirm,
      onCancel,
    })

    // Trigger reactive listeners while visible
    setDifficultyLevel('hard')
    setInfiniteResourcesForLevel(2, true)
    setForeignUnitsMode('limited')
    setForeignUnitsMode('allow')
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: 'de' } }))
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: 'en' } }))

    // Click badge shortcuts
    const openSettingsSpy = vi.fn()
    window.__openSettings = openSettingsSpy
    document.getElementById('foreign-units-rule-badge')?.click()
    document.getElementById('difficulty-rule-badge')?.click()
    expect(openSettingsSpy).toHaveBeenCalledWith('gameplay')

    // Click cancel via close button
    document.getElementById('close-defender-btn')?.click()
    expect(onCancel).toHaveBeenCalledTimes(1)

    // Reopen and confirm via "Proceed Anyway" on warning dialog
    setInfiniteResourcesForLevel(2, false)
    modal.open({
      realm: 'svartalfheim',
      city: 'althjofs-wheel',
      level: 1,
      initialSelected: ['peashooter'],
      isMidGame: false,
      onConfirm,
      onCancel,
    })

    // Click equipped slot token to deselect/reselect
    const slotToken = document.querySelector<HTMLElement>('.equipped-slot-token.filled')
    slotToken?.click()
    document.querySelector<HTMLElement>('.roster-card[data-unit="peashooter"]')?.click()

    document.getElementById('confirm-defenders-btn')?.click()
    document.getElementById('warning-proceed-btn')?.click()
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
})
