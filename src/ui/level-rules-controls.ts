import {
  adjustSlotLimitForAllLevels,
  adjustStartingCurrencyForAllLevels,
  applyLevelConfigToAllLevels,
  CONFIG_LEVELS,
  getInfiniteResourcesForLevel,
  getSlotLimitForLevel,
  getStartingCurrencyForLevel,
  isLevelCustomized,
  MAX_SLOTS,
  MAX_STARTING_CURRENCY,
  MIN_SLOTS,
  MIN_STARTING_CURRENCY,
  resetAllLevelConfigs,
  resetLevelConfig,
  setInfiniteResourcesForAllLevels,
  setInfiniteResourcesForLevel,
  setSlotLimitForAllLevels,
  setSlotLimitForLevel,
  setStartingCurrencyForAllLevels,
  setStartingCurrencyForLevel,
} from '@/config'
import { SoundManager } from '@/engine/audio'
import { t } from '@/i18n'

import {
  type LevelDomRefs,
  renderBulkLevelView,
  renderSingleLevelView,
} from './level-rules-renderer'

export interface LevelRulesControlsHandle {
  updateLevelSettingsUI(): void
  syncActiveLevel(level: number): void
}

/**
 * Binds Level Rules settings controls (level pills, starting currency, presets, infinite toggle, slots).
 * @returns Controller handle exposing refresh and active-level sync methods
 */
export function initLevelRulesControls(): LevelRulesControlsHandle {
  const soundManager = SoundManager.getInstance()
  let currentSettingsLevel: number | 'all' = 1
  let applyFeedbackTimeout: ReturnType<typeof setTimeout> | null = null

  const levelPillsContainer = document.getElementById('settings-level-pills')
  const slotPipsContainer = document.getElementById('slot-pips-preview')
  const slotPipButtons: HTMLButtonElement[] = []

  if (slotPipsContainer) {
    slotPipsContainer.innerHTML = ''
    for (let i = 1; i <= MAX_SLOTS; i++) {
      const pip = document.createElement('button')
      pip.type = 'button'
      pip.className = 'slot-pip empty'
      pip.innerHTML = `<span class="pip-num">${i}</span>`
      pip.addEventListener('click', () => {
        soundManager.playClick()
        if (currentSettingsLevel === 'all') {
          setSlotLimitForAllLevels(i)
        } else {
          setSlotLimitForLevel(currentSettingsLevel, i)
        }
      })
      slotPipsContainer.appendChild(pip)
      slotPipButtons.push(pip)
    }
  }

  const refs: LevelDomRefs = {
    levelPillButtons: levelPillsContainer
      ? Array.from(levelPillsContainer.querySelectorAll<HTMLButtonElement>('.level-pill'))
      : [],
    levelIndicator: document.getElementById('config-level-indicator'),
    currencyInput: document.getElementById('level-currency-input') as HTMLInputElement | null,
    currencyMinusBtn: document.getElementById('currency-minus-btn') as HTMLButtonElement | null,
    currencyPlusBtn: document.getElementById('currency-plus-btn') as HTMLButtonElement | null,
    presetPills: Array.from(document.querySelectorAll<HTMLButtonElement>('.cfg-preset-pill')),
    slotsDisplay: document.getElementById('level-slots-display'),
    slotsMinusBtn: document.getElementById('slots-minus-btn') as HTMLButtonElement | null,
    slotsPlusBtn: document.getElementById('slots-plus-btn') as HTMLButtonElement | null,
    slotPipButtons,
    infiniteCurrencyBadge: document.getElementById('infinite-currency-badge'),
    applyAllLevelsBtn: document.getElementById('apply-all-levels-btn') as HTMLButtonElement | null,
    resetCurrentLevelBtn: document.getElementById(
      'reset-current-level-btn',
    ) as HTMLButtonElement | null,
    resetAllLevelsBtn: document.getElementById('reset-all-levels-btn') as HTMLButtonElement | null,
  }

  const updateLevelSettingsUI = (): void => {
    const lang = document.body.dataset.lang || 'en'
    const isBulkAll = currentSettingsLevel === 'all'
    const anyCustomized = CONFIG_LEVELS.some((lvl) => isLevelCustomized(lvl))

    refs.levelPillButtons.forEach((pill) => {
      const rawLevel = pill.dataset.level || '1'
      if (rawLevel === 'all') {
        pill.classList.toggle('active', isBulkAll)
        pill.classList.toggle('customized', anyCustomized)
        pill.setAttribute('aria-pressed', isBulkAll ? 'true' : 'false')
        pill.title = t('allLevelsPillTooltip', lang)
      } else {
        const lvl = Number.parseInt(rawLevel, 10)
        const isCurrent = !isBulkAll && lvl === currentSettingsLevel
        const lvlIsCustom = isLevelCustomized(lvl)
        pill.classList.toggle('active', isCurrent)
        pill.classList.toggle('customized', lvlIsCustom)
        pill.setAttribute('aria-pressed', isCurrent ? 'true' : 'false')
        const lvlLabel = `${t('level', lang)} ${lvl}`
        pill.setAttribute('aria-label', lvlLabel)
        pill.title = lvlIsCustom ? `${lvlLabel} (${t('customLabel', lang)})` : lvlLabel
      }
    })

    if (currentSettingsLevel === 'all') {
      renderBulkLevelView(refs, lang, anyCustomized)
    } else {
      renderSingleLevelView(refs, currentSettingsLevel, lang)
    }
  }

  let levelSettingsPending = false
  const scheduleUpdate = (): void => {
    if (levelSettingsPending) {
      return
    }
    levelSettingsPending = true
    queueMicrotask(() => {
      levelSettingsPending = false
      updateLevelSettingsUI()
    })
  }

  window.addEventListener('infiniteresourcessettingchanged', scheduleUpdate)
  window.addEventListener('levelconfigchanged', scheduleUpdate)

  refs.levelPillButtons.forEach((pill) => {
    pill.addEventListener('click', () => {
      const rawLevel = pill.dataset.level || '1'
      const next: number | 'all' = rawLevel === 'all' ? 'all' : Number.parseInt(rawLevel, 10)
      if (next !== currentSettingsLevel) {
        soundManager.playClick()
        currentSettingsLevel = next
        updateLevelSettingsUI()
      }
    })
  })

  refs.currencyMinusBtn?.addEventListener('click', () => {
    soundManager.playClick()
    if (currentSettingsLevel === 'all') {
      adjustStartingCurrencyForAllLevels(-50)
    } else {
      const cur = getStartingCurrencyForLevel(currentSettingsLevel)
      setStartingCurrencyForLevel(currentSettingsLevel, Math.max(MIN_STARTING_CURRENCY, cur - 50))
    }
    scheduleUpdate()
  })

  refs.currencyPlusBtn?.addEventListener('click', () => {
    soundManager.playClick()
    if (currentSettingsLevel === 'all') {
      adjustStartingCurrencyForAllLevels(50)
    } else {
      const cur = getStartingCurrencyForLevel(currentSettingsLevel)
      setStartingCurrencyForLevel(currentSettingsLevel, Math.min(MAX_STARTING_CURRENCY, cur + 50))
    }
    scheduleUpdate()
  })

  if (refs.currencyInput) {
    const input = refs.currencyInput
    input.addEventListener('change', () => {
      const val = Number.parseInt(input.value, 10)
      if (currentSettingsLevel === 'all') {
        if (!Number.isNaN(val)) {
          setStartingCurrencyForAllLevels(val)
        }
        scheduleUpdate()
        return
      }
      const nextVal = Number.isNaN(val) ? getStartingCurrencyForLevel(currentSettingsLevel) : val
      setStartingCurrencyForLevel(currentSettingsLevel, nextVal)
      scheduleUpdate()
    })
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        input.blur()
      }
    })
  }

  refs.presetPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      soundManager.playClick()
      const amtStr = pill.dataset.amount
      if (amtStr === 'infinite') {
        if (currentSettingsLevel === 'all') {
          const allInfinite = CONFIG_LEVELS.every((lvl) => getInfiniteResourcesForLevel(lvl))
          setInfiniteResourcesForAllLevels(!allInfinite)
        } else {
          setInfiniteResourcesForLevel(
            currentSettingsLevel,
            !getInfiniteResourcesForLevel(currentSettingsLevel),
          )
        }
        scheduleUpdate()
        return
      }
      const amt = Number.parseInt(amtStr || '0', 10)
      if (amt > 0) {
        if (currentSettingsLevel === 'all') {
          setStartingCurrencyForAllLevels(amt)
        } else {
          setStartingCurrencyForLevel(currentSettingsLevel, amt)
        }
        scheduleUpdate()
      }
    })
  })

  refs.slotsMinusBtn?.addEventListener('click', () => {
    soundManager.playClick()
    if (currentSettingsLevel === 'all') {
      adjustSlotLimitForAllLevels(-1)
      scheduleUpdate()
    } else {
      const cur = getSlotLimitForLevel(currentSettingsLevel)
      if (cur > MIN_SLOTS) {
        setSlotLimitForLevel(currentSettingsLevel, cur - 1)
        scheduleUpdate()
      }
    }
  })

  refs.slotsPlusBtn?.addEventListener('click', () => {
    soundManager.playClick()
    if (currentSettingsLevel === 'all') {
      adjustSlotLimitForAllLevels(1)
      scheduleUpdate()
    } else {
      const cur = getSlotLimitForLevel(currentSettingsLevel)
      if (cur < MAX_SLOTS) {
        setSlotLimitForLevel(currentSettingsLevel, cur + 1)
        scheduleUpdate()
      }
    }
  })

  refs.applyAllLevelsBtn?.addEventListener('click', () => {
    if (currentSettingsLevel === 'all' || !refs.applyAllLevelsBtn) {
      return
    }
    const btn = refs.applyAllLevelsBtn
    soundManager.playClick()
    applyLevelConfigToAllLevels(currentSettingsLevel)
    const lang = document.body.dataset.lang || 'en'
    btn.classList.add('is-applied')
    btn.textContent = `✓ ${t('applied', lang)}`
    if (applyFeedbackTimeout) {
      clearTimeout(applyFeedbackTimeout)
    }
    applyFeedbackTimeout = setTimeout(() => {
      btn.classList.remove('is-applied')
      btn.textContent = t('applyToAllLevels', document.body.dataset.lang || 'en')
      applyFeedbackTimeout = null
    }, 1200)
    scheduleUpdate()
  })

  refs.resetCurrentLevelBtn?.addEventListener('click', () => {
    soundManager.playClick()
    if (currentSettingsLevel === 'all') {
      resetAllLevelConfigs()
    } else {
      resetLevelConfig(currentSettingsLevel)
    }
    scheduleUpdate()
  })

  refs.resetAllLevelsBtn?.addEventListener('click', () => {
    soundManager.playClick()
    resetAllLevelConfigs()
    scheduleUpdate()
  })

  scheduleUpdate()

  return {
    updateLevelSettingsUI,
    syncActiveLevel(level: number) {
      if (currentSettingsLevel !== 'all') {
        currentSettingsLevel = Math.min(10, Math.max(1, level))
      }
    },
  }
}
