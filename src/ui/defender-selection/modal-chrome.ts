import {
  getDifficultyLevel,
  getForeignUnitsMode,
  getInfiniteResourcesForLevel,
  getLimitedForeignWorlds,
} from '@/config'
import { isDefenderAllowedInRealm } from '@/data'
import { t } from '@/i18n'
import { escapeHtml, formatSlugTitle } from '@/utils/dom'
import type { SquadMixPreset } from '@/utils/loadout-presets'

import { DIFFICULTY_BADGE_CONFIG, PRESET_DEFINITIONS, type SelectionModalOptions } from './presets'
import type { CardEntry } from './roster-renderer'

export interface ModalChromeRefs {
  levelBadgeEl: HTMLElement | null
  confirmBtn: HTMLElement | null
  confirmPillEl: HTMLElement | null
  capacityCountEl: HTMLElement | null
  bestMixBtn: HTMLElement | null
  bestMixIconEl: HTMLElement | null
  bestMixTextEl: HTMLElement | null
  bestMixTagEl: HTMLElement | null
  mixPresetsMenu: HTMLElement | null
  foreignUnitsBadgeEl: HTMLElement | null
  difficultyBadgeEl: HTMLElement | null
}

/**
 * Updates the level badge, confirm button text, rule badges, and active preset display.
 */
export function updateModalHeaderChrome(
  refs: ModalChromeRefs,
  options: SelectionModalOptions,
  activePreset: SquadMixPreset,
): void {
  if (refs.levelBadgeEl) {
    const realmNameStr = options.realm || 'svartalfheim'
    const levelNum = options.level ?? 1
    if (options.city && typeof options.city === 'string') {
      const cityKey = `loc_${options.city.replace(/-/g, '_')}_name`
      const transCity = t(cityKey)
      const cityLabel = transCity !== cityKey ? transCity : formatSlugTitle(options.city)
      refs.levelBadgeEl.textContent = `${cityLabel} · ${t('level')} ${levelNum}`
    } else {
      const realmKey = `world_${realmNameStr}`
      const transRealm = t(realmKey)
      const realmLabel = transRealm !== realmKey ? transRealm : formatSlugTitle(realmNameStr)
      refs.levelBadgeEl.textContent = `${realmLabel} · ${t('level')} ${levelNum}`
    }
  }

  const confirmBtnText = refs.confirmBtn?.querySelector('.btn-text')
  if (confirmBtnText) {
    confirmBtnText.textContent = options.isMidGame
      ? t('updateSquad') || 'Update Squad ⚔️'
      : t('toBattle') || 'To Battle ⚔️'
  }

  updatePresetButtonAndMenu(refs, activePreset)
  updateRuleBadges(refs)
}

/**
 * Updates the Foreign Units policy badge and Difficulty badge in the modal status bar.
 */
export function updateRuleBadges(refs: ModalChromeRefs): void {
  if (refs.foreignUnitsBadgeEl) {
    const mode = getForeignUnitsMode()
    if (mode === 'allow') {
      refs.foreignUnitsBadgeEl.className = 'foreign-units-rule-badge is-allowed'
      refs.foreignUnitsBadgeEl.innerHTML = `<span class="badge-icon">⚔️</span><span class="badge-text">${escapeHtml(t('foreignUnitsAllowedBadge') || 'Foreign Units: Allowed')}</span>`
      refs.foreignUnitsBadgeEl.title = t('foreignUnitsSubtitle')
    } else if (mode === 'limited') {
      const limitedCount = getLimitedForeignWorlds().length
      refs.foreignUnitsBadgeEl.className = 'foreign-units-rule-badge is-limited'
      refs.foreignUnitsBadgeEl.innerHTML = `<span class="badge-icon">⚖️</span><span class="badge-text">${escapeHtml(t('foreignUnitsLimitedBadge') || 'Foreign Units: Limited')} (${limitedCount} ${escapeHtml(t('realms') || 'Realms')})</span>`
      refs.foreignUnitsBadgeEl.title = t('foreignWorldsModalSubtitle')
    } else {
      refs.foreignUnitsBadgeEl.className = 'foreign-units-rule-badge is-restricted'
      refs.foreignUnitsBadgeEl.innerHTML = `<span class="badge-icon">🔒</span><span class="badge-text">${escapeHtml(t('foreignUnitsRestrictedBadge') || 'Foreign Units: Disabled')}</span>`
      refs.foreignUnitsBadgeEl.title = t('foreignUnitRestrictedTooltip')
    }
  }

  if (refs.difficultyBadgeEl) {
    const diff = getDifficultyLevel()
    const cfg = DIFFICULTY_BADGE_CONFIG[diff] || DIFFICULTY_BADGE_CONFIG.normal
    const label = (t('difficultyBadge') || 'Difficulty: {difficulty}').replace(
      '{difficulty}',
      t(cfg.nameKey),
    )
    refs.difficultyBadgeEl.className = `difficulty-rule-badge ${cfg.cls}`
    refs.difficultyBadgeEl.innerHTML = `<span class="badge-icon">${cfg.icon}</span><span class="badge-text">${escapeHtml(label)}</span>`
    refs.difficultyBadgeEl.title = t(cfg.descKey) || t('difficultySubtitle')
  }
}

/**
 * Updates the Best Mix preset button label, icon, tag, and dropdown menu active state.
 */
export function updatePresetButtonAndMenu(
  refs: ModalChromeRefs,
  activePreset: SquadMixPreset,
): void {
  const meta = PRESET_DEFINITIONS[activePreset] || PRESET_DEFINITIONS.best
  if (refs.bestMixIconEl) {
    refs.bestMixIconEl.textContent = meta.icon
  }
  if (refs.bestMixTextEl) {
    refs.bestMixTextEl.textContent = t(meta.nameKey) || meta.defaultName
  }
  if (refs.bestMixTagEl) {
    refs.bestMixTagEl.textContent = t(`tag_${meta.id}`) || meta.tag
    refs.bestMixTagEl.className = `mix-tag tag-${meta.id}`
  }
  if (refs.bestMixBtn) {
    refs.bestMixBtn.title = t(meta.titleKey) || meta.defaultTitle
    refs.bestMixBtn.className = `aux-btn-best-mix preset-${meta.id}`
  }
  refs.mixPresetsMenu?.querySelectorAll<HTMLElement>('.preset-menu-item').forEach((item) => {
    const isCurrent = item.dataset.preset === activePreset
    item.classList.toggle('is-active', isCurrent)
    if (isCurrent) {
      item.setAttribute('aria-selected', 'true')
    } else {
      item.removeAttribute('aria-selected')
    }
  })
}

/**
 * Updates capacity counter and confirm button state/pill.
 */
export function updateSelectionCountChrome(params: {
  refs: ModalChromeRefs
  selectedCount: number
  limit: number
  level: number
  isProducerAvailable: boolean
  hasSelectedProducer: boolean
}): void {
  const { refs, selectedCount, limit, level, isProducerAvailable, hasSelectedProducer } = params
  if (refs.capacityCountEl) {
    refs.capacityCountEl.textContent = `${selectedCount} / ${limit}`
  }
  if (refs.confirmBtn && refs.confirmPillEl) {
    const isInfinite = getInfiniteResourcesForLevel(level)
    const isMissingProducer = !isInfinite && isProducerAvailable && !hasSelectedProducer
    refs.confirmPillEl.textContent = `${selectedCount}/${limit} ${t('slotsSelected')}`
    ;(refs.confirmBtn as HTMLButtonElement).disabled = selectedCount === 0
    refs.confirmBtn.title =
      isMissingProducer && selectedCount > 0
        ? t('noProducerAlert') || 'Warning: Missing Currency Producer'
        : ''
  }
}

export function syncCardEntries(params: {
  entries: CardEntry[]
  selected: string[]
  limit: number
  realm: string
  isSameDefender: (a: string, b: string) => boolean
}): void {
  const { entries, selected, limit, realm, isSameDefender } = params
  const isFull = selected.length >= limit
  for (const { card, badge, unitId } of entries) {
    const idx = selected.findIndex((id) => isSameDefender(id, unitId))
    const isSelected = idx !== -1
    const isAllowed = isDefenderAllowedInRealm(unitId, realm)
    card.classList.toggle('selected', isSelected)
    card.classList.toggle('disabled-cap', (!isSelected && isFull) || !isAllowed)
    if (badge) {
      badge.textContent = isSelected ? `#${idx + 1}` : ''
      badge.style.display = isSelected ? '' : 'none'
    }
  }
}

export class ModalFeedbackController {
  private toastTimeout: ReturnType<typeof setTimeout> | null = null
  private pulseTimers = new Map<string, ReturnType<typeof setTimeout>>()

  pulse(el: HTMLElement | null, cls: string, ms: number, key: string): void {
    if (!el) {
      return
    }
    const existing = this.pulseTimers.get(key)
    if (existing) {
      clearTimeout(existing)
    }
    el.classList.add(cls)
    const next = setTimeout(() => {
      el.classList.remove(cls)
      this.pulseTimers.delete(key)
    }, ms)
    this.pulseTimers.set(key, next)
  }

  showToast(toastEl: HTMLElement | null, msg: string): void {
    if (!toastEl) {
      return
    }
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout)
    }
    toastEl.textContent = msg
    toastEl.classList.remove('hidden')
    this.toastTimeout = setTimeout(() => {
      toastEl.classList.add('hidden')
    }, 2400)
  }
}
