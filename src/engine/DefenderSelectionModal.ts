import {
  DEFENDERS_MAP,
  CATEGORIES,
  type WorldId,
  getDefenderSlotLimit,
  getBestPossibleMixLoadout,
  getSquadSynergies,
  type SquadMixPreset,
  getSavedLoadout,
  saveLoadout,
  getLocalizedDefender,
  getDefenderInfo,
  getRawDefenderInfo,
  getDefendersListForRealm,
  getDefendersGroupedByWorld,
  getWorldMeta,
  isCurrencyProducer,
  isDefenderAllowedInRealm
} from './DefenderRegistry';
import { getForeignUnitsMode, getLimitedForeignWorlds, isForeignWorldAllowedInLimited, getInfiniteResourcesForLevel, getDifficultyLevel } from './GameConfig';
import { ForeignWorldsModal } from './ForeignWorldsModal';
import { SoundManager } from './SoundManager';
import { t } from '../i18n';
import { getRealmCurrency, getRealmCurrencyName } from './Currency';

export interface SelectionModalOptions {
  realm: string;
  city?: string;
  level: number;
  initialSelected?: string[];
  isMidGame?: boolean;
  onConfirm: (selectedDefenders: string[]) => void;
  onCancel?: () => void;
}

export interface PresetMeta {
  id: SquadMixPreset;
  nameKey: string;
  defaultName: string;
  icon: string;
  tag: string;
  titleKey: string;
  defaultTitle: string;
}

export const PRESET_DEFINITIONS: Record<SquadMixPreset, PresetMeta> = {
  best: {
    id: 'best',
    nameKey: 'presetBestName',
    defaultName: 'Best Possible Mix',
    icon: '⚡',
    tag: 'Optimal',
    titleKey: 'presetBestDesc',
    defaultTitle: 'Ideal synergy of Economy, Defense, Ranged Attack & Crowd Control'
  },
  heavy_attack: {
    id: 'heavy_attack',
    nameKey: 'presetHeavyName',
    defaultName: 'Heavy Firepower',
    icon: '⚔️',
    tag: 'Attack',
    titleKey: 'presetHeavyDesc',
    defaultTitle: 'Maximum sustained damage, fireballs & explosive burst'
  },
  fortified: {
    id: 'fortified',
    nameKey: 'presetFortifiedName',
    defaultName: 'Fortified Bastion',
    icon: '🛡️',
    tag: 'Defense',
    titleKey: 'presetFortifiedDesc',
    defaultTitle: 'High health stone walls, icy slow & paralyzing butter'
  },
  balanced: {
    id: 'balanced',
    nameKey: 'presetBalancedName',
    defaultName: 'Balanced Squad',
    icon: '⚖️',
    tag: 'Balanced',
    titleKey: 'presetBalancedDesc',
    defaultTitle: 'Standard versatile defensive loadout'
  }
};

export class DefenderSelectionModal {
  private modalEl: HTMLElement | null;
  private backdropEl: HTMLElement | null;
  private closeBtn: HTMLElement | null;
  private gridEl: HTMLElement | null;
  private slotsPreviewEl: HTMLElement | null;
  private capacityCountEl: HTMLElement | null;
  private levelBadgeEl: HTMLElement | null;
  private autoPickBtn: HTMLElement | null;
  private bestMixBtn: HTMLElement | null;
  private bestMixIconEl: HTMLElement | null;
  private bestMixTextEl: HTMLElement | null;
  private bestMixTagEl: HTMLElement | null;
  private activePreset: SquadMixPreset = 'best';
  private mixPresetsBtn: HTMLElement | null;
  private mixPresetsMenu: HTMLElement | null;
  private synergyBarEl: HTMLElement | null;
  private synergyTitleEl: HTMLElement | null;
  private synergyTokensListEl: HTMLElement | null;
  private synergyScoreBadgeEl: HTMLElement | null;
  private toastEl: HTMLElement | null;
  private toastTimeout: any = null;
  private slotsPulseTimeout: any = null;
  private capacityAlertTimeout: any = null;
  private clearBtn: HTMLElement | null;
  private confirmBtn: HTMLElement | null;
  private confirmPillEl: HTMLElement | null;
  private tabsContainerEl: HTMLElement | null;
  private foreignUnitsBadgeEl: HTMLElement | null;
  private difficultyBadgeEl: HTMLElement | null;

  // Warning Modal Elements
  private warningModalEl: HTMLElement | null;
  private warningBackdropEl: HTMLElement | null;
  private closeWarningBtn: HTMLElement | null;
  private warningProceedBtn: HTMLElement | null;
  private warningAdjustBtn: HTMLElement | null;
  private warningTitleEl: HTMLElement | null;
  private warningDescEl: HTMLElement | null;
  private warningSlotStripEl: HTMLElement | null;

  private warningState = { isIncomplete: false, isMissingProducer: false };

  private currentOptions: SelectionModalOptions | null = null;
  private selected: string[] = [];
  private limit: number = 4;
  private activeWorldFilter: 'all' | WorldId = 'all';
  private cachedGridSignature: string = '';
  private cachedSectionEls: HTMLElement[] = [];
  private cachedCardEntries: { card: HTMLElement; badge: HTMLElement | null; unitId: string }[] = [];
  private tokenIconCache = new Map<string, string>();

  constructor() {
    this.modalEl = document.getElementById('defender-modal');
    this.backdropEl = this.modalEl?.querySelector('.defender-modal-backdrop') || null;
    this.closeBtn = document.getElementById('close-defender-btn');
    this.gridEl = document.getElementById('defender-grid');
    this.slotsPreviewEl = document.getElementById('equipped-slots-preview');
    this.capacityCountEl = document.getElementById('capacity-count');
    this.levelBadgeEl = document.getElementById('capacity-level-badge');
    this.autoPickBtn = document.getElementById('auto-pick-btn');
    this.bestMixBtn = document.getElementById('best-mix-btn');
    this.bestMixIconEl = this.bestMixBtn?.querySelector('.btn-icon') || null;
    this.bestMixTextEl = this.bestMixBtn?.querySelector('.btn-text') || null;
    this.bestMixTagEl = this.bestMixBtn?.querySelector('.mix-tag') || null;
    this.mixPresetsBtn = document.getElementById('mix-presets-btn');
    this.mixPresetsMenu = document.getElementById('mix-presets-menu');
    this.synergyBarEl = document.getElementById('squad-synergy-bar');
    this.synergyTitleEl = this.synergyBarEl?.querySelector('.synergy-title') || document.getElementById('synergy-title');
    this.synergyTokensListEl = this.synergyBarEl?.querySelector('#synergy-tokens-list') || document.getElementById('synergy-tokens-list');
    this.synergyScoreBadgeEl = this.synergyBarEl?.querySelector('#synergy-score-badge') || document.getElementById('synergy-score-badge');
    this.toastEl = document.getElementById('squad-toast');
    this.clearBtn = document.getElementById('clear-roster-btn');
    this.confirmBtn = document.getElementById('confirm-defenders-btn');
    this.confirmPillEl = document.getElementById('confirm-slots-pill');
    this.tabsContainerEl = document.getElementById('category-tabs');
    this.foreignUnitsBadgeEl = document.getElementById('foreign-units-rule-badge');
    this.difficultyBadgeEl = document.getElementById('difficulty-rule-badge');

    this.warningModalEl = document.getElementById('squad-warning-modal');
    this.warningBackdropEl = this.warningModalEl?.querySelector('.squad-warning-backdrop') || null;
    this.closeWarningBtn = document.getElementById('close-warning-btn');
    this.warningProceedBtn = document.getElementById('warning-proceed-btn');
    this.warningAdjustBtn = document.getElementById('warning-adjust-btn');
    this.warningTitleEl = document.getElementById('squad-warning-title') || (this.warningModalEl?.querySelector('.warning-title') as HTMLElement) || null;
    this.warningDescEl = document.getElementById('squad-warning-desc');
    this.warningSlotStripEl = document.getElementById('warning-slot-strip');

    this.bindEvents();
  }

  private bindEvents() {
    this.closeBtn?.addEventListener('click', () => {
      SoundManager.getInstance().playClick();
      this.close();
      this.currentOptions?.onCancel?.();
    });

    this.backdropEl?.addEventListener('click', () => {
      SoundManager.getInstance().playClick();
      this.close();
      this.currentOptions?.onCancel?.();
    });

    this.bestMixBtn?.addEventListener('click', () => {
      this.applyMixPreset(this.activePreset);
    });

    this.mixPresetsBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      SoundManager.getInstance().playClick();
      this.togglePresetsMenu();
    });

    this.mixPresetsMenu?.querySelectorAll<HTMLElement>('.preset-menu-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const preset = (item.dataset.preset as SquadMixPreset) || 'best';
        this.applyMixPreset(preset);
        this.closePresetsMenu();
      });
    });

    document.addEventListener('click', (e) => {
      if (this.mixPresetsMenu && !this.mixPresetsMenu.classList.contains('hidden')) {
        const target = e.target as HTMLElement;
        if (!target.closest('.best-mix-action-group')) {
          this.closePresetsMenu();
        }
      }
    });

    this.autoPickBtn?.addEventListener('click', () => {
      if (!this.currentOptions) return;
      this.applyMixPreset('balanced');
    });

    this.clearBtn?.addEventListener('click', () => {
      SoundManager.getInstance().playClick();
      this.selected = [];
      this.showToast(t('rosterCleared') || '✕ Squad Cleared');
      this.syncSelectionState();
    });

    this.confirmBtn?.addEventListener('click', () => {
      if (this.selected.length === 0) return;
      const isInfinite = getInfiniteResourcesForLevel(this.currentOptions?.level || 1);
      const producerAvailable = this.isCurrencyProducerAvailable();
      const hasProducer = this.hasSelectedCurrencyProducer();
      const isMissingProducer = !isInfinite && producerAvailable && !hasProducer;
      const isIncomplete = this.selected.length < this.limit;

      if (isIncomplete || isMissingProducer) {
        this.openWarningModal(isIncomplete, isMissingProducer);
      } else {
        this.proceedToBattle();
      }
    });

    this.closeWarningBtn?.addEventListener('click', () => {
      SoundManager.getInstance().playClick();
      this.closeWarningModal();
    });

    this.warningBackdropEl?.addEventListener('click', () => {
      SoundManager.getInstance().playClick();
      this.closeWarningModal();
    });

    this.warningAdjustBtn?.addEventListener('click', () => {
      SoundManager.getInstance().playClick();
      this.closeWarningModal();
    });

    this.warningProceedBtn?.addEventListener('click', () => {
      this.proceedToBattle();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (ForeignWorldsModal.getInstance()?.isOpen()) {
          return;
        }
        const settingsModal = document.getElementById('settings-modal');
        if (settingsModal && !settingsModal.classList.contains('hidden')) {
          return;
        }
        if (this.mixPresetsMenu && !this.mixPresetsMenu.classList.contains('hidden')) {
          this.closePresetsMenu();
          return;
        }
        if (this.warningModalEl && !this.warningModalEl.classList.contains('hidden')) {
          this.closeWarningModal();
          return;
        }
        if (this.modalEl && !this.modalEl.classList.contains('hidden')) {
          this.close();
          this.currentOptions?.onCancel?.();
        }
      }
    });

    window.addEventListener('languagechange', () => {
      this.renderWorldTabs();
      this.updateModalHeaderAndButton();
      this.updatePresetButtonAndMenu();
      if (this.modalEl && !this.modalEl.classList.contains('hidden')) {
        this.render();
      }
      if (this.warningModalEl && !this.warningModalEl.classList.contains('hidden')) {
        this.updateWarningModalContent();
      }
    });

    const openForeignUnitsSettings = () => {
      if (getForeignUnitsMode() === 'limited') {
        SoundManager.getInstance().playClick();
        ForeignWorldsModal.getInstance()?.open();
      } else {
        (window as any).__openSettings?.('gameplay');
      }
    };

    this.foreignUnitsBadgeEl?.addEventListener('click', openForeignUnitsSettings);
    this.foreignUnitsBadgeEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openForeignUnitsSettings();
      }
    });

    const openDifficultySettings = () => {
      (window as any).__openSettings?.('gameplay');
    };

    this.difficultyBadgeEl?.addEventListener('click', openDifficultySettings);
    this.difficultyBadgeEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDifficultySettings();
      }
    });

    this.tabsContainerEl?.addEventListener('wheel', (e) => {
      if (!this.tabsContainerEl) return;
      if (this.tabsContainerEl.scrollWidth > this.tabsContainerEl.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        this.tabsContainerEl.scrollLeft += e.deltaY;
      }
    }, { passive: false });

    window.addEventListener('foreignunitssettingchanged', () => {
      if (this.currentOptions) {
        const realm = this.currentOptions.realm;
        if (getForeignUnitsMode() !== 'allow') {
          this.selected = this.selected.filter(id => isDefenderAllowedInRealm(id, realm));
        }
      }
      if (this.modalEl && !this.modalEl.classList.contains('hidden')) {
        this.renderWorldTabs();
        this.updateModalHeaderAndButton();
        this.render();
      }
    });

    window.addEventListener('difficultysettingchanged', () => {
      this.updateModalHeaderAndButton();
    });

    window.addEventListener('levelconfigchanged', () => {
      if (this.currentOptions && this.modalEl && !this.modalEl.classList.contains('hidden')) {
        this.limit = getDefenderSlotLimit(this.currentOptions.level);
        if (this.selected.length > this.limit) {
          this.selected = this.selected.slice(0, this.limit);
        }
        this.syncSelectionState();
      }
    });

    window.addEventListener('infiniteresourcessettingchanged', () => {
      if (this.currentOptions && this.modalEl && !this.modalEl.classList.contains('hidden')) {
        this.syncSelectionState();
      }
    });
  }

  private hasSelectedCurrencyProducer(): boolean {
    const currentRealm = this.currentOptions?.realm || 'midgard';
    return this.selected.some(id => {
      const unit = getRawDefenderInfo(id, currentRealm) || DEFENDERS_MAP[id];
      return Boolean(unit && isCurrencyProducer(unit));
    });
  }

  private isCurrencyProducerAvailable(): boolean {
    const currentRealm = this.currentOptions?.realm || 'midgard';
    const defendersList = getDefendersListForRealm(currentRealm);
    return defendersList.some(def => isCurrencyProducer(def));
  }

  private isSameDefender(idA: string, idB: string): boolean {
    if (idA === idB) return true;
    const currentRealm = (this.currentOptions?.realm || 'midgard').toLowerCase().trim();
    if (
      (idA === 'sunflower' && idB === `sunflower_${currentRealm}`) ||
      (idB === 'sunflower' && idA === `sunflower_${currentRealm}`)
    ) {
      return true;
    }
    return false;
  }

  private pulseEquippedSlots() {
    if (!this.slotsPreviewEl) return;
    if (this.slotsPulseTimeout) clearTimeout(this.slotsPulseTimeout);
    this.slotsPreviewEl.classList.add('slots-pulse-anim');
    this.slotsPulseTimeout = setTimeout(() => {
      this.slotsPreviewEl?.classList.remove('slots-pulse-anim');
      this.slotsPulseTimeout = null;
    }, 450);
  }

  private pulseCapacityInfo() {
    if (!this.capacityCountEl) return;
    if (this.capacityAlertTimeout) clearTimeout(this.capacityAlertTimeout);
    this.capacityCountEl.classList.add('capacity-alert-anim');
    this.capacityCountEl.animate?.(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(4px)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(4px)' },
        { transform: 'translateX(0)' }
      ],
      { duration: 450, easing: 'ease-in-out' }
    );
    this.capacityAlertTimeout = setTimeout(() => {
      this.capacityCountEl?.classList.remove('capacity-alert-anim');
      this.capacityAlertTimeout = null;
    }, 500);
  }

  private openWarningModal(isIncomplete: boolean = false, isMissingProducer: boolean = false) {
    SoundManager.getInstance().playClick();
    this.warningState = { isIncomplete, isMissingProducer };
    this.updateWarningModalContent();
    this.warningModalEl?.classList.remove('hidden');
  }

  private updateWarningModalContent() {
    const { isIncomplete, isMissingProducer } = this.warningState;
    const currentRealm = this.currentOptions?.realm || 'midgard';
    const currency = getRealmCurrency(currentRealm);
    const currencyName = getRealmCurrencyName(currentRealm);
    const defendersList = getDefendersListForRealm(currentRealm);
    const sampleProducer = defendersList.find(d => isCurrencyProducer(d));
    const sampleProducerName = sampleProducer ? sampleProducer.name : (t('def_sunflower_name') || 'Solflower');

    if (this.warningTitleEl) {
      if (isMissingProducer && !isIncomplete) {
        this.warningTitleEl.textContent = t('noProducerTitle') || 'No Producing Units';
      } else if (isMissingProducer && isIncomplete) {
        this.warningTitleEl.textContent = t('squadWarningTitle') || 'Squad Warning';
      } else {
        this.warningTitleEl.textContent = t('squadIncompleteTitle') || 'Incomplete Squad';
      }
    }

    if (this.warningDescEl) {
      if (isMissingProducer && !isIncomplete) {
        const template = t('noProducerWarning') || 'You have not selected any {currency} producing units (such as {producer}). Without generating {currencyName}, you will struggle to summon reinforcements as the battle progresses! Are you sure you want to proceed?';
        this.warningDescEl.innerHTML = template
          .replace('{currency}', `<strong class="hl-currency">${currency.symbol}</strong>`)
          .replace('{currencyName}', `<strong class="hl-currency">${currencyName}</strong>`)
          .replace('{producer}', `<strong class="hl-slot">${sampleProducerName}</strong>`);
      } else if (isMissingProducer && isIncomplete) {
        const template = t('noProducerAndIncompleteWarning') || 'Your squad has empty slots and NO {currency} producing units selected! Without generating {currencyName}, deploying new defenses will be extremely difficult. Are you sure you want to proceed?';
        this.warningDescEl.innerHTML = template
          .replace('{current}', `<strong class="hl-slot">${this.selected.length}</strong>`)
          .replace('{max}', `<strong class="hl-slot">${this.limit}</strong>`)
          .replace('{currency}', `<strong class="hl-currency">${currency.symbol}</strong>`)
          .replace('{currencyName}', `<strong class="hl-currency">${currencyName}</strong>`);
      } else {
        const template = t('squadIncompleteWarning') || 'Your squad only has {current} of {max} defenders selected. Are you sure you want to march into battle without a full roster?';
        this.warningDescEl.innerHTML = template
          .replace('{current}', `<strong class="hl-slot">${this.selected.length}</strong>`)
          .replace('{max}', `<strong class="hl-slot">${this.limit}</strong>`);
      }
    }

    if (this.warningSlotStripEl) {
      this.warningSlotStripEl.innerHTML = '';
      for (let i = 0; i < this.limit; i++) {
        const pill = document.createElement('div');
        const unitId = this.selected[i];
        if (unitId && DEFENDERS_MAP[unitId]) {
          const unit = getDefenderInfo(unitId, currentRealm) || DEFENDERS_MAP[unitId];
          const isCurrency = isCurrencyProducer(unit);
          pill.className = `slot-pill filled ${isCurrency ? 'is-currency-producer' : ''}`;
          pill.innerHTML = `<span>${unit.icon}</span> <span>${unit.name}</span>${isCurrency ? ' <span class="pill-coin-pip">🪙</span>' : ''}`;
        } else {
          pill.className = 'slot-pill empty';
          pill.innerHTML = `<span>⭕</span> <span>${t('slotEmpty')}</span>`;
        }
        this.warningSlotStripEl.appendChild(pill);
      }

      if (isMissingProducer) {
        const callout = document.createElement('div');
        callout.className = 'warning-producer-callout';
        callout.innerHTML = `
          <span class="callout-icon">⚠️</span>
          <span class="callout-text">
            <strong>${t('noProducerAlert') || 'Missing Currency Producer'}</strong>: ${currency.symbol} ${currencyName} (${t('currencyRate') || '+25 / 10 seconds'})
          </span>
        `;
        this.warningSlotStripEl.appendChild(callout);
      }
    }
  }

  private closeWarningModal() {
    this.warningModalEl?.classList.add('hidden');
  }

  private proceedToBattle() {
    SoundManager.getInstance().playPlant();
    saveLoadout(this.selected);
    const chosen = [...this.selected];
    this.closeWarningModal();
    this.close();
    this.currentOptions?.onConfirm(chosen);
  }

  private isWorldUnlocked(
    group: { world: { id: WorldId }; defenders: { id: string }[]; isHomeWorld: boolean },
    currentRealm: string
  ): boolean {
    if (group.isHomeWorld) return true;
    const mode = getForeignUnitsMode();
    if (mode === 'disable') return false;
    if (mode === 'limited' && !isForeignWorldAllowedInLimited(group.world.id)) return false;
    return group.defenders.some(d => isDefenderAllowedInRealm(d.id, currentRealm));
  }

  private renderWorldTabs() {
    if (!this.tabsContainerEl) return;
    this.tabsContainerEl.innerHTML = '';
    const currentRealm = this.currentOptions?.realm || 'midgard';
    const defendersList = getDefendersListForRealm(currentRealm);
    const groups = getDefendersGroupedByWorld(currentRealm);
    const unlockedGroups = groups.filter(g => this.isWorldUnlocked(g, currentRealm));
    const mode = getForeignUnitsMode();

    this.tabsContainerEl.style.display = 'flex';

    // 1. Active Home Realm Tab First!
    const hostGroup = unlockedGroups.find(g => g.isHomeWorld);
    const unlockedOtherGroups = unlockedGroups.filter(g => !g.isHomeWorld);
    if (
      (unlockedOtherGroups.length === 0 && this.activeWorldFilter === 'all') ||
      (this.activeWorldFilter !== 'all' && !unlockedGroups.some(g => g.world.id === this.activeWorldFilter))
    ) {
      this.activeWorldFilter = hostGroup ? hostGroup.world.id : (currentRealm.toLowerCase().trim() as WorldId);
    }

    if (hostGroup) {
      const world = hostGroup.world;
      const count = hostGroup.defenders.length;
      const hostTab = document.createElement('button');
      hostTab.className = `cat-tab home-tab ${this.activeWorldFilter === world.id ? 'active' : ''}`;
      hostTab.dataset.world = world.id;
      hostTab.style.setProperty('--world-color', world.color);
      const worldName = t(`world_${world.id}`) || world.name;
      hostTab.innerHTML = `
        <span class="tab-icon">${world.icon}</span>
        <span class="tab-label">${worldName} 🛡️</span>
        <span class="tab-count">${count}</span>
      `;
      hostTab.addEventListener('click', () => {
        this.activeWorldFilter = world.id;
        this.updateActiveTabStyles();
        hostTab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        SoundManager.getInstance().playClick();
        this.renderGrid();
      });
      this.tabsContainerEl.appendChild(hostTab);
    }

    // 2. All Worlds Tab (only when at least one other world is unlocked)
    if (unlockedOtherGroups.length > 0) {
      const allTab = document.createElement('button');
      allTab.className = `cat-tab ${this.activeWorldFilter === 'all' ? 'active' : ''}`;
      allTab.dataset.world = 'all';
      const totalAvailableCount = mode === 'allow'
        ? defendersList.length
        : defendersList.filter(d => isDefenderAllowedInRealm(d.id, currentRealm)).length;
      allTab.innerHTML = `
        <span class="tab-icon">🌐</span>
        <span class="tab-label">${t('allWorlds') || 'All Worlds'}</span>
        <span class="tab-count">${totalAvailableCount}</span>
      `;
      allTab.addEventListener('click', () => {
        this.activeWorldFilter = 'all';
        this.updateActiveTabStyles();
        allTab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        SoundManager.getInstance().playClick();
        this.renderGrid();
      });
      this.tabsContainerEl.appendChild(allTab);
    }

    // 3. Other World Tabs (only unlocked worlds)
    unlockedOtherGroups.forEach(group => {
      const world = group.world;
      const allowedCountInGroup = group.defenders.filter(d => isDefenderAllowedInRealm(d.id, currentRealm)).length;
      if (allowedCountInGroup === 0) return;
      const btn = document.createElement('button');
      btn.className = `cat-tab ${this.activeWorldFilter === world.id ? 'active' : ''}`;
      btn.dataset.world = world.id;
      btn.style.setProperty('--world-color', world.color);
      const worldName = t(`world_${world.id}`) || world.name;
      btn.innerHTML = `
        <span class="tab-icon">${world.icon}</span>
        <span class="tab-label">${worldName}</span>
        <span class="tab-count">${allowedCountInGroup}</span>
      `;
      btn.addEventListener('click', () => {
        this.activeWorldFilter = world.id;
        this.updateActiveTabStyles();
        btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        SoundManager.getInstance().playClick();
        this.renderGrid();
      });
      this.tabsContainerEl?.appendChild(btn);
    });
  }

  private updateActiveTabStyles() {
    if (!this.tabsContainerEl) return;
    const tabs = this.tabsContainerEl.querySelectorAll<HTMLElement>('.cat-tab');
    tabs.forEach(tab => {
      const world = tab.dataset.world;
      if (world === this.activeWorldFilter) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });
  }

  private updateModalHeaderAndButton() {
    if (!this.currentOptions) return;
    const options = this.currentOptions;
    if (this.levelBadgeEl) {
      const realmNameStr = options.realm || 'svartalfheim';
      const levelNum = options.level ?? 1;
      if (options.city && typeof options.city === 'string') {
        const cityKey = `loc_${options.city.replace(/-/g, '_')}_name`;
        const transCity = t(cityKey);
        const cityFormatted = transCity !== cityKey ? transCity : options.city.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
        this.levelBadgeEl.textContent = `${cityFormatted} · ${t('level')} ${levelNum}`;
      } else {
        const realmKey = `world_${realmNameStr}`;
        const transRealm = t(realmKey);
        const realmFormatted = transRealm !== realmKey ? transRealm : realmNameStr.replace(/\b\w/g, c => c.toUpperCase());
        this.levelBadgeEl.textContent = `${realmFormatted} · ${t('level')} ${levelNum}`;
      }
    }

    const confirmBtnText = this.confirmBtn?.querySelector('.btn-text');
    if (confirmBtnText) {
      confirmBtnText.textContent = options.isMidGame ? (t('updateSquad') || 'Update Squad ⚔️') : (t('toBattle') || 'To Battle ⚔️');
    }

    this.updatePresetButtonAndMenu();

    const autoPickText = this.autoPickBtn?.querySelector('.btn-text');
    if (autoPickText) {
      autoPickText.textContent = t('balancedSquad') || 'Balanced Squad';
    }

    const clearText = this.clearBtn?.querySelector('.btn-text');
    if (clearText) {
      clearText.textContent = t('clearRoster') || 'Clear';
    }

    if (this.mixPresetsBtn) {
      this.mixPresetsBtn.title = t('tacticalSquadPresets') || 'Tactical Squad Presets';
    }

    if (this.closeBtn) {
      const cancelLabel = t('cancelSelection') || 'Cancel Selection';
      this.closeBtn.title = cancelLabel;
      this.closeBtn.setAttribute('aria-label', cancelLabel);
    }

    if (this.closeWarningBtn) {
      const closeWarnLabel = t('closeWarning') || 'Close Warning';
      this.closeWarningBtn.title = closeWarnLabel;
      this.closeWarningBtn.setAttribute('aria-label', closeWarnLabel);
    }

    if (this.mixPresetsMenu) {
      const bestName = this.mixPresetsMenu.querySelector('[data-preset="best"] .preset-name');
      if (bestName) bestName.textContent = t('presetBestName') || 'Best Possible Mix';
      const bestDesc = this.mixPresetsMenu.querySelector('[data-preset="best"] .preset-desc');
      if (bestDesc) bestDesc.textContent = t('presetBestDesc') || 'Ideal synergy of Economy, Defense, Ranged Attack & Crowd Control';

      const heavyName = this.mixPresetsMenu.querySelector('[data-preset="heavy_attack"] .preset-name');
      if (heavyName) heavyName.textContent = t('presetHeavyName') || 'Heavy Firepower';
      const heavyDesc = this.mixPresetsMenu.querySelector('[data-preset="heavy_attack"] .preset-desc');
      if (heavyDesc) heavyDesc.textContent = t('presetHeavyDesc') || 'Maximum sustained damage, fireballs & explosive burst';

      const fortName = this.mixPresetsMenu.querySelector('[data-preset="fortified"] .preset-name');
      if (fortName) fortName.textContent = t('presetFortifiedName') || 'Fortified Bastion';
      const fortDesc = this.mixPresetsMenu.querySelector('[data-preset="fortified"] .preset-desc');
      if (fortDesc) fortDesc.textContent = t('presetFortifiedDesc') || 'High health stone walls, icy slow & paralyzing butter';

      const balName = this.mixPresetsMenu.querySelector('[data-preset="balanced"] .preset-name');
      if (balName) balName.textContent = t('presetBalancedName') || 'Balanced Squad';
      const balDesc = this.mixPresetsMenu.querySelector('[data-preset="balanced"] .preset-desc');
      if (balDesc) balDesc.textContent = t('presetBalancedDesc') || 'Standard versatile defensive loadout';
    }

    if (this.foreignUnitsBadgeEl) {
      const mode = getForeignUnitsMode();
      if (mode === 'allow') {
        this.foreignUnitsBadgeEl.className = 'foreign-units-rule-badge is-allowed';
        this.foreignUnitsBadgeEl.innerHTML = `
          <span class="badge-icon">⚔️</span>
          <span class="badge-text">${t('foreignUnitsAllowedBadge') || 'Foreign Units: Allowed'}</span>
        `;
        this.foreignUnitsBadgeEl.title = t('foreignUnitsSubtitle') || 'Foreign realm defenders allowed during home world defense';
      } else if (mode === 'limited') {
        const limitedWorlds = getLimitedForeignWorlds();
        this.foreignUnitsBadgeEl.className = 'foreign-units-rule-badge is-limited';
        this.foreignUnitsBadgeEl.innerHTML = `
          <span class="badge-icon">⚖️</span>
          <span class="badge-text">${t('foreignUnitsLimitedBadge') || 'Foreign Units: Limited'} (${limitedWorlds.length} ${t('realms') || 'Realms'})</span>
        `;
        this.foreignUnitsBadgeEl.title = t('foreignWorldsModalSubtitle') || 'Click to customize allowed foreign realms';
      } else {
        this.foreignUnitsBadgeEl.className = 'foreign-units-rule-badge is-restricted';
        this.foreignUnitsBadgeEl.innerHTML = `
          <span class="badge-icon">🔒</span>
          <span class="badge-text">${t('foreignUnitsRestrictedBadge') || 'Foreign Units: Disabled'}</span>
        `;
        this.foreignUnitsBadgeEl.title = t('foreignUnitRestrictedTooltip') || 'Foreign defenders restricted when defending the home world';
      }
    }

    if (this.difficultyBadgeEl) {
      const diff = getDifficultyLevel();
      const diffConfig: Record<string, { icon: string; nameKey: string; descKey: string; cls: string }> = {
        easy: { icon: '🌿', nameKey: 'difficultyEasy', descKey: 'difficultyEasyDesc', cls: 'is-easy' },
        normal: { icon: '🛡️', nameKey: 'difficultyNormal', descKey: 'difficultyNormalDesc', cls: 'is-normal' },
        hard: { icon: '🔥', nameKey: 'difficultyHard', descKey: 'difficultyHardDesc', cls: 'is-hard' },
        extra_hard: { icon: '💀', nameKey: 'difficultyExtraHard', descKey: 'difficultyExtraHardDesc', cls: 'is-extra-hard' }
      };
      const cfg = diffConfig[diff] || diffConfig.normal;
      const badgeLabel = (t('difficultyBadge') || 'Difficulty: {difficulty}').replace('{difficulty}', t(cfg.nameKey));
      this.difficultyBadgeEl.className = `difficulty-rule-badge ${cfg.cls}`;
      this.difficultyBadgeEl.innerHTML = `
        <span class="badge-icon">${cfg.icon}</span>
        <span class="badge-text">${badgeLabel}</span>
      `;
      this.difficultyBadgeEl.title = t(cfg.descKey) || t('difficultySubtitle');
    }
  }

  public getActiveLevel(): number | null {
    if (this.modalEl && !this.modalEl.classList.contains('hidden') && this.currentOptions) {
      return this.currentOptions.level;
    }
    return null;
  }

  public open(options: SelectionModalOptions) {
    const activeGame = (window as any).__getGame?.();
    if (options.isMidGame || (activeGame && activeGame.gameState === 'playing')) {
      return;
    }
    this.currentOptions = options;
    this.limit = getDefenderSlotLimit(options.level);

    if (options.initialSelected && options.initialSelected.length > 0) {
      this.selected = options.initialSelected.slice(0, this.limit);
    } else {
      this.selected = getSavedLoadout(options.level, options.realm);
    }

    const hostRealm = (options.realm || 'svartalfheim').toLowerCase().trim() as WorldId;
    this.selected = this.selected.map(id => (id === `sunflower_${hostRealm}` ? 'sunflower' : id));

    if (getForeignUnitsMode() !== 'allow') {
      this.selected = this.selected.filter(id => isDefenderAllowedInRealm(id, options.realm));
    }

    if (this.selected.length === 0) {
      this.selected = getBestPossibleMixLoadout(options.level, options.realm)
        .map(id => (id === `sunflower_${hostRealm}` ? 'sunflower' : id));
    }

    // Ensure we don't exceed the limit
    if (this.selected.length > this.limit) {
      this.selected = this.selected.slice(0, this.limit);
    }

    // Default active world filter to current host realm so players see immediately relevant units
    this.activeWorldFilter = hostRealm;
    this.activePreset = this.detectActivePreset() || 'best';
    this.renderWorldTabs();
    this.updateModalHeaderAndButton();
    this.render();

    if (this.modalEl) {
      this.modalEl.classList.remove('hidden');
    }
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'));

    if (options.isMidGame) {
      const game = (window as any).__getGame?.();
      if (game && typeof game.pause === 'function') {
        game.pause();
      }
    }
  }

  public close() {
    this.closePresetsMenu();
    if (this.modalEl) {
      this.modalEl.classList.add('hidden');
    }
    window.dispatchEvent(new CustomEvent('ragnarok-modal-visibility'));
    if (this.currentOptions?.isMidGame) {
      const game = (window as any).__getGame?.();
      if (game && typeof game.resume === 'function') {
        game.resume();
      }
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.focus();
  }

  private toggleDefender(id: string) {
    const currentRealm = this.currentOptions?.realm || 'midgard';
    if (!isDefenderAllowedInRealm(id, currentRealm)) {
      SoundManager.getInstance().playExplosion();
      const defInfo = getDefenderInfo(id, currentRealm) || DEFENDERS_MAP[id];
      const unitName = defInfo ? defInfo.name : id;
      const template = t('foreignUnitRestrictedToast') || '🔒 {name} is restricted to its home realm in Settings';
      this.showToast(template.replace('{name}', unitName));
      return;
    }

    const idx = this.selected.findIndex(selId => this.isSameDefender(selId, id));
    if (idx !== -1) {
      // Deselect
      this.selected.splice(idx, 1);
      SoundManager.getInstance().playClick();
    } else {
      // Select if not at limit
      if (this.selected.length < this.limit) {
        this.selected.push(id);
        SoundManager.getInstance().playClick();
        this.pulseEquippedSlots();
      } else {
        // At limit feedback
        SoundManager.getInstance().playExplosion();
        const template = t('squadCapacityFullToast') || 'Squad capacity full ({max}/{max})! Click an equipped defender above to remove.';
        this.showToast(template.replace(/{max}/g, String(this.limit)));
        this.pulseCapacityInfo();
        return;
      }
    }
    this.syncSelectionState();
  }

  /**
   * Updates selection state, slot tokens, synergy bar, and existing .roster-card
   * DOM nodes in-place without tearing down and reparsing all 24 inline SVGs.
   */
  private syncSelectionState() {
    const detected = this.detectActivePreset();
    if (detected) {
      this.activePreset = detected;
    }
    this.updatePresetButtonAndMenu();
    this.updateSelectionChrome();
    this.renderEquippedSlots();
    this.syncGridSelectionState();
    this.renderSynergyBar();
  }

  private updateSelectionChrome() {
    // Update capacity count
    if (this.capacityCountEl) {
      this.capacityCountEl.textContent = `${this.selected.length} / ${this.limit}`;
    }

    // Update confirm button
    if (this.confirmBtn && this.confirmPillEl) {
      const isInfinite = getInfiniteResourcesForLevel(this.currentOptions?.level || 1);
      const isMissingProducer = !isInfinite && this.isCurrencyProducerAvailable() && !this.hasSelectedCurrencyProducer();
      this.confirmPillEl.textContent = `${this.selected.length}/${this.limit} ${t('slotsSelected')}`;
      (this.confirmBtn as HTMLButtonElement).disabled = this.selected.length === 0;
      if (isMissingProducer && this.selected.length > 0) {
        this.confirmBtn.title = t('noProducerAlert') || 'Warning: Missing Currency Producer';
      } else {
        this.confirmBtn.title = '';
      }
    }
  }

  private syncGridSelectionState() {
    if (!this.gridEl) return;
    const isFull = this.selected.length >= this.limit;
    const currentRealm = this.currentOptions?.realm || 'midgard';
    for (let i = 0; i < this.cachedCardEntries.length; i++) {
      const { card, badge, unitId } = this.cachedCardEntries[i];
      const idx = this.selected.findIndex(id => this.isSameDefender(id, unitId));
      const isSelected = idx !== -1;
      const isAllowed = isDefenderAllowedInRealm(unitId, currentRealm);
      const isDisabled = (!isSelected && isFull) || !isAllowed;

      card.classList.toggle('selected', isSelected);
      card.classList.toggle('disabled-cap', isDisabled);

      if (badge) {
        if (isSelected) {
          badge.textContent = `#${idx + 1}`;
          badge.style.display = '';
        } else {
          badge.style.display = 'none';
        }
      }
    }
  }

  private render() {
    const detected = this.detectActivePreset();
    if (detected) {
      this.activePreset = detected;
    }
    this.updatePresetButtonAndMenu();
    this.updateSelectionChrome();

    // Render Equipped Slot Preview
    this.renderEquippedSlots();

    // Render Grid with categorized sections
    this.renderGrid();

    // Render Tactical Synergy Breakdown Bar
    this.renderSynergyBar();
  }

  private applyMixPreset(preset: SquadMixPreset = 'best') {
    if (!this.currentOptions) return;
    this.activePreset = preset;
    const currentRealm = (this.currentOptions.realm || 'midgard').toLowerCase().trim();
    const newLoadout = getBestPossibleMixLoadout(this.currentOptions.level, this.currentOptions.realm, preset)
      .map(id => (id === `sunflower_${currentRealm}` ? 'sunflower' : id));

    const isAlreadyEquipped =
      this.selected.length === newLoadout.length &&
      this.selected.every((id, idx) => this.isSameDefender(id, newLoadout[idx]));

    this.selected = newLoadout;
    SoundManager.getInstance().playPlant();
    this.pulseEquippedSlots();

    const meta = PRESET_DEFINITIONS[preset] || PRESET_DEFINITIONS.best;
    const presetName = t(meta.nameKey) || meta.defaultName;

    const statusLabel = isAlreadyEquipped ? (t('alreadyEquipped') || 'Already Equipped') : (t('applied') || 'Applied');
    this.showToast(`✦ ${presetName} · ${statusLabel}`);
    this.syncSelectionState();
  }

  private detectActivePreset(): SquadMixPreset | null {
    if (!this.currentOptions) return null;
    const presets: SquadMixPreset[] = ['best', 'heavy_attack', 'fortified', 'balanced'];
    const currentRealm = (this.currentOptions.realm || 'midgard').toLowerCase().trim();
    for (const preset of presets) {
      const loadout = getBestPossibleMixLoadout(this.currentOptions.level, this.currentOptions.realm, preset)
        .map(id => (id === `sunflower_${currentRealm}` ? 'sunflower' : id));
      if (
        this.selected.length === loadout.length &&
        this.selected.every((id, idx) => this.isSameDefender(id, loadout[idx]))
      ) {
        return preset;
      }
    }
    return null;
  }

  private updatePresetButtonAndMenu() {
    const meta = PRESET_DEFINITIONS[this.activePreset] || PRESET_DEFINITIONS.best;
    const localizedName = t(meta.nameKey) || meta.defaultName;
    const localizedDesc = t(meta.titleKey) || meta.defaultTitle;
    const localizedTag = t(`tag_${meta.id}`) || meta.tag;

    if (this.bestMixIconEl) {
      this.bestMixIconEl.textContent = meta.icon;
    }
    if (this.bestMixTextEl) {
      this.bestMixTextEl.textContent = localizedName;
    }
    if (this.bestMixTagEl) {
      this.bestMixTagEl.textContent = localizedTag;
      this.bestMixTagEl.className = `mix-tag tag-${meta.id}`;
    }
    if (this.bestMixBtn) {
      this.bestMixBtn.title = localizedDesc;
      this.bestMixBtn.className = `aux-btn-best-mix preset-${meta.id}`;
    }

    if (this.mixPresetsMenu) {
      this.mixPresetsMenu.querySelectorAll<HTMLElement>('.preset-menu-item').forEach(item => {
        const itemPreset = item.dataset.preset;
        if (itemPreset === this.activePreset) {
          item.classList.add('is-active');
          item.setAttribute('aria-selected', 'true');
        } else {
          item.classList.remove('is-active');
          item.removeAttribute('aria-selected');
        }
      });
    }
  }

  private togglePresetsMenu() {
    if (!this.mixPresetsMenu) return;
    const isHidden = this.mixPresetsMenu.classList.contains('hidden');
    if (isHidden) {
      this.mixPresetsMenu.classList.remove('hidden');
      this.mixPresetsBtn?.setAttribute('aria-expanded', 'true');
    } else {
      this.mixPresetsMenu.classList.add('hidden');
      this.mixPresetsBtn?.setAttribute('aria-expanded', 'false');
    }
  }

  private closePresetsMenu() {
    this.mixPresetsMenu?.classList.add('hidden');
    this.mixPresetsBtn?.setAttribute('aria-expanded', 'false');
  }

  private showToast(msg: string) {
    if (!this.toastEl) return;
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    this.toastTimeout = setTimeout(() => {
      this.toastEl?.classList.add('hidden');
    }, 2400);
  }

  private renderSynergyBar() {
    if (!this.synergyTokensListEl || !this.currentOptions) return;
    const currentRealm = this.currentOptions.realm || 'midgard';
    const report = getSquadSynergies(this.selected, currentRealm);
    const isOptimal =
      report.synergyScore >= 100 &&
      this.selected.length >= this.limit &&
      this.selected.length >= report.totalPillars;

    if (this.synergyTitleEl) {
      this.synergyTitleEl.textContent = isOptimal
        ? (t('squadSynergyOptimal') || 'Optimal Squad Synergy')
        : (t('squadSynergy') || 'Squad Synergy:');
    }

    if (this.synergyScoreBadgeEl) {
      this.synergyScoreBadgeEl.textContent = `${report.synergyScore}%`;
      if (isOptimal) {
        this.synergyScoreBadgeEl.classList.add('is-perfect');
      } else {
        this.synergyScoreBadgeEl.classList.remove('is-perfect');
      }
    }

    this.synergyTokensListEl.innerHTML = `
      <div class="synergy-chip ${report.hasEconomy ? 'is-active' : 'is-inactive'}" title="${report.hasEconomy ? (t('synergyEconomyActiveTooltip') || 'Produces realm currency (+25 every 10 seconds)') : (t('synergyEconomyInactiveTooltip') || 'Missing currency producer!')}">
        <span class="chip-icon">🪙</span>
        <span class="chip-label">${t('synergyEconomy') || 'Economy'}</span>
        <span class="chip-check">${report.hasEconomy ? '✓' : '✕'}</span>
      </div>
      <div class="synergy-chip ${report.hasTank ? 'is-active' : 'is-inactive'}" title="${report.hasTank ? (t('synergyDefenseActiveTooltip') || 'Frontline defensive wall or trap protection') : (t('synergyDefenseInactiveTooltip') || 'No defensive walls or mines selected!')}">
        <span class="chip-icon">🛡️</span>
        <span class="chip-label">${t('synergyDefense') || 'Defense'}</span>
        <span class="chip-check">${report.hasTank ? '✓' : '✕'}</span>
      </div>
      <div class="synergy-chip ${report.hasDPS ? 'is-active' : 'is-inactive'}" title="${report.hasDPS ? (t('synergyDPSActiveTooltip') || 'Continuous ranged firepower') : (t('synergyDPSInactiveTooltip') || 'No ranged attack units selected!')}">
        <span class="chip-icon">🏹</span>
        <span class="chip-label">${t('synergyDPS') || 'Ranged Attack'}</span>
        <span class="chip-check">${report.hasDPS ? '✓' : '✕'}</span>
      </div>
      <div class="synergy-chip ${report.hasCrowdControl ? 'is-active' : 'is-inactive'}" title="${report.hasCrowdControl ? (t('synergyCrowdControlActiveTooltip') || 'Slowing frost or immobilizing pitch') : (t('synergyCrowdControlInactiveTooltip') || 'No crowd control slowing or stunning units!')}">
        <span class="chip-icon">❄️</span>
        <span class="chip-label">${t('synergyCrowdControl') || 'Crowd Control'}</span>
        <span class="chip-check">${report.hasCrowdControl ? '✓' : '✕'}</span>
      </div>
      <div class="synergy-chip ${report.hasBurstAOE ? 'is-active' : 'is-inactive'}" title="${report.hasBurstAOE ? (t('synergyBurstActiveTooltip') || 'Instant emergency area blast demolition') : (t('synergyBurstInactiveTooltip') || 'No emergency area blast units!')}">
        <span class="chip-icon">💥</span>
        <span class="chip-label">${t('synergyBurst') || 'Area Blast'}</span>
        <span class="chip-check">${report.hasBurstAOE ? '✓' : '✕'}</span>
      </div>
      ${report.hasFlameBoost ? `
        <div class="synergy-chip is-bonus" title="${t('synergyFlameBoostTooltip') || 'Fire Spire ignites passing projectiles into fireballs dealing double damage!'}">
          <span class="chip-icon">🔥</span>
          <span class="chip-label">${t('synergyFlameBoost') || 'Flame Synergy'}</span>
          <span class="chip-check">✦</span>
        </div>
      ` : ''}
      ${report.hasFreezeCombo ? `
        <div class="synergy-chip is-bonus" title="${t('synergyFreezeComboTooltip') || 'Frost Sprite slow combined with Dwarven Catapult stun creates impenetrable crowd control!'}">
          <span class="chip-icon">🧊</span>
          <span class="chip-label">${t('synergyFreezeCombo') || 'Freeze & Stun'}</span>
          <span class="chip-check">✦</span>
        </div>
      ` : ''}
    `;
  }

  private renderEquippedSlots() {
    if (!this.slotsPreviewEl) return;
    this.slotsPreviewEl.innerHTML = '';

    for (let i = 0; i < this.limit; i++) {
      const token = document.createElement('div');
      const unitId = this.selected[i];
      const currentRealm = this.currentOptions?.realm || 'midgard';
      if (unitId && (DEFENDERS_MAP[unitId] || unitId === 'sunflower' || unitId.startsWith('sunflower_'))) {
        const unit = getRawDefenderInfo(unitId, currentRealm) || DEFENDERS_MAP[unitId];
        const iconKey = `${currentRealm}|${unitId}|slot${i}`;
        let tokenIcon = this.tokenIconCache.get(iconKey);
        if (!tokenIcon) {
          const scopedUnit = getDefenderInfo(unitId, currentRealm) || DEFENDERS_MAP[unitId];
          tokenIcon = scopedUnit.icon;
          this.tokenIconCache.set(iconKey, tokenIcon);
        }
        const isCurrency = isCurrencyProducer(unit);
        const categoryLabel = isCurrency
          ? (t('cat_economy_title') || 'Economy')
          : (t(`cat_${unit.category}_title`) || unit.categoryName || (unit.category === 'plants' ? t('catPlants') : t('catTowers')));
        const worldMeta = getWorldMeta(unit.world);
        const worldName = t(`world_${worldMeta.id}`) || worldMeta.name;

        token.className = `slot-token filled ${isCurrency ? 'is-currency-producer' : ''}`;
        token.title = `${unit.name} (${worldName} · ${categoryLabel}) — ${t('clickToRemove')}`;
        token.style.borderColor = isCurrency ? '#ffd700' : worldMeta.badgeBorder;
        token.innerHTML = `
          <span class="token-icon">${tokenIcon}</span>
          ${isCurrency ? `<span class="token-coin-pip" title="${t('producesCurrency') || 'Produces Currency'}">🪙</span>` : ''}
          <span class="slot-num">${i + 1}</span>
          <span class="token-remove-hint">✕</span>
        `;
        token.addEventListener('click', () => {
          this.toggleDefender(unitId);
        });
      } else {
        token.className = 'slot-token empty';
        token.title = `${t('slot')} ${i + 1} (${t('slotEmpty')})`;
        token.innerHTML = `<span class="slot-num">${i + 1}</span>`;
      }
      this.slotsPreviewEl.appendChild(token);
    }
  }

  private renderGrid() {
    if (!this.gridEl) return;
    const isFull = this.selected.length >= this.limit;
    const currentRealm = this.currentOptions?.realm || 'midgard';
    const mode = getForeignUnitsMode();
    const lang = (typeof document !== 'undefined' && document.body?.dataset.lang) || 'en';
    const limitedKey = mode === 'limited' ? getLimitedForeignWorlds().join(',') : '';
    const gridSig = `${currentRealm}|${lang}|${mode}|${limitedKey}`;

    // Fast path: reuse existing built <section> & SVG DOM nodes across tab switches and modal re-opens
    if (this.cachedGridSignature === gridSig && this.cachedSectionEls.length > 0 && this.gridEl.children.length > 0) {
      for (let i = 0; i < this.cachedSectionEls.length; i++) {
        const sec = this.cachedSectionEls[i];
        const hide = this.activeWorldFilter !== 'all' && sec.dataset.world !== this.activeWorldFilter;
        sec.style.display = hide ? 'none' : '';
      }
      this.syncGridSelectionState();
      return;
    }

    this.gridEl.innerHTML = '';
    this.cachedGridSignature = gridSig;
    this.cachedSectionEls = [];
    this.cachedCardEntries = [];

    const unlockedGroups = getDefendersGroupedByWorld(currentRealm).filter(g =>
      this.isWorldUnlocked(g, currentRealm)
    );
    const frag = document.createDocumentFragment();

    unlockedGroups.forEach(group => {
      const world = group.world;
      const units = group.defenders.filter(d => isDefenderAllowedInRealm(d.id, currentRealm));
      if (units.length === 0) return;

      const isForeignRealm = !group.isHomeWorld;
      const isWorldAllowed = mode === 'allow' || (mode === 'limited' && isForeignWorldAllowedInLimited(world.id));
      const isRealmLocked = isForeignRealm && !isWorldAllowed;
      if (isRealmLocked) return;

      const section = document.createElement('section');
      section.dataset.world = world.id;
      if (this.activeWorldFilter !== 'all' && world.id !== this.activeWorldFilter) {
        section.style.display = 'none';
      }
      section.className = `roster-section section-world section-${world.id} ${group.isHomeWorld ? 'is-home-realm' : ''} ${isRealmLocked ? 'is-foreign-restricted' : ''}`;
      section.style.setProperty('--world-accent', world.color);
      section.style.setProperty('--world-border', world.badgeBorder);
      section.style.setProperty('--world-bg', world.badgeBg);
      section.style.setProperty('--world-accent-light', world.lightColor);
      section.style.setProperty('--world-border-light', world.lightBadgeBorder);
      section.style.setProperty('--world-bg-light', world.lightBadgeBg);

      const localizedWorldName = t(`world_${world.id}`) || world.name;
      const localizedWorldSub = t(`realm_${world.id}`) || world.sub;

      // Section Header Banner
      const header = document.createElement('div');
      header.className = 'section-header';
      header.innerHTML = `
        <div class="section-title-group">
          <div class="section-icon-frame" style="border-color:${world.badgeBorder}; background:${world.badgeBg};">
            <span class="section-icon">${world.icon}</span>
          </div>
          <div>
            <div class="section-title-line">
              <h3 class="section-title" style="color:${world.color};">${localizedWorldName}</h3>
              ${group.isHomeWorld
                ? `<span class="section-home-badge">🛡️ ${t('hostRealmDefenses') || 'Host realm'}</span>`
                : (isRealmLocked ? `<span class="section-foreign-badge" role="button" tabindex="0" style="cursor:pointer;" title="${t('foreignUnitRestrictedTooltip') || 'Click to open settings'}">🔒 ${t('foreignRealmRestricted') || 'Foreign realm · Restricted'}</span>` : '')
              }
            </div>
            <p class="section-subtitle">${localizedWorldSub}</p>
          </div>
        </div>
        <span class="section-badge ${isRealmLocked ? 'is-locked-badge' : ''}" style="border-color:${world.badgeBorder}; background:${world.badgeBg}; color:${world.color};">
          ${isRealmLocked ? `0 / ${units.length} ${t('available') || 'Available'}` : `${units.length} ${t('available') || 'Available'}`}
        </span>
      `;
      if (isRealmLocked) {
        const restrictedBadge = header.querySelector('.section-foreign-badge');
        restrictedBadge?.addEventListener('click', () => {
          if (getForeignUnitsMode() === 'limited') {
            SoundManager.getInstance().playClick();
            ForeignWorldsModal.getInstance()?.open();
          } else {
            (window as any).__openSettings?.('gameplay');
          }
        });
      }
      section.appendChild(header);

      // Section Cards Container
      const cardsGrid = document.createElement('div');
      cardsGrid.className = 'section-cards-grid';

      units.forEach(rawDef => {
        const def = getLocalizedDefender(rawDef, currentRealm);
        const isAllowed = isDefenderAllowedInRealm(def.id, currentRealm);
        const isSelected = this.selected.some(id => this.isSameDefender(id, def.id));
        const slotIdx = isSelected ? this.selected.findIndex(id => this.isSameDefender(id, def.id)) + 1 : 0;
        const isDisabled = (!isSelected && isFull) || !isAllowed;
        const isForeignLocked = !isAllowed;

        const isCurrency = isCurrencyProducer(def);
        const currency = getRealmCurrency(currentRealm);
        const currencyName = getRealmCurrencyName(currentRealm);
        const catKey = def.category;
        const catMeta = CATEGORIES[catKey];
        const catName = isCurrency
          ? (t('cat_economy_title') || 'Economy')
          : (t(`cat_${catKey}_title`) || catMeta?.name || def.categoryName);
        const catEmoji = isCurrency
          ? '🪙'
          : catKey === 'plants'
            ? '🌿'
            : catKey === 'siege'
              ? '⚙️'
              : catKey === 'ordnance'
                ? '💣'
                : '🏰';

        const card = document.createElement('div');
        card.className = `roster-card ${isCurrency ? 'is-currency-producer' : ''} ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled-cap' : ''} ${isForeignLocked ? 'foreign-locked' : ''} card-world-${world.id}`;
        card.dataset.unit = def.id;
        card.dataset.world = world.id;
        card.dataset.category = def.category;
        if (isCurrency) {
          card.dataset.currencyProducer = 'true';
        }
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', isForeignLocked ? '-1' : '0');
        card.title = isForeignLocked
          ? `${def.name} (${localizedWorldName}) — ${t('foreignUnitRestrictedTooltip') || 'Foreign defender restricted when defending the home world. Enable in Settings to unlock.'}`
          : def.tooltip;

        card.innerHTML = `
          ${isForeignLocked && !isRealmLocked ? `
            <div class="card-foreign-lock-tag" title="${t('foreignUnitRestrictedTooltip') || 'Foreign defender restricted when defending the home world'}">
              <span class="lock-icon">🔒</span>
              <span class="lock-text">${t('foreignUnitLocked') || 'Foreign Realm'}</span>
            </div>
          ` : ''}
          <span class="card-slot-badge"${isSelected ? '' : ' style="display:none"'}>${isSelected ? `#${slotIdx}` : ''}</span>
          <div class="card-check">✓</div>

          <div class="card-top-row">
            <div class="card-icon-frame" style="border-color:${isCurrency ? '#ffd700' : world.badgeBorder}">
              <span class="card-icon">${def.icon}</span>
            </div>
            <div class="card-identity">
              <span class="card-name">${def.name}</span>
            </div>
            <div class="card-cost ${isCurrency ? 'currency-producer-cost' : ''}" title="${(t('currencyCostTooltip') || '{currency} Cost').replace('{currency}', currencyName)}">
              <span class="currency-icon">${currency.symbol}</span> ${def.cost}
            </div>
          </div>

          <div class="card-role-row">
            <span class="role-pill ${isCurrency ? 'role-pill-currency' : ''}" style="${isCurrency ? '' : `border-color:${world.badgeBorder}; background:${world.badgeBg}; color:${world.color};`}">
              ${def.role}
            </span>
            <span class="category-mini-pill ${isCurrency ? 'cat-economy' : `cat-${catKey}`}">
              ${catEmoji} ${catName}
            </span>
          </div>

          <p class="card-desc">${def.desc}</p>

          ${isCurrency ? `
            <div class="currency-producer-badge-header">
              <span class="currency-pip-glow">🪙</span>
              <span class="currency-tag-text">${currencyName} ${t('currencyProducer') || 'Producer'}</span>
              <span class="currency-rate">${t('currencyRate') || '+25 / 10 seconds'}</span>
            </div>
          ` : ''}
        `;

        card.addEventListener('click', () => {
          this.toggleDefender(def.id);
        });

        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.toggleDefender(def.id);
          }
        });

        this.cachedCardEntries.push({
          card,
          badge: card.querySelector<HTMLElement>('.card-slot-badge'),
          unitId: def.id
        });
        cardsGrid.appendChild(card);
      });

      section.appendChild(cardsGrid);
      this.cachedSectionEls.push(section);
      frag.appendChild(section);
    });

    this.gridEl.appendChild(frag);
  }
}
