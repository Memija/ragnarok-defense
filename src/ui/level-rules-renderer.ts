import {
  CONFIG_LEVELS,
  getInfiniteResourcesForLevel,
  getSlotLimitForLevel,
  getStartingCurrencyForLevel,
  isLevelCustomized,
  MAX_SLOTS,
  MAX_STARTING_CURRENCY,
  MIN_SLOTS,
  MIN_STARTING_CURRENCY,
} from '@/config'
import { t } from '@/i18n'
import { escapeHtml } from '@/utils/dom'

export interface LevelDomRefs {
  levelPillButtons: HTMLButtonElement[]
  levelIndicator: HTMLElement | null
  currencyInput: HTMLInputElement | null
  currencyMinusBtn: HTMLButtonElement | null
  currencyPlusBtn: HTMLButtonElement | null
  presetPills: HTMLButtonElement[]
  slotsDisplay: HTMLElement | null
  slotsMinusBtn: HTMLButtonElement | null
  slotsPlusBtn: HTMLButtonElement | null
  slotPipButtons: HTMLButtonElement[]
  infiniteCurrencyBadge: HTMLElement | null
  applyAllLevelsBtn: HTMLButtonElement | null
  resetCurrentLevelBtn: HTMLButtonElement | null
  resetAllLevelsBtn: HTMLButtonElement | null
}

/**
 * Renders level-rule controls when "All Levels" bulk mode is active.
 */
export function renderBulkLevelView(
  refs: LevelDomRefs,
  lang: string,
  anyCustomized: boolean,
): void {
  const currencies = CONFIG_LEVELS.map((lvl) => getStartingCurrencyForLevel(lvl))
  const infinites = CONFIG_LEVELS.map((lvl) => getInfiniteResourcesForLevel(lvl))
  const slotsList = CONFIG_LEVELS.map((lvl) => getSlotLimitForLevel(lvl))

  const allInfinite = infinites.every(Boolean)
  const noneInfinite = infinites.every((v) => !v)
  const someInfinite = !allInfinite && !noneInfinite
  const uniformCurrency =
    noneInfinite && currencies.every((c) => c === currencies[0]) ? currencies[0] : null
  const minCurrency = Math.min(...currencies)
  const maxCurrency = Math.max(...currencies)

  const uniformSlots = slotsList.every((s) => s === slotsList[0]) ? slotsList[0] : null
  const minSlots = Math.min(...slotsList)
  const maxSlots = Math.max(...slotsList)
  const isUniformAll = (allInfinite || uniformCurrency !== null) && uniformSlots !== null

  if (refs.levelIndicator) {
    const badgeClass = anyCustomized ? (isUniformAll ? 'is-custom' : 'is-mixed') : 'is-default'
    const badgeTag = anyCustomized
      ? isUniformAll
        ? t('customLabel', lang)
        : t('mixedLabel', lang)
      : t('defaultLabel', lang)
    refs.levelIndicator.innerHTML = `<span class="lvl-title">${escapeHtml(t('allLevels', lang))}</span> <span class="cfg-badge ${badgeClass}">${escapeHtml(badgeTag)}</span>`
  }

  refs.applyAllLevelsBtn?.classList.add('hidden')
  if (refs.resetCurrentLevelBtn) {
    refs.resetCurrentLevelBtn.textContent = t('resetAllLevels', lang)
    refs.resetCurrentLevelBtn.title = t('resetAllLevelsTooltip', lang)
  }

  if (refs.currencyInput) {
    if (allInfinite) {
      refs.currencyInput.type = 'text'
      refs.currencyInput.placeholder = ''
      refs.currencyInput.value = '∞'
      refs.currencyInput.disabled = true
    } else if (uniformCurrency !== null) {
      refs.currencyInput.type = 'number'
      refs.currencyInput.disabled = false
      refs.currencyInput.placeholder = ''
      refs.currencyInput.value = uniformCurrency.toString()
    } else {
      refs.currencyInput.type = 'number'
      refs.currencyInput.disabled = false
      refs.currencyInput.value = ''
      refs.currencyInput.placeholder = someInfinite
        ? `${minCurrency}–∞`
        : minCurrency === maxCurrency
          ? `${minCurrency}`
          : `${minCurrency}–${maxCurrency}`
    }
  }

  if (refs.currencyMinusBtn) {
    refs.currencyMinusBtn.disabled =
      allInfinite || currencies.every((c, idx) => infinites[idx] || c <= MIN_STARTING_CURRENCY)
  }
  if (refs.currencyPlusBtn) {
    refs.currencyPlusBtn.disabled =
      allInfinite || currencies.every((c, idx) => infinites[idx] || c >= MAX_STARTING_CURRENCY)
  }
  refs.infiniteCurrencyBadge?.classList.toggle('hidden', !allInfinite)

  refs.presetPills.forEach((pill) => {
    const amtStr = pill.dataset.amount
    const isActive =
      amtStr === 'infinite'
        ? allInfinite
        : !allInfinite &&
          uniformCurrency !== null &&
          Number.parseInt(amtStr || '0', 10) === uniformCurrency
    pill.classList.toggle('active', isActive)
    pill.setAttribute('aria-pressed', isActive ? 'true' : 'false')
  })

  if (refs.slotsDisplay) {
    const countLabel = uniformSlots !== null ? uniformSlots.toString() : `${minSlots}–${maxSlots}`
    refs.slotsDisplay.textContent = t('slotsCount', lang).replace('{count}', countLabel)
  }
  if (refs.slotsMinusBtn) {
    refs.slotsMinusBtn.disabled = slotsList.every((s) => s <= MIN_SLOTS)
  }
  if (refs.slotsPlusBtn) {
    refs.slotsPlusBtn.disabled = slotsList.every((s) => s >= MAX_SLOTS)
  }

  refs.slotPipButtons.forEach((pip, idx) => {
    const i = idx + 1
    const stateClass = i <= minSlots ? 'active' : i <= maxSlots ? 'partial' : 'empty'
    const statusLabel =
      i <= minSlots
        ? t('slotActive', lang)
        : i <= maxSlots
          ? t('slotPartial', lang)
          : t('locked', lang)
    const setActionLabel = t('setSlotsTooltip', lang).replace('{count}', i.toString())
    pip.className = `slot-pip ${stateClass}`
    pip.title = `${t('slot', lang)} ${i} (${statusLabel}) — ${setActionLabel}`
    pip.setAttribute('aria-label', `${setActionLabel} (${i})`)
  })
}

/**
 * Renders level-rule controls for a single selected campaign level.
 */
export function renderSingleLevelView(refs: LevelDomRefs, activeLevel: number, lang: string): void {
  const currentCurrency = getStartingCurrencyForLevel(activeLevel)
  const currentSlots = getSlotLimitForLevel(activeLevel)
  const customized = isLevelCustomized(activeLevel)
  const isInfinite = getInfiniteResourcesForLevel(activeLevel)

  if (refs.levelIndicator) {
    const customTag = customized ? t('customLabel', lang) : t('defaultLabel', lang)
    refs.levelIndicator.innerHTML = `<span class="lvl-title">${escapeHtml(t('level', lang))} ${activeLevel}</span> <span class="cfg-badge ${customized ? 'is-custom' : 'is-default'}">${escapeHtml(customTag)}</span>`
  }

  if (refs.applyAllLevelsBtn) {
    refs.applyAllLevelsBtn.classList.remove('hidden')
    if (!refs.applyAllLevelsBtn.classList.contains('is-applied')) {
      refs.applyAllLevelsBtn.textContent = t('applyToAllLevels', lang)
    }
    refs.applyAllLevelsBtn.title = t('applyToAllLevelsTooltip', lang)
  }
  if (refs.resetCurrentLevelBtn) {
    refs.resetCurrentLevelBtn.textContent = t('resetLevel', lang)
    refs.resetCurrentLevelBtn.title = t('resetLevelTooltip', lang)
  }

  if (refs.currencyInput) {
    refs.currencyInput.placeholder = ''
    if (isInfinite) {
      refs.currencyInput.type = 'text'
      refs.currencyInput.value = '∞'
      refs.currencyInput.disabled = true
    } else {
      refs.currencyInput.type = 'number'
      refs.currencyInput.disabled = false
      refs.currencyInput.value = currentCurrency.toString()
    }
  }
  if (refs.currencyMinusBtn) {
    refs.currencyMinusBtn.disabled = isInfinite || currentCurrency <= MIN_STARTING_CURRENCY
  }
  if (refs.currencyPlusBtn) {
    refs.currencyPlusBtn.disabled = isInfinite || currentCurrency >= MAX_STARTING_CURRENCY
  }
  refs.infiniteCurrencyBadge?.classList.toggle('hidden', !isInfinite)

  refs.presetPills.forEach((pill) => {
    const amtStr = pill.dataset.amount
    const isActive =
      amtStr === 'infinite'
        ? isInfinite
        : !isInfinite && Number.parseInt(amtStr || '0', 10) === currentCurrency
    pill.classList.toggle('active', isActive)
    pill.setAttribute('aria-pressed', isActive ? 'true' : 'false')
  })

  if (refs.slotsDisplay) {
    refs.slotsDisplay.textContent = t('slotsCount', lang).replace(
      '{count}',
      currentSlots.toString(),
    )
  }
  if (refs.slotsMinusBtn) {
    refs.slotsMinusBtn.disabled = currentSlots <= MIN_SLOTS
  }
  if (refs.slotsPlusBtn) {
    refs.slotsPlusBtn.disabled = currentSlots >= MAX_SLOTS
  }

  refs.slotPipButtons.forEach((pip, idx) => {
    const i = idx + 1
    const isActive = i <= currentSlots
    const setActionLabel = t('setSlotsTooltip', lang).replace('{count}', i.toString())
    pip.className = `slot-pip ${isActive ? 'active' : 'empty'}`
    pip.title = `${t('slot', lang)} ${i} (${isActive ? t('slotActive', lang) : t('locked', lang)}) — ${setActionLabel}`
    pip.setAttribute('aria-label', `${setActionLabel} (${i})`)
  })
}
