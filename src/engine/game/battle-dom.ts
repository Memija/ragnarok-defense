import { getInfiniteResourcesForLevel } from '@/config'
import {
  DEFENDER_ICONS,
  getDefenderInfo,
  getRealmCurrency,
  getRealmCurrencyName,
  isCurrencyProducer,
  scopeSvgIds,
} from '@/data'
import { t } from '@/i18n'

import type { WaveSpec } from './types'

const REALM_HEADER_META: Record<string, { name: string; icon: string }> = {
  asgard: { name: 'Asgard', icon: '⚡' },
  alfheim: { name: 'Alfheim', icon: '✨' },
  vanaheim: { name: 'Vanaheim', icon: '🌿' },
  svartalfheim: { name: 'Svartalfheim', icon: '⚒️' },
  midgard: { name: 'Midgard', icon: '🌱' },
  jotunheim: { name: 'Jötunheim', icon: '❄️' },
  niflheim: { name: 'Niflheim', icon: '🌫️' },
  muspelheim: { name: 'Muspelheim', icon: '🔥' },
  helheim: { name: 'Helheim', icon: '💀' },
}

export function formatWaveBannerStrings(spec: WaveSpec): { header: string; text: string } {
  const isMajorOrFinal = spec.kind === 'major' || spec.kind === 'final'
  const headerTemplate = isMajorOrFinal ? t('wave_warning_header') : t('wave_header')
  const header = headerTemplate.replace('{current}', spec.waveNumber.toString())

  if (spec.kind === 'scout') {
    return { header, text: t('wave_scout_call') }
  }
  if (spec.kind === 'major') {
    return { header, text: t('wave_major_call') }
  }
  if (spec.kind === 'final') {
    return { header, text: t('wave_final_call') }
  }
  return {
    header,
    text: t('wave_standard_call').replace('{count}', spec.count.toString()),
  }
}

export function updateBattleUI(opts: {
  level: number
  realm: string
  sun: number
  sidebarUnitCardEls: HTMLElement[]
  onClearSelected: () => void
}): void {
  const isInfinite = getInfiniteResourcesForLevel(opts.level)
  const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'
  const currency = getRealmCurrency(opts.realm)
  const activeColor = isLight ? currency.lightColor : currency.color
  const activeGlow = isLight ? currency.lightGlowColor : currency.glowColor

  const sunCountEl = document.getElementById('sun-count')
  if (sunCountEl) {
    if (isInfinite) {
      sunCountEl.textContent = '∞'
      sunCountEl.classList.add('is-infinite-val')
    } else {
      sunCountEl.textContent = opts.sun.toString()
      sunCountEl.classList.remove('is-infinite-val')
    }
    sunCountEl.style.color = activeColor
    sunCountEl.style.textShadow = isLight ? `0 1px 4px ${activeGlow}` : `0 0 10px ${activeGlow}`
  }

  const levelDisplay = document.getElementById('level-display')
  if (levelDisplay) {
    levelDisplay.textContent = opts.level.toString()
  }

  for (let i = 0; i < opts.sidebarUnitCardEls.length; i++) {
    const el = opts.sidebarUnitCardEls[i]
    const cost = parseInt(el.dataset.cost || '0', 10)
    if (!isInfinite && opts.sun < cost) {
      el.classList.add('unavailable')
      if (el.classList.contains('selected')) {
        el.classList.remove('selected')
        opts.onClearSelected()
      }
    } else {
      el.classList.remove('unavailable')
    }
  }
}

export function renderBattleSidebar(realm: string, selectedDefenders: string[]): HTMLElement[] {
  const container = document.getElementById('unit-selection')
  if (!container) {
    return []
  }
  container.innerHTML = ''

  const currency = getRealmCurrency(realm)

  selectedDefenders.forEach((unitId, idx) => {
    const info = getDefenderInfo(unitId, realm)
    if (!info) {
      return
    }
    const isCurrency = isCurrencyProducer(info)
    const currencyName = getRealmCurrencyName(realm)
    const hotkey = idx < 9 ? (idx + 1).toString() : idx === 9 ? '0' : ''
    const card = document.createElement('div')
    card.className = `unit-card ${isCurrency ? 'is-currency-producer' : ''}`
    card.dataset.unit = unitId
    card.dataset.cost = info.cost.toString()
    card.dataset.tooltip = info.tooltip

    card.innerHTML = `
      <span class="hotkey-badge">${hotkey}</span>
      ${isCurrency ? `<span class="unit-currency-badge" title="${info.name}: +25 ${currency.symbol} ${currencyName}">🪙</span>` : ''}
      <div class="card-art">
        <span class="icon">${info.icon}</span>
      </div>
      <div class="unit-name">${info.name}</div>
      <div class="cost"><span class="currency-icon">${currency.symbol}</span> ${info.cost}</div>
    `
    container.appendChild(card)
  })

  const shovelCard = document.createElement('div')
  shovelCard.className = 'unit-card shovel-card'
  shovelCard.dataset.unit = 'shovel'
  shovelCard.dataset.cost = '0'
  shovelCard.dataset.tooltip =
    t('demolish_tooltip') || 'Demolish: Clear a defender to free up battlefield space'
  shovelCard.innerHTML = `
    <span class="hotkey-badge">D</span>
    <div class="card-art">
      <span class="icon">${scopeSvgIds(DEFENDER_ICONS.shovel)}</span>
    </div>
    <div class="cost shovel-cost" data-i18n="remove">${t('remove')}</div>
  `

  const shovelDock = document.getElementById('sidebar-shovel-dock')
  if (shovelDock) {
    shovelDock.innerHTML = ''
    shovelDock.appendChild(shovelCard)
  } else {
    container.appendChild(shovelCard)
  }

  return Array.from(document.querySelectorAll<HTMLElement>('#sidebar .unit-card'))
}

export function updateRealmHeaderDom(realm: string, city?: string): void {
  const info = REALM_HEADER_META[realm] || REALM_HEADER_META.midgard
  const realmNameEl = document.getElementById('realm-name')
  const realmIconEl = document.getElementById('realm-icon')
  let displayName = info.name
  if (city) {
    const cityKey = `loc_${city.replace(/-/g, '_')}_name`
    const transCity = t(cityKey)
    const cityFormatted =
      transCity !== cityKey
        ? transCity
        : city.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    const worldKey = `world_${realm}`
    const transWorld = t(worldKey)
    const worldName = transWorld !== worldKey ? transWorld : info.name
    displayName = `${worldName} - ${cityFormatted}`
  }
  if (realmNameEl) {
    realmNameEl.textContent = displayName
  }
  if (realmIconEl) {
    realmIconEl.textContent = info.icon
  }

  const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'
  const currency = getRealmCurrency(realm)
  const activeColor = isLight ? currency.lightColor : currency.color
  const activeGlow = isLight ? currency.lightGlowColor : currency.glowColor
  const currencyName = getRealmCurrencyName(realm)
  const resourceCounter = document.getElementById('resource-counter')
  if (!resourceCounter) {
    return
  }

  const labelEl = resourceCounter.querySelector('.stat-label')
  if (labelEl) {
    labelEl.textContent = currencyName
  }
  const iconEl = resourceCounter.querySelector('.sol-icon, .currency-icon')
  if (iconEl) {
    iconEl.textContent = currency.symbol
  }
  const talismanEl = resourceCounter.querySelector<HTMLElement>('.sol-talisman')
  if (talismanEl) {
    talismanEl.style.setProperty('--talisman-color', activeColor)
    talismanEl.style.setProperty('--talisman-glow', activeGlow)
    talismanEl.style.borderColor = activeColor
    talismanEl.style.boxShadow = isLight ? `0 2px 8px ${activeGlow}` : `0 0 14px ${activeGlow}`
  }
  const valEl = document.getElementById('sun-count')
  if (valEl) {
    valEl.style.color = activeColor
    valEl.style.textShadow = isLight ? `0 1px 4px ${activeGlow}` : `0 0 10px ${activeGlow}`
  }
}
