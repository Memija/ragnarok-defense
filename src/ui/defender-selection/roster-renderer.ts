import { getForeignUnitsMode, isForeignWorldAllowedInLimited } from '@/config'
import {
  CATEGORIES,
  DEFENDERS_MAP,
  getDefenderInfo,
  getDefendersGroupedByWorld,
  getDefendersListForRealm,
  getLocalizedDefender,
  getRawDefenderInfo,
  getRealmCurrency,
  getRealmCurrencyName,
  getWorldMeta,
  isCurrencyProducer,
  isDefenderAllowedInRealm,
  type WorldDefendersGroup,
  type WorldId,
} from '@/data'
import { t } from '@/i18n'
import { escapeHtml } from '@/utils/dom'

export interface CardEntry {
  card: HTMLElement
  badge: HTMLElement | null
  unitId: string
}

export interface RosterGridBuildResult {
  sectionEls: HTMLElement[]
  cardEntries: CardEntry[]
}

/**
 * Checks whether a realm group has at least one selectable defender under current foreign-unit rules.
 * @param group - Realm defender group
 * @param currentRealm - Active defending realm
 * @returns True if this world tab/section should be shown
 */
export function isWorldGroupUnlocked(group: WorldDefendersGroup, currentRealm: string): boolean {
  if (group.isHomeWorld) {
    return true
  }
  const mode = getForeignUnitsMode()
  if (mode === 'disable') {
    return false
  }
  if (mode === 'limited' && !isForeignWorldAllowedInLimited(group.world.id)) {
    return false
  }
  return group.defenders.some((d) => isDefenderAllowedInRealm(d.id, currentRealm))
}

/**
 * Builds the realm filter tabs bar and returns the sanitized active filter.
 * @param params - Tab container, realm context, active filter, and click callback
 * @returns Effective active world filter
 */
export function renderWorldFilterTabs(params: {
  container: HTMLElement
  currentRealm: string
  activeWorldFilter: 'all' | WorldId
  onSelectFilter: (filter: 'all' | WorldId, btn: HTMLElement) => void
}): 'all' | WorldId {
  const { container, currentRealm, onSelectFilter } = params
  let activeFilter = params.activeWorldFilter
  container.innerHTML = ''
  const defendersList = getDefendersListForRealm(currentRealm)
  const unlockedGroups = getDefendersGroupedByWorld(currentRealm).filter((g) =>
    isWorldGroupUnlocked(g, currentRealm),
  )
  const mode = getForeignUnitsMode()

  container.style.display = 'flex'
  const hostGroup = unlockedGroups.find((g) => g.isHomeWorld)
  const unlockedOtherGroups = unlockedGroups.filter((g) => !g.isHomeWorld)

  if (
    (unlockedOtherGroups.length === 0 && activeFilter === 'all') ||
    (activeFilter !== 'all' && !unlockedGroups.some((g) => g.world.id === activeFilter))
  ) {
    activeFilter = hostGroup ? hostGroup.world.id : (currentRealm.toLowerCase().trim() as WorldId)
  }

  const createTab = (
    worldKey: 'all' | WorldId,
    icon: string,
    label: string,
    count: number,
    options?: { isHome?: boolean; worldColor?: string },
  ): HTMLButtonElement => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `cat-tab ${options?.isHome ? 'home-tab ' : ''}${activeFilter === worldKey ? 'active' : ''}`
    btn.dataset.world = worldKey
    if (options?.worldColor) {
      btn.style.setProperty('--world-color', options.worldColor)
    }
    btn.innerHTML = `
      <span class="tab-icon">${escapeHtml(icon)}</span>
      <span class="tab-label">${escapeHtml(label)}</span>
      <span class="tab-count">${count}</span>
    `
    btn.addEventListener('click', () => onSelectFilter(worldKey, btn))
    return btn
  }

  if (hostGroup) {
    const world = hostGroup.world
    const worldName = t(`world_${world.id}`) || world.name
    container.appendChild(
      createTab(world.id, world.icon, `${worldName} 🛡️`, hostGroup.defenders.length, {
        isHome: true,
        worldColor: world.color,
      }),
    )
  }

  if (unlockedOtherGroups.length > 0) {
    const totalAvailableCount =
      mode === 'allow'
        ? defendersList.length
        : defendersList.filter((d) => isDefenderAllowedInRealm(d.id, currentRealm)).length
    container.appendChild(
      createTab('all', '🌐', t('allWorlds') || 'All Worlds', totalAvailableCount),
    )
  }

  unlockedOtherGroups.forEach((group) => {
    const allowedCount = group.defenders.filter((d) =>
      isDefenderAllowedInRealm(d.id, currentRealm),
    ).length
    if (allowedCount === 0) {
      return
    }
    const worldName = t(`world_${group.world.id}`) || group.world.name
    container.appendChild(
      createTab(group.world.id, group.world.icon, worldName, allowedCount, {
        worldColor: group.world.color,
      }),
    )
  })

  return activeFilter
}

/**
 * Renders the equipped squad slot tokens bar with click-to-remove interactivity.
 */
export function renderEquippedSlotsPreview(params: {
  container: HTMLElement
  selected: string[]
  limit: number
  currentRealm: string
  tokenIconCache: Map<string, string>
  onToggleDefender: (unitId: string) => void
}): void {
  const { container, selected, limit, currentRealm, tokenIconCache, onToggleDefender } = params
  container.innerHTML = ''

  for (let i = 0; i < limit; i++) {
    const token = document.createElement('div')
    const unitId = selected[i]
    if (
      unitId &&
      (DEFENDERS_MAP[unitId] || unitId === 'sunflower' || unitId.startsWith('sunflower_'))
    ) {
      const unit = getRawDefenderInfo(unitId, currentRealm) || DEFENDERS_MAP[unitId]
      const iconKey = `${currentRealm}|${unitId}|slot${i}`
      let tokenIcon = tokenIconCache.get(iconKey)
      if (!tokenIcon) {
        const scopedUnit = getDefenderInfo(unitId, currentRealm) || DEFENDERS_MAP[unitId]
        tokenIcon = scopedUnit.icon
        tokenIconCache.set(iconKey, tokenIcon)
      }
      const isCurrency = isCurrencyProducer(unit)
      const categoryLabel = isCurrency
        ? t('cat_economy_title') || 'Economy'
        : t(`cat_${unit.category}_title`) ||
          unit.categoryName ||
          (unit.category === 'plants' ? t('catPlants') : t('catTowers'))
      const worldMeta = getWorldMeta(unit.world)
      const worldName = t(`world_${worldMeta.id}`) || worldMeta.name

      token.className = `slot-token filled ${isCurrency ? 'is-currency-producer' : ''}`
      token.title = `${unit.name} (${worldName} · ${categoryLabel}) — ${t('clickToRemove')}`
      token.style.borderColor = isCurrency ? '#ffd700' : worldMeta.badgeBorder
      token.setAttribute('role', 'button')
      token.setAttribute('tabindex', '0')
      token.innerHTML = `
        <span class="token-icon">${tokenIcon}</span>
        ${isCurrency ? `<span class="token-coin-pip" title="${escapeHtml(t('producesCurrency') || 'Produces Currency')}">🪙</span>` : ''}
        <span class="slot-num">${i + 1}</span>
        <span class="token-remove-hint">✕</span>
      `
      token.addEventListener('click', () => onToggleDefender(unitId))
      token.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onToggleDefender(unitId)
        }
      })
    } else {
      token.className = 'slot-token empty'
      token.title = `${t('slot')} ${i + 1} (${t('slotEmpty')})`
      token.innerHTML = `<span class="slot-num">${i + 1}</span>`
    }
    container.appendChild(token)
  }
}

/**
 * Builds the grouped defender roster sections and cards inside `gridEl`.
 */
export function buildRosterGrid(params: {
  gridEl: HTMLElement
  selected: string[]
  limit: number
  currentRealm: string
  activeWorldFilter: 'all' | WorldId
  isSameDefender: (a: string, b: string) => boolean
  onToggleDefender: (unitId: string) => void
  onOpenForeignSettings: () => void
}): RosterGridBuildResult {
  const {
    gridEl,
    selected,
    limit,
    currentRealm,
    activeWorldFilter,
    isSameDefender,
    onToggleDefender,
    onOpenForeignSettings,
  } = params
  const isFull = selected.length >= limit
  const mode = getForeignUnitsMode()
  const sectionEls: HTMLElement[] = []
  const cardEntries: CardEntry[] = []

  gridEl.innerHTML = ''
  const unlockedGroups = getDefendersGroupedByWorld(currentRealm).filter((g) =>
    isWorldGroupUnlocked(g, currentRealm),
  )
  const frag = document.createDocumentFragment()

  unlockedGroups.forEach((group) => {
    const world = group.world
    const units = group.defenders.filter((d) => isDefenderAllowedInRealm(d.id, currentRealm))
    if (units.length === 0) {
      return
    }
    const isForeignRealm = !group.isHomeWorld
    const isWorldAllowed =
      mode === 'allow' || (mode === 'limited' && isForeignWorldAllowedInLimited(world.id))
    const isRealmLocked = isForeignRealm && !isWorldAllowed
    if (isRealmLocked) {
      return
    }

    const section = document.createElement('section')
    section.dataset.world = world.id
    if (activeWorldFilter !== 'all' && world.id !== activeWorldFilter) {
      section.style.display = 'none'
    }
    section.className = `roster-section section-world section-${world.id} ${group.isHomeWorld ? 'is-home-realm' : ''}`
    section.style.setProperty('--world-accent', world.color)
    section.style.setProperty('--world-border', world.badgeBorder)
    section.style.setProperty('--world-bg', world.badgeBg)
    section.style.setProperty('--world-accent-light', world.lightColor)
    section.style.setProperty('--world-border-light', world.lightBadgeBorder)
    section.style.setProperty('--world-bg-light', world.lightBadgeBg)

    const localizedWorldName = t(`world_${world.id}`) || world.name
    const localizedWorldSub = t(`realm_${world.id}`) || world.sub

    const header = document.createElement('div')
    header.className = 'section-header'
    header.innerHTML = `
      <div class="section-title-group">
        <div class="section-icon-frame" style="border-color:${world.badgeBorder}; background:${world.badgeBg};">
          <span class="section-icon">${escapeHtml(world.icon)}</span>
        </div>
        <div>
          <div class="section-title-line">
            <h3 class="section-title" style="color:${world.color};">${escapeHtml(localizedWorldName)}</h3>
            ${group.isHomeWorld ? `<span class="section-home-badge">🛡️ ${escapeHtml(t('hostRealmDefenses') || 'Host realm')}</span>` : ''}
          </div>
          <p class="section-subtitle">${escapeHtml(localizedWorldSub)}</p>
        </div>
      </div>
      <span class="section-badge" style="border-color:${world.badgeBorder}; background:${world.badgeBg}; color:${world.color};">
        ${units.length} ${escapeHtml(t('available') || 'Available')}
      </span>
    `
    section.appendChild(header)

    const cardsGrid = document.createElement('div')
    cardsGrid.className = 'section-cards-grid'

    units.forEach((rawDef) => {
      const def = getLocalizedDefender(rawDef, currentRealm)
      const isAllowed = isDefenderAllowedInRealm(def.id, currentRealm)
      const selectedIdx = selected.findIndex((id) => isSameDefender(id, def.id))
      const isSelected = selectedIdx !== -1
      const isDisabled = (!isSelected && isFull) || !isAllowed
      const isCurrency = isCurrencyProducer(def)
      const currency = getRealmCurrency(currentRealm)
      const currencyName = getRealmCurrencyName(currentRealm)
      const catKey = def.category
      const catMeta = CATEGORIES[catKey]
      const catName = isCurrency
        ? t('cat_economy_title') || 'Economy'
        : t(`cat_${catKey}_title`) || catMeta?.name || def.categoryName
      const catEmoji = isCurrency
        ? '🪙'
        : catKey === 'plants'
          ? '🌿'
          : catKey === 'siege'
            ? '⚙️'
            : catKey === 'ordnance'
              ? '💣'
              : '🏰'

      const card = document.createElement('div')
      card.className = `roster-card ${isCurrency ? 'is-currency-producer' : ''} ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled-cap' : ''} ${!isAllowed ? 'foreign-locked' : ''} card-world-${world.id}`
      card.dataset.unit = def.id
      card.dataset.world = world.id
      card.dataset.category = def.category
      if (isCurrency) {
        card.dataset.currencyProducer = 'true'
      }
      card.setAttribute('role', 'button')
      card.setAttribute('tabindex', !isAllowed ? '-1' : '0')
      card.title = !isAllowed
        ? `${def.name} (${localizedWorldName}) — ${t('foreignUnitRestrictedTooltip') || 'Foreign defender restricted when defending the home world.'}`
        : def.tooltip

      const costTooltip = escapeHtml(
        (t('currencyCostTooltip') || '{currency} Cost').replace('{currency}', currencyName),
      )

      card.innerHTML = `
        <span class="card-slot-badge"${isSelected ? '' : ' style="display:none"'}>${isSelected ? `#${selectedIdx + 1}` : ''}</span>
        <div class="card-check">✓</div>

        <div class="card-top-row">
          <div class="card-icon-frame" style="border-color:${isCurrency ? '#ffd700' : world.badgeBorder}">
            <span class="card-icon">${def.icon}</span>
          </div>
          <div class="card-identity">
            <span class="card-name">${escapeHtml(def.name)}</span>
          </div>
          <div class="card-cost ${isCurrency ? 'currency-producer-cost' : ''}" title="${costTooltip}">
            <span class="currency-icon">${escapeHtml(currency.symbol)}</span> ${def.cost}
          </div>
        </div>

        <div class="card-role-row">
          <span class="role-pill ${isCurrency ? 'role-pill-currency' : ''}" style="${isCurrency ? '' : `border-color:${world.badgeBorder}; background:${world.badgeBg}; color:${world.color};`}">
            ${escapeHtml(def.role)}
          </span>
          <span class="category-mini-pill ${isCurrency ? 'cat-economy' : `cat-${catKey}`}">
            ${catEmoji} ${escapeHtml(catName)}
          </span>
        </div>

        <p class="card-desc">${escapeHtml(def.desc)}</p>

        ${
          isCurrency
            ? `
          <div class="currency-producer-badge-header">
            <span class="currency-pip-glow">🪙</span>
            <span class="currency-tag-text">${escapeHtml(currencyName)} ${escapeHtml(t('currencyProducer') || 'Producer')}</span>
            <span class="currency-rate">${escapeHtml(t('currencyRate') || '+25 / 10 seconds')}</span>
          </div>
        `
            : ''
        }
      `

      card.addEventListener('click', () => {
        if (!isAllowed) {
          onOpenForeignSettings()
          return
        }
        onToggleDefender(def.id)
      })
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onToggleDefender(def.id)
        }
      })

      cardEntries.push({
        card,
        badge: card.querySelector('.card-slot-badge'),
        unitId: def.id,
      })
      cardsGrid.appendChild(card)
    })

    section.appendChild(cardsGrid)
    sectionEls.push(section)
    frag.appendChild(section)
  })

  gridEl.appendChild(frag)
  return { sectionEls, cardEntries }
}
