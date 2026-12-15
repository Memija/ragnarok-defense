import { getForeignUnitsMode, getLimitedForeignWorlds } from '@/config'
import {
  DEFENDERS_MAP,
  getDefendersListForRealm,
  getRawDefenderInfo,
  isCurrencyProducer,
  isDefenderAllowedInRealm,
} from '@/data'
import { SoundManager } from '@/engine/audio'
import { t } from '@/i18n'
import {
  getBestPossibleMixLoadout,
  getSavedLoadout,
  type SquadMixPreset,
} from '@/utils/loadout-presets'

import type { ModalChromeRefs } from './modal-chrome'
import { PRESET_DEFINITIONS, type SelectionModalOptions } from './presets'

export interface ModalDomRefs {
  modalEl: HTMLElement | null
  backdropEl: HTMLElement | null
  closeBtn: HTMLElement | null
  gridEl: HTMLElement | null
  slotsPreviewEl: HTMLElement | null
  autoPickBtn: HTMLElement | null
  mixPresetsBtn: HTMLElement | null
  synergyTitleEl: HTMLElement | null
  synergyTokensListEl: HTMLElement | null
  synergyScoreBadgeEl: HTMLElement | null
  toastEl: HTMLElement | null
  clearBtn: HTMLElement | null
  tabsContainerEl: HTMLElement | null
  chromeRefs: ModalChromeRefs
  warningModalEl: HTMLElement | null
  warningBackdropEl: HTMLElement | null
  closeWarningBtn: HTMLElement | null
  warningProceedBtn: HTMLElement | null
  warningAdjustBtn: HTMLElement | null
  warningTitleEl: HTMLElement | null
  warningDescEl: HTMLElement | null
  warningSlotStripEl: HTMLElement | null
}

export function querySelectionModalDom(): ModalDomRefs {
  const modalEl = document.getElementById('defender-modal')
  const bestMixBtn = document.getElementById('best-mix-btn')
  const synergyBarEl = document.getElementById('squad-synergy-bar')
  const warningModalEl = document.getElementById('squad-warning-modal')

  return {
    modalEl,
    backdropEl: modalEl?.querySelector('.defender-modal-backdrop') || null,
    closeBtn: document.getElementById('close-defender-btn'),
    gridEl: document.getElementById('defender-grid'),
    slotsPreviewEl: document.getElementById('equipped-slots-preview'),
    autoPickBtn: document.getElementById('auto-pick-btn'),
    mixPresetsBtn: document.getElementById('mix-presets-btn'),
    toastEl: document.getElementById('squad-toast'),
    clearBtn: document.getElementById('clear-roster-btn'),
    tabsContainerEl: document.getElementById('category-tabs'),
    chromeRefs: {
      levelBadgeEl: document.getElementById('capacity-level-badge'),
      confirmBtn: document.getElementById('confirm-defenders-btn'),
      confirmPillEl: document.getElementById('confirm-slots-pill'),
      capacityCountEl: document.getElementById('capacity-count'),
      bestMixBtn,
      bestMixIconEl: bestMixBtn?.querySelector('.btn-icon') || null,
      bestMixTextEl: bestMixBtn?.querySelector('.btn-text') || null,
      bestMixTagEl: bestMixBtn?.querySelector('.mix-tag') || null,
      mixPresetsMenu: document.getElementById('mix-presets-menu'),
      foreignUnitsBadgeEl: document.getElementById('foreign-units-rule-badge'),
      difficultyBadgeEl: document.getElementById('difficulty-rule-badge'),
    },
    synergyTitleEl:
      synergyBarEl?.querySelector('.synergy-title') || document.getElementById('synergy-title'),
    synergyTokensListEl:
      synergyBarEl?.querySelector('#synergy-tokens-list') ||
      document.getElementById('synergy-tokens-list'),
    synergyScoreBadgeEl:
      synergyBarEl?.querySelector('#synergy-score-badge') ||
      document.getElementById('synergy-score-badge'),
    warningModalEl,
    warningBackdropEl: warningModalEl?.querySelector('.squad-warning-backdrop') || null,
    closeWarningBtn: document.getElementById('close-warning-btn'),
    warningProceedBtn: document.getElementById('warning-proceed-btn'),
    warningAdjustBtn: document.getElementById('warning-adjust-btn'),
    warningTitleEl:
      document.getElementById('squad-warning-title') ||
      warningModalEl?.querySelector<HTMLElement>('.warning-title') ||
      null,
    warningDescEl: document.getElementById('squad-warning-desc'),
    warningSlotStripEl: document.getElementById('warning-slot-strip'),
  }
}

export interface ModalEventCallbacks {
  onCancel: () => void
  onApplyActivePreset: () => void
  onSelectPreset: (preset: SquadMixPreset) => void
  onClosePresetsMenu: () => void
  onAutoPickBalanced: () => void
  onClearRoster: () => void
  onConfirmClick: () => void
  onProceedToBattle: () => void
  onEscapeKey: (event: KeyboardEvent) => void
  onLanguageChange: () => void
  onDifficultyChange: () => void
  onForeignUnitsChange: () => void
  onLevelConfigChange: () => void
  onInfiniteResourcesChange: () => void
}

export function bindSelectionModalEvents(dom: ModalDomRefs, callbacks: ModalEventCallbacks): void {
  dom.closeBtn?.addEventListener('click', callbacks.onCancel)
  dom.backdropEl?.addEventListener('click', callbacks.onCancel)
  dom.chromeRefs.bestMixBtn?.addEventListener('click', callbacks.onApplyActivePreset)

  dom.mixPresetsBtn?.addEventListener('click', (event) => {
    event.stopPropagation()
    SoundManager.getInstance().playClick()
    const menu = dom.chromeRefs.mixPresetsMenu
    if (!menu) {
      return
    }
    const isHidden = menu.classList.contains('hidden')
    menu.classList.toggle('hidden', !isHidden)
    dom.mixPresetsBtn?.setAttribute('aria-expanded', isHidden ? 'true' : 'false')
  })

  dom.chromeRefs.mixPresetsMenu
    ?.querySelectorAll<HTMLElement>('.preset-menu-item')
    .forEach((item) => {
      item.addEventListener('click', (event) => {
        event.stopPropagation()
        callbacks.onSelectPreset((item.dataset.preset as SquadMixPreset) || 'best')
        callbacks.onClosePresetsMenu()
      })
    })

  document.addEventListener('click', (event) => {
    const menu = dom.chromeRefs.mixPresetsMenu
    if (menu && !menu.classList.contains('hidden')) {
      if (!(event.target as HTMLElement | null)?.closest('.best-mix-action-group')) {
        callbacks.onClosePresetsMenu()
      }
    }
  })

  dom.autoPickBtn?.addEventListener('click', callbacks.onAutoPickBalanced)
  dom.clearBtn?.addEventListener('click', callbacks.onClearRoster)
  dom.chromeRefs.confirmBtn?.addEventListener('click', callbacks.onConfirmClick)

  const closeWarn = () => {
    SoundManager.getInstance().playClick()
    dom.warningModalEl?.classList.add('hidden')
  }
  dom.closeWarningBtn?.addEventListener('click', closeWarn)
  dom.warningBackdropEl?.addEventListener('click', closeWarn)
  dom.warningAdjustBtn?.addEventListener('click', closeWarn)
  dom.warningProceedBtn?.addEventListener('click', callbacks.onProceedToBattle)

  const bindBadge = (el: HTMLElement | null, handler: () => void) => {
    el?.addEventListener('click', handler)
    el?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        handler()
      }
    })
  }
  bindBadge(dom.chromeRefs.foreignUnitsBadgeEl, () => {
    if (getForeignUnitsMode() === 'limited') {
      SoundManager.getInstance().playClick()
      void window.__openForeignWorldsModal?.()
    } else {
      window.__openSettings?.('gameplay')
    }
  })
  bindBadge(dom.chromeRefs.difficultyBadgeEl, () => window.__openSettings?.('gameplay'))

  dom.tabsContainerEl?.addEventListener(
    'wheel',
    (event) => {
      if (
        dom.tabsContainerEl &&
        dom.tabsContainerEl.scrollWidth > dom.tabsContainerEl.clientWidth &&
        Math.abs(event.deltaY) > Math.abs(event.deltaX)
      ) {
        event.preventDefault()
        dom.tabsContainerEl.scrollLeft += event.deltaY
      }
    },
    { passive: false },
  )

  window.addEventListener('keydown', callbacks.onEscapeKey)
  window.addEventListener('languagechange', callbacks.onLanguageChange)
  window.addEventListener('difficultysettingchanged', callbacks.onDifficultyChange)
  window.addEventListener('foreignunitssettingchanged', callbacks.onForeignUnitsChange)
  window.addEventListener('levelconfigchanged', callbacks.onLevelConfigChange)
  window.addEventListener('infiniteresourcessettingchanged', callbacks.onInfiniteResourcesChange)
}

export function isSameDefenderId(idA: string, idB: string, realm: string): boolean {
  if (idA === idB) {
    return true
  }
  const normalized = realm.toLowerCase().trim()
  return (
    (idA === 'sunflower' && idB === `sunflower_${normalized}`) ||
    (idB === 'sunflower' && idA === `sunflower_${normalized}`)
  )
}

export function hasSelectedCurrencyProducer(selected: string[], realm: string): boolean {
  return selected.some((id) => {
    const unit = getRawDefenderInfo(id, realm) || DEFENDERS_MAP[id]
    return Boolean(unit && isCurrencyProducer(unit))
  })
}

export function isCurrencyProducerAvailableInRealm(realm: string): boolean {
  return getDefendersListForRealm(realm).some((d) => isCurrencyProducer(d))
}

export function resolveInitialLoadout(options: SelectionModalOptions, limit: number): string[] {
  const hostRealm = (options.realm || 'svartalfheim').toLowerCase().trim()
  let selected =
    options.initialSelected && options.initialSelected.length > 0
      ? options.initialSelected.slice(0, limit)
      : getSavedLoadout(options.level, options.realm)

  selected = selected.map((id) => (id === `sunflower_${hostRealm}` ? 'sunflower' : id))
  if (getForeignUnitsMode() !== 'allow') {
    selected = selected.filter((id) => isDefenderAllowedInRealm(id, options.realm))
  }
  if (selected.length === 0) {
    selected = getBestPossibleMixLoadout(options.level, options.realm).map((id) =>
      id === `sunflower_${hostRealm}` ? 'sunflower' : id,
    )
  }
  return selected.slice(0, limit)
}

export function detectMatchingPreset(
  options: SelectionModalOptions | null,
  selected: string[],
): SquadMixPreset | null {
  if (!options) {
    return null
  }
  const realm = (options.realm || 'midgard').toLowerCase().trim()
  const presets: SquadMixPreset[] = ['best', 'heavy_attack', 'fortified', 'balanced']
  for (const preset of presets) {
    const loadout = getBestPossibleMixLoadout(options.level, options.realm, preset).map((id) =>
      id === `sunflower_${realm}` ? 'sunflower' : id,
    )
    if (
      selected.length === loadout.length &&
      selected.every((id, idx) => isSameDefenderId(id, loadout[idx], realm))
    ) {
      return preset
    }
  }
  return null
}

export function getRosterGridSignature(realm: string): string {
  const mode = getForeignUnitsMode()
  const lang = document.body?.dataset.lang || 'en'
  const limitedKey = mode === 'limited' ? getLimitedForeignWorlds().join(',') : ''
  return `${realm}|${lang}|${mode}|${limitedKey}`
}

export function computePresetApplication(
  options: SelectionModalOptions,
  currentSelected: string[],
  preset: SquadMixPreset,
): { next: string[]; toastMessage: string } {
  const realm = (options.realm || 'midgard').toLowerCase().trim()
  const next = getBestPossibleMixLoadout(options.level, options.realm, preset).map((id) =>
    id === `sunflower_${realm}` ? 'sunflower' : id,
  )
  const alreadyEquipped =
    currentSelected.length === next.length &&
    currentSelected.every((id, idx) => isSameDefenderId(id, next[idx], realm))
  const meta = PRESET_DEFINITIONS[preset] || PRESET_DEFINITIONS.best
  const status = alreadyEquipped
    ? t('alreadyEquipped') || 'Already Equipped'
    : t('applied') || 'Applied'
  return {
    next,
    toastMessage: `✦ ${t(meta.nameKey) || meta.defaultName} · ${status}`,
  }
}
