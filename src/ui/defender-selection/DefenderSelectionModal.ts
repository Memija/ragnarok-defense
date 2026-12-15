import { getForeignUnitsMode, getInfiniteResourcesForLevel } from '@/config'
import { DEFENDERS_MAP, getDefenderInfo, isDefenderAllowedInRealm, type WorldId } from '@/data'
import { SoundManager } from '@/engine/audio'
import { t } from '@/i18n'
import type { DefenderSelectionModalHandle } from '@/types'
import { ForeignWorldsModal } from '@/ui/foreign-worlds-modal'
import { getDefenderSlotLimit, saveLoadout, type SquadMixPreset } from '@/utils/loadout-presets'

import {
  ModalFeedbackController,
  syncCardEntries,
  updateModalHeaderChrome,
  updatePresetButtonAndMenu,
  updateSelectionCountChrome,
} from './modal-chrome'
import {
  bindSelectionModalEvents,
  computePresetApplication,
  detectMatchingPreset,
  getRosterGridSignature,
  hasSelectedCurrencyProducer,
  isCurrencyProducerAvailableInRealm,
  isSameDefenderId,
  type ModalDomRefs,
  querySelectionModalDom,
  resolveInitialLoadout,
} from './modal-events'
import type { SelectionModalOptions } from './presets'
import {
  buildRosterGrid,
  type CardEntry,
  renderEquippedSlotsPreview,
  renderWorldFilterTabs,
} from './roster-renderer'
import { renderSynergyBar } from './synergy-renderer'
import { renderWarningModalContent, type WarningState } from './warning-modal'

export class DefenderSelectionModal implements DefenderSelectionModalHandle {
  private dom: ModalDomRefs
  private feedback = new ModalFeedbackController()
  private warningState: WarningState = { isIncomplete: false, isMissingProducer: false }
  private activePreset: SquadMixPreset = 'best'
  private currentOptions: SelectionModalOptions | null = null
  private selected: string[] = []
  private limit = 4
  private activeWorldFilter: 'all' | WorldId = 'all'
  private cachedGridSignature = ''
  private cachedSectionEls: HTMLElement[] = []
  private cachedCardEntries: CardEntry[] = []
  private tokenIconCache = new Map<string, string>()

  constructor() {
    this.dom = querySelectionModalDom()
    bindSelectionModalEvents(this.dom, {
      onCancel: () => {
        SoundManager.getInstance().playClick()
        this.close()
        this.currentOptions?.onCancel?.()
      },
      onApplyActivePreset: () => this.applyMixPreset(this.activePreset),
      onSelectPreset: (preset) => this.applyMixPreset(preset),
      onClosePresetsMenu: () => this.closePresetsMenu(),
      onAutoPickBalanced: () => {
        if (this.currentOptions) {
          this.applyMixPreset('balanced')
        }
      },
      onClearRoster: () => {
        SoundManager.getInstance().playClick()
        this.selected = []
        this.feedback.showToast(this.dom.toastEl, t('rosterCleared') || '✕ Squad Cleared')
        this.syncSelectionState()
      },
      onConfirmClick: () => this.handleConfirmClick(),
      onProceedToBattle: () => this.proceedToBattle(),
      onEscapeKey: (event) => this.handleEscapeKey(event),
      onLanguageChange: () => this.handleLanguageChange(),
      onDifficultyChange: () => this.refreshHeader(),
      onForeignUnitsChange: () => this.handleForeignUnitsChange(),
      onLevelConfigChange: () => this.handleLevelConfigChange(),
      onInfiniteResourcesChange: () => {
        if (this.currentOptions && this.isModalVisible()) {
          this.syncSelectionState()
        }
      },
    })
  }

  private isModalVisible(): boolean {
    return Boolean(this.dom.modalEl && !this.dom.modalEl.classList.contains('hidden'))
  }

  private handleEscapeKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || ForeignWorldsModal.getInstance()?.isOpen()) {
      return
    }
    const settingsModal = document.getElementById('settings-modal')
    if (settingsModal && !settingsModal.classList.contains('hidden')) {
      return
    }
    const menu = this.dom.chromeRefs.mixPresetsMenu
    if (menu && !menu.classList.contains('hidden')) {
      this.closePresetsMenu()
      return
    }
    if (this.dom.warningModalEl && !this.dom.warningModalEl.classList.contains('hidden')) {
      this.dom.warningModalEl.classList.add('hidden')
      return
    }
    if (this.isModalVisible()) {
      this.close()
      this.currentOptions?.onCancel?.()
    }
  }

  private handleLanguageChange(): void {
    this.renderWorldTabs()
    this.refreshHeader()
    if (this.isModalVisible()) {
      this.render()
    }
    if (this.dom.warningModalEl && !this.dom.warningModalEl.classList.contains('hidden')) {
      this.updateWarningModalContent()
    }
  }

  private handleForeignUnitsChange(): void {
    if (this.currentOptions && getForeignUnitsMode() !== 'allow') {
      const realm = this.currentOptions.realm
      this.selected = this.selected.filter((id) => isDefenderAllowedInRealm(id, realm))
    }
    if (this.isModalVisible()) {
      this.renderWorldTabs()
      this.refreshHeader()
      this.render()
    }
  }

  private handleLevelConfigChange(): void {
    if (!this.currentOptions || !this.isModalVisible()) {
      return
    }
    this.limit = getDefenderSlotLimit(this.currentOptions.level)
    if (this.selected.length > this.limit) {
      this.selected = this.selected.slice(0, this.limit)
    }
    this.syncSelectionState()
  }

  private handleConfirmClick(): void {
    if (this.selected.length === 0) {
      return
    }
    const realm = this.currentOptions?.realm || 'midgard'
    const isInfinite = getInfiniteResourcesForLevel(this.currentOptions?.level || 1)
    const isMissingProducer =
      !isInfinite &&
      isCurrencyProducerAvailableInRealm(realm) &&
      !hasSelectedCurrencyProducer(this.selected, realm)
    const isIncomplete = this.selected.length < this.limit

    if (isIncomplete || isMissingProducer) {
      SoundManager.getInstance().playClick()
      this.warningState = { isIncomplete, isMissingProducer }
      this.updateWarningModalContent()
      this.dom.warningModalEl?.classList.remove('hidden')
    } else {
      this.proceedToBattle()
    }
  }

  private isSameDefender = (idA: string, idB: string): boolean =>
    isSameDefenderId(idA, idB, this.currentOptions?.realm || 'midgard')

  private updateWarningModalContent(): void {
    renderWarningModalContent(
      {
        modalEl: this.dom.warningModalEl,
        titleEl: this.dom.warningTitleEl,
        descEl: this.dom.warningDescEl,
        slotStripEl: this.dom.warningSlotStripEl,
      },
      this.warningState,
      this.selected,
      this.limit,
      this.currentOptions?.realm || 'midgard',
    )
  }

  private proceedToBattle(): void {
    SoundManager.getInstance().playPlant()
    saveLoadout(this.selected)
    const chosen = [...this.selected]
    this.dom.warningModalEl?.classList.add('hidden')
    this.close()
    this.currentOptions?.onConfirm(chosen)
  }

  private refreshHeader(): void {
    if (this.currentOptions) {
      updateModalHeaderChrome(this.dom.chromeRefs, this.currentOptions, this.activePreset)
    } else {
      updatePresetButtonAndMenu(this.dom.chromeRefs, this.activePreset)
    }
  }

  private renderWorldTabs(): void {
    if (!this.dom.tabsContainerEl) {
      return
    }
    this.activeWorldFilter = renderWorldFilterTabs({
      container: this.dom.tabsContainerEl,
      currentRealm: this.currentOptions?.realm || 'midgard',
      activeWorldFilter: this.activeWorldFilter,
      onSelectFilter: (filter, btn) => {
        this.activeWorldFilter = filter
        this.dom.tabsContainerEl?.querySelectorAll<HTMLElement>('.cat-tab').forEach((tab) => {
          tab.classList.toggle('active', tab.dataset.world === this.activeWorldFilter)
        })
        btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
        SoundManager.getInstance().playClick()
        this.renderGrid()
      },
    })
  }

  public getActiveLevel(): number | null {
    return this.isModalVisible() && this.currentOptions ? this.currentOptions.level : null
  }

  public open(options: SelectionModalOptions): void {
    const activeGame = window.__getGame?.()
    if (options.isMidGame || (activeGame && activeGame.gameState === 'playing')) {
      return
    }
    this.currentOptions = options
    this.limit = getDefenderSlotLimit(options.level)
    const hostRealm = (options.realm || 'svartalfheim').toLowerCase().trim() as WorldId
    this.selected = resolveInitialLoadout(options, this.limit)
    this.activeWorldFilter = hostRealm
    this.activePreset = detectMatchingPreset(this.currentOptions, this.selected) || 'best'
    this.renderWorldTabs()
    this.refreshHeader()
    this.render()
    this.dom.modalEl?.classList.remove('hidden')
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'))
  }

  public close(): void {
    this.closePresetsMenu()
    this.dom.modalEl?.classList.add('hidden')
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'))
    if (this.currentOptions?.isMidGame) {
      window.__getGame?.()?.resume()
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    document.body.focus()
  }

  private toggleDefender = (id: string): void => {
    const realm = this.currentOptions?.realm || 'midgard'
    if (!isDefenderAllowedInRealm(id, realm)) {
      SoundManager.getInstance().playExplosion()
      const defInfo = getDefenderInfo(id, realm) || DEFENDERS_MAP[id]
      const tpl =
        t('foreignUnitRestrictedToast') || '🔒 {name} is restricted to its home realm in Settings'
      this.feedback.showToast(this.dom.toastEl, tpl.replace('{name}', defInfo ? defInfo.name : id))
      return
    }
    const idx = this.selected.findIndex((selId) => this.isSameDefender(selId, id))
    if (idx !== -1) {
      this.selected.splice(idx, 1)
      SoundManager.getInstance().playClick()
    } else if (this.selected.length < this.limit) {
      this.selected.push(id)
      SoundManager.getInstance().playClick()
      this.feedback.pulse(this.dom.slotsPreviewEl, 'slots-pulse-anim', 450, 'slots')
    } else {
      SoundManager.getInstance().playExplosion()
      const tpl =
        t('squadCapacityFullToast') ||
        'Squad capacity full ({max}/{max})! Click an equipped defender above to remove.'
      this.feedback.showToast(this.dom.toastEl, tpl.replace(/{max}/g, String(this.limit)))
      this.feedback.pulse(this.dom.chromeRefs.capacityCountEl, 'capacity-alert-anim', 500, 'cap')
      return
    }
    this.syncSelectionState()
  }

  private syncSelectionState(): void {
    this.activePreset =
      detectMatchingPreset(this.currentOptions, this.selected) || this.activePreset
    updatePresetButtonAndMenu(this.dom.chromeRefs, this.activePreset)
    this.updateSelectionChrome()
    this.renderEquippedSlots()
    this.syncGridSelectionState()
    this.renderSynergy()
  }

  private updateSelectionChrome(): void {
    const realm = this.currentOptions?.realm || 'midgard'
    updateSelectionCountChrome({
      refs: this.dom.chromeRefs,
      selectedCount: this.selected.length,
      limit: this.limit,
      level: this.currentOptions?.level || 1,
      isProducerAvailable: isCurrencyProducerAvailableInRealm(realm),
      hasSelectedProducer: hasSelectedCurrencyProducer(this.selected, realm),
    })
  }

  private syncGridSelectionState(): void {
    syncCardEntries({
      entries: this.cachedCardEntries,
      selected: this.selected,
      limit: this.limit,
      realm: this.currentOptions?.realm || 'midgard',
      isSameDefender: this.isSameDefender,
    })
  }

  private render(): void {
    this.activePreset =
      detectMatchingPreset(this.currentOptions, this.selected) || this.activePreset
    updatePresetButtonAndMenu(this.dom.chromeRefs, this.activePreset)
    this.updateSelectionChrome()
    this.renderEquippedSlots()
    this.renderGrid()
    this.renderSynergy()
  }

  private renderSynergy(): void {
    if (!this.currentOptions) {
      return
    }
    renderSynergyBar(
      {
        titleEl: this.dom.synergyTitleEl,
        scoreBadgeEl: this.dom.synergyScoreBadgeEl,
        tokensListEl: this.dom.synergyTokensListEl,
      },
      this.selected,
      this.limit,
      this.currentOptions.realm || 'midgard',
    )
  }

  private renderEquippedSlots(): void {
    if (!this.dom.slotsPreviewEl) {
      return
    }
    renderEquippedSlotsPreview({
      container: this.dom.slotsPreviewEl,
      selected: this.selected,
      limit: this.limit,
      currentRealm: this.currentOptions?.realm || 'midgard',
      tokenIconCache: this.tokenIconCache,
      onToggleDefender: this.toggleDefender,
    })
  }

  private renderGrid(): void {
    if (!this.dom.gridEl) {
      return
    }
    const realm = this.currentOptions?.realm || 'midgard'
    const gridSig = getRosterGridSignature(realm)

    if (
      this.cachedGridSignature === gridSig &&
      this.cachedSectionEls.length > 0 &&
      this.dom.gridEl.children.length > 0
    ) {
      for (const sec of this.cachedSectionEls) {
        sec.style.display =
          this.activeWorldFilter !== 'all' && sec.dataset.world !== this.activeWorldFilter
            ? 'none'
            : ''
      }
      this.syncGridSelectionState()
      return
    }

    this.cachedGridSignature = gridSig
    const built = buildRosterGrid({
      gridEl: this.dom.gridEl,
      selected: this.selected,
      limit: this.limit,
      currentRealm: realm,
      activeWorldFilter: this.activeWorldFilter,
      isSameDefender: this.isSameDefender,
      onToggleDefender: this.toggleDefender,
      onOpenForeignSettings: () => window.__openSettings?.('gameplay'),
    })
    this.cachedSectionEls = built.sectionEls
    this.cachedCardEntries = built.cardEntries
  }

  private applyMixPreset(preset: SquadMixPreset = 'best'): void {
    if (!this.currentOptions) {
      return
    }
    this.activePreset = preset
    const { next, toastMessage } = computePresetApplication(
      this.currentOptions,
      this.selected,
      preset,
    )
    this.selected = next
    SoundManager.getInstance().playPlant()
    this.feedback.pulse(this.dom.slotsPreviewEl, 'slots-pulse-anim', 450, 'slots')
    this.feedback.showToast(this.dom.toastEl, toastMessage)
    this.syncSelectionState()
  }

  private closePresetsMenu(): void {
    this.dom.chromeRefs.mixPresetsMenu?.classList.add('hidden')
    this.dom.mixPresetsBtn?.setAttribute('aria-expanded', 'false')
  }
}
