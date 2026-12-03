import { SoundManager } from '@/engine/audio'

import { initLevelRulesControls } from './level-rules-controls'
import { initRealmDefenseControls } from './realm-defense-controls'
import { initSoundControls } from './sound-controls'
import { initThemeAndLanguageControls } from './theme-language-controls'

/**
 * Bootstraps all Settings modal tabs, sound controls, theme/i18n pickers,
 * difficulty & foreign-realm controls, and level rules editors.
 */
export function initUI(): void {
  const soundManager = SoundManager.getInstance()
  const settingsBtn = document.getElementById('settings-btn')
  const closeSettingsBtn = document.getElementById('close-settings-btn')
  const doneSettingsBtn = document.getElementById('done-settings-btn')
  const settingsModal = document.getElementById('settings-modal')
  const modalBackdrop = settingsModal?.querySelector('.settings-modal-backdrop')

  const settingsTabButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.settings-nav-tabs .settings-tab-btn'),
  )
  const settingsTabPanes = Array.from(
    document.querySelectorAll<HTMLElement>('.settings-body .settings-tab-pane'),
  )

  const activateSettingsTab = (targetTab: string): void => {
    settingsTabButtons.forEach((btn) => {
      const isActive = btn.dataset.tab === targetTab
      btn.classList.toggle('active', isActive)
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false')
    })
    settingsTabPanes.forEach((pane) => {
      const isActive = pane.id.replace('pane-', '') === targetTab
      pane.classList.toggle('active', isActive)
    })
  }

  settingsTabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab
      if (!targetTab) {
        return
      }
      soundManager.playClick()
      activateSettingsTab(targetTab)
    })
  })

  let closeTimeout: ReturnType<typeof setTimeout> | null = null
  const cancelPendingClose = (): void => {
    if (closeTimeout) {
      clearTimeout(closeTimeout)
      closeTimeout = null
    }
  }

  const soundControls = initSoundControls()
  const levelControls = initLevelRulesControls()

  let closeSettingsFn: () => void = () => {}
  const scheduleCloseSettings = (): void => {
    cancelPendingClose()
    closeTimeout = setTimeout(() => {
      closeSettingsFn()
      closeTimeout = null
    }, 180)
  }

  const realmDefenseControls = initRealmDefenseControls({
    onScheduleCloseSettings: scheduleCloseSettings,
    onCancelPendingClose: cancelPendingClose,
  })

  const themeLangControls = initThemeAndLanguageControls({
    onLanguageApplied: () => {
      soundControls.updateSoundUI()
      levelControls.updateLevelSettingsUI()
      realmDefenseControls.updateForeignUnitsUI()
      realmDefenseControls.updateDifficultyUI()
    },
    onScheduleCloseSettings: scheduleCloseSettings,
    onCancelPendingClose: cancelPendingClose,
  })

  const openSettings = (initialTab?: string): void => {
    cancelPendingClose()
    soundManager.playClick()

    const game = window.__getGame?.()
    game?.pause()

    const modalLevel = window.__defenderSelectionModal?.getActiveLevel()
    if (typeof modalLevel === 'number') {
      levelControls.syncActiveLevel(modalLevel)
    } else if (game && typeof game.level === 'number') {
      levelControls.syncActiveLevel(game.level)
    }

    if (typeof initialTab === 'string' && initialTab) {
      activateSettingsTab(initialTab)
    }

    soundControls.updateSoundUI()
    levelControls.updateLevelSettingsUI()
    realmDefenseControls.updateForeignUnitsUI()
    realmDefenseControls.updateDifficultyUI()

    if (settingsModal) {
      settingsModal.classList.remove('hidden')
      settingsModal.style.pointerEvents = 'auto'
      settingsModal.style.display = 'flex'
      settingsModal.style.visibility = 'visible'
      settingsModal.setAttribute('aria-hidden', 'false')
    }
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'))
  }

  const closeSettings = (): void => {
    cancelPendingClose()
    themeLangControls.closeLanguageDropdown()
    soundManager.playClick()

    if (settingsModal) {
      settingsModal.classList.add('hidden')
      settingsModal.style.pointerEvents = 'none'
      settingsModal.style.display = 'none'
      settingsModal.style.visibility = 'hidden'
      settingsModal.setAttribute('aria-hidden', 'true')
    }
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'))

    const defenderModalEl = document.getElementById('defender-modal')
    const isDefenderModalOpen = Boolean(
      defenderModalEl && !defenderModalEl.classList.contains('hidden'),
    )
    const game = window.__getGame?.()
    if (game && !isDefenderModalOpen) {
      game.resume()
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    document.body.focus()
  }

  closeSettingsFn = closeSettings
  window.__closeSettings = closeSettings
  window.__openSettings = openSettings

  settingsBtn?.addEventListener('click', () => {
    if (settingsModal && !settingsModal.classList.contains('hidden')) {
      closeSettings()
    } else {
      openSettings()
    }
  })

  closeSettingsBtn?.addEventListener('click', closeSettings)
  doneSettingsBtn?.addEventListener('click', closeSettings)

  settingsModal?.addEventListener('click', (event) => {
    if (event.target === settingsModal || event.target === modalBackdrop) {
      closeSettings()
    }
  })

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && settingsModal && !settingsModal.classList.contains('hidden')) {
      const foreignModalEl = document.getElementById('foreign-worlds-modal')
      if (foreignModalEl && !foreignModalEl.classList.contains('hidden')) {
        return
      }
      closeSettings()
    }
  })
}
