import { t } from '@/i18n'
import { escapeHtml } from '@/utils/dom'
import { getSquadSynergies } from '@/utils/squad-synergy'

export interface SynergyBarElements {
  titleEl: HTMLElement | null
  scoreBadgeEl: HTMLElement | null
  tokensListEl: HTMLElement | null
}

function renderPillarChip(params: {
  active: boolean
  icon: string
  label: string
  activeTooltip: string
  inactiveTooltip: string
}): string {
  const cls = params.active ? 'is-active' : 'is-inactive'
  const tooltip = escapeHtml(params.active ? params.activeTooltip : params.inactiveTooltip)
  return `
    <div class="synergy-chip ${cls}" title="${tooltip}">
      <span class="chip-icon">${params.icon}</span>
      <span class="chip-label">${escapeHtml(params.label)}</span>
      <span class="chip-check">${params.active ? '✓' : '✕'}</span>
    </div>
  `
}

/**
 * Updates the tactical squad synergy bar, score badge, and pillar/bonus chips.
 * @param elements - Synergy bar DOM element references
 * @param selected - Currently selected defender IDs
 * @param limit - Squad slot capacity
 * @param realm - Active defending realm
 */
export function renderSynergyBar(
  elements: SynergyBarElements,
  selected: string[],
  limit: number,
  realm: string,
): void {
  if (!elements.tokensListEl) {
    return
  }
  const report = getSquadSynergies(selected, realm)
  const isOptimal =
    report.synergyScore >= 100 && selected.length >= limit && selected.length >= report.totalPillars

  if (elements.titleEl) {
    elements.titleEl.textContent = isOptimal
      ? t('squadSynergyOptimal') || 'Optimal Squad Synergy'
      : t('squadSynergy') || 'Squad Synergy:'
  }

  if (elements.scoreBadgeEl) {
    elements.scoreBadgeEl.textContent = `${report.synergyScore}%`
    elements.scoreBadgeEl.classList.toggle('is-perfect', isOptimal)
  }

  const chips = [
    renderPillarChip({
      active: report.hasEconomy,
      icon: '🪙',
      label: t('synergyEconomy') || 'Economy',
      activeTooltip:
        t('synergyEconomyActiveTooltip') || 'Produces realm currency (+25 every 10 seconds)',
      inactiveTooltip: t('synergyEconomyInactiveTooltip') || 'Missing currency producer!',
    }),
    renderPillarChip({
      active: report.hasTank,
      icon: '🛡️',
      label: t('synergyDefense') || 'Defense',
      activeTooltip:
        t('synergyDefenseActiveTooltip') || 'Frontline defensive wall or trap protection',
      inactiveTooltip:
        t('synergyDefenseInactiveTooltip') || 'No defensive walls or mines selected!',
    }),
    renderPillarChip({
      active: report.hasDPS,
      icon: '🏹',
      label: t('synergyDPS') || 'Ranged Attack',
      activeTooltip: t('synergyDPSActiveTooltip') || 'Continuous ranged firepower',
      inactiveTooltip: t('synergyDPSInactiveTooltip') || 'No ranged attack units selected!',
    }),
    renderPillarChip({
      active: report.hasCrowdControl,
      icon: '❄️',
      label: t('synergyCrowdControl') || 'Crowd Control',
      activeTooltip: t('synergyCrowdControlActiveTooltip') || 'Slowing frost or immobilizing pitch',
      inactiveTooltip:
        t('synergyCrowdControlInactiveTooltip') || 'No crowd control slowing or stunning units!',
    }),
    renderPillarChip({
      active: report.hasBurstAOE,
      icon: '💥',
      label: t('synergyBurst') || 'Area Blast',
      activeTooltip: t('synergyBurstActiveTooltip') || 'Instant emergency area blast demolition',
      inactiveTooltip: t('synergyBurstInactiveTooltip') || 'No emergency area blast units!',
    }),
  ]

  if (report.hasFlameBoost) {
    chips.push(`
      <div class="synergy-chip is-bonus" title="${escapeHtml(t('synergyFlameBoostTooltip') || 'Fire Spire ignites passing projectiles into fireballs dealing double damage!')}">
        <span class="chip-icon">🔥</span>
        <span class="chip-label">${escapeHtml(t('synergyFlameBoost') || 'Flame Synergy')}</span>
        <span class="chip-check">✦</span>
      </div>
    `)
  }

  if (report.hasFreezeCombo) {
    chips.push(`
      <div class="synergy-chip is-bonus" title="${escapeHtml(t('synergyFreezeComboTooltip') || 'Frost Sprite slow combined with Dwarven Catapult stun creates impenetrable crowd control!')}">
        <span class="chip-icon">🧊</span>
        <span class="chip-label">${escapeHtml(t('synergyFreezeCombo') || 'Freeze & Stun')}</span>
        <span class="chip-check">✦</span>
      </div>
    `)
  }

  elements.tokensListEl.innerHTML = chips.join('')
}
