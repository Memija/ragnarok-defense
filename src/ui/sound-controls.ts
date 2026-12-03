import { SoundManager } from '@/engine/audio'
import { t } from '@/i18n'
import { readStorageString } from '@/utils/storage'

export interface SoundControlsHandle {
  updateSoundUI(): void
}

/**
 * Binds top-bar audio toggle button, master volume slider, mute button, and 'M' keyboard shortcut.
 * @returns Controller handle with `updateSoundUI()` refresh callback
 */
export function initSoundControls(): SoundControlsHandle {
  const soundToggleBtn = document.getElementById('sound-toggle')
  const volumeSlider = document.getElementById('master-volume-slider') as HTMLInputElement | null
  const volumePercentDisplay = document.getElementById('volume-percent-display')
  const volumeMuteBtn = document.getElementById('volume-mute-btn')
  const soundManager = SoundManager.getInstance()

  const updateSoundUI = (): void => {
    const isMuted = soundManager.isMuted
    const volPct = Math.round(soundManager.volume * 100)
    const lang = document.body.dataset.lang || readStorageString('ragnarok_lang') || 'en'

    if (soundToggleBtn) {
      soundToggleBtn.classList.toggle('is-muted', isMuted)
      soundToggleBtn.setAttribute(
        'title',
        isMuted ? t('unmuteSoundShortcut', lang) : t('muteSoundShortcut', lang),
      )
      soundToggleBtn.setAttribute(
        'aria-label',
        isMuted ? t('unmuteSound', lang) : t('muteSound', lang),
      )
    }

    if (volumeMuteBtn) {
      volumeMuteBtn.classList.toggle('is-muted', isMuted)
      volumeMuteBtn.setAttribute('title', isMuted ? t('unmuteSound', lang) : t('muteSound', lang))
      volumeMuteBtn.setAttribute(
        'aria-label',
        isMuted ? t('unmuteSound', lang) : t('muteSound', lang),
      )
    }

    if (volumeSlider) {
      volumeSlider.value = isMuted ? '0' : volPct.toString()
      volumeSlider.style.setProperty('--vol-percent', `${isMuted ? 0 : volPct}%`)
    }

    if (volumePercentDisplay) {
      volumePercentDisplay.textContent = isMuted ? '0%' : `${volPct}%`
    }
  }

  const toggleMuteWithFeedback = (): void => {
    soundManager.toggleMute()
    if (!soundManager.isMuted) {
      soundManager.playClick()
    }
    updateSoundUI()
  }

  if (soundToggleBtn) {
    updateSoundUI()
    soundToggleBtn.addEventListener('click', toggleMuteWithFeedback)
  }

  if (volumeMuteBtn) {
    volumeMuteBtn.addEventListener('click', toggleMuteWithFeedback)
  }

  if (volumeSlider) {
    volumeSlider.addEventListener('input', () => {
      const pct = Number.parseInt(volumeSlider.value, 10)
      if (soundManager.isMuted && pct > 0) {
        soundManager.toggleMute()
      }
      soundManager.setVolume(pct / 100, false)
      updateSoundUI()
    })
    volumeSlider.addEventListener('change', () => {
      const pct = Number.parseInt(volumeSlider.value, 10)
      soundManager.setVolume(pct / 100, true)
    })
  }

  window.addEventListener('keydown', (event) => {
    if (
      (event.key === 'm' || event.key === 'M') &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const activeEl = document.activeElement
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        return
      }
      toggleMuteWithFeedback()
    }
  })

  return { updateSoundUI }
}
