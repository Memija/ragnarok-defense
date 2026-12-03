import {
  type DifficultyLevel,
  type ForeignUnitsMode,
  getDifficultyLevel,
  getForeignUnitsMode,
  setDifficultyLevel,
  setForeignUnitsMode,
} from '@/config'
import { SoundManager } from '@/engine/audio'
import { t } from '@/i18n'
import type { ForeignWorldsModalHandle } from '@/types'
import { readStorageString } from '@/utils/storage'

export interface RealmDefenseCallbacks {
  onScheduleCloseSettings(): void
  onCancelPendingClose(): void
}

export interface RealmDefenseControlsHandle {
  updateForeignUnitsUI(): void
  updateDifficultyUI(): void
}

const DIFFICULTY_META: Record<
  DifficultyLevel,
  { icon: string; descKey: string; badgeClass: string }
> = {
  easy: { icon: '🌿', descKey: 'difficultyEasyDesc', badgeClass: 'is-easy' },
  normal: { icon: '🛡️', descKey: 'difficultyNormalDesc', badgeClass: 'is-normal' },
  hard: { icon: '🔥', descKey: 'difficultyHardDesc', badgeClass: 'is-hard' },
  extra_hard: { icon: '💀', descKey: 'difficultyExtraHardDesc', badgeClass: 'is-extra-hard' },
}

/**
 * Binds Difficulty Level and Foreign Units Policy controls in the Realm Defense settings pane.
 * @param callbacks - Lifecycle hooks to coordinate settings auto-close behavior
 * @returns Refresh helpers for both controls
 */
export function initRealmDefenseControls(
  callbacks: RealmDefenseCallbacks,
): RealmDefenseControlsHandle {
  const soundManager = SoundManager.getInstance()

  let foreignWorldsModal: ForeignWorldsModalHandle | null = null
  const openForeignWorldsModal = async (): Promise<void> => {
    if (!foreignWorldsModal) {
      const { ForeignWorldsModal } = await import('./foreign-worlds-modal')
      foreignWorldsModal = new ForeignWorldsModal()
      window.__foreignWorldsModal = foreignWorldsModal
      window.__foreignTroopsModal = foreignWorldsModal
    }
    foreignWorldsModal.open()
  }
  window.__openForeignWorldsModal = openForeignWorldsModal
  window.__openForeignTroopsModal = openForeignWorldsModal

  const segmentedOptions = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.foreign-units-segmented .segmented-opt'),
  )
  const configureForeignUnitsBtn = document.getElementById(
    'configure-foreign-units-btn',
  ) as HTMLButtonElement | null

  const updateForeignUnitsUI = (): void => {
    const mode = getForeignUnitsMode()
    segmentedOptions.forEach((opt) => {
      const isActive = opt.dataset.mode === mode
      opt.classList.toggle('active', isActive)
      opt.setAttribute('aria-checked', isActive ? 'true' : 'false')
    })

    if (configureForeignUnitsBtn) {
      const isLimited = mode === 'limited'
      configureForeignUnitsBtn.style.display = isLimited ? 'inline-flex' : 'none'
      configureForeignUnitsBtn.classList.toggle('is-active-limited', isLimited)
    }
  }

  segmentedOptions.forEach((opt) => {
    opt.addEventListener('click', () => {
      const mode = (opt.dataset.mode || 'disable') as ForeignUnitsMode
      soundManager.playClick()
      setForeignUnitsMode(mode)
      updateForeignUnitsUI()
      if (mode === 'limited') {
        callbacks.onCancelPendingClose()
        void openForeignWorldsModal()
      } else {
        if (foreignWorldsModal?.isOpen()) {
          foreignWorldsModal.close()
        }
        const defenderModalEl = document.getElementById('defender-modal')
        if (defenderModalEl && !defenderModalEl.classList.contains('hidden')) {
          callbacks.onScheduleCloseSettings()
        }
      }
    })
  })

  configureForeignUnitsBtn?.addEventListener('click', () => {
    soundManager.playClick()
    void openForeignWorldsModal()
  })

  updateForeignUnitsUI()
  window.addEventListener('foreignunitssettingchanged', updateForeignUnitsUI)

  const difficultyOptions = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.difficulty-segmented .segmented-opt'),
  )
  const difficultyDescBanner = document.getElementById('difficulty-desc-banner')
  const difficultyDescIcon = document.getElementById('difficulty-desc-icon')
  const difficultyDescText = document.getElementById('difficulty-desc-text')

  const updateDifficultyUI = (): void => {
    const difficulty = getDifficultyLevel()
    const lang = document.body.dataset.lang || readStorageString('ragnarok_lang') || 'en'
    difficultyOptions.forEach((opt) => {
      const isActive = opt.dataset.difficulty === difficulty
      opt.classList.toggle('active', isActive)
      opt.setAttribute('aria-checked', isActive ? 'true' : 'false')
    })

    const meta = DIFFICULTY_META[difficulty]
    if (difficultyDescBanner) {
      difficultyDescBanner.className = `difficulty-desc-banner ${meta.badgeClass}`
    }
    if (difficultyDescIcon) {
      difficultyDescIcon.textContent = meta.icon
    }
    if (difficultyDescText) {
      difficultyDescText.textContent = t(meta.descKey, lang)
    }
  }

  difficultyOptions.forEach((opt) => {
    opt.addEventListener('click', () => {
      const diff = (opt.dataset.difficulty || 'normal') as DifficultyLevel
      soundManager.playClick()
      setDifficultyLevel(diff)
      updateDifficultyUI()
    })
  })

  updateDifficultyUI()
  window.addEventListener('difficultysettingchanged', updateDifficultyUI)

  return { updateForeignUnitsUI, updateDifficultyUI }
}
