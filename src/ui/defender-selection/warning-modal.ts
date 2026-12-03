import {
  DEFENDERS_MAP,
  getDefenderInfo,
  getDefendersListForRealm,
  getRealmCurrency,
  getRealmCurrencyName,
  isCurrencyProducer,
} from '@/data'
import { t } from '@/i18n'
import { escapeHtml } from '@/utils/dom'

export interface WarningModalElements {
  modalEl: HTMLElement | null
  titleEl: HTMLElement | null
  descEl: HTMLElement | null
  slotStripEl: HTMLElement | null
}

export interface WarningState {
  isIncomplete: boolean
  isMissingProducer: boolean
}

/**
 * Renders the squad warning modal title, localized explanation, and slot strip pills.
 * @param elements - Warning modal DOM element references
 * @param state - Flags indicating incomplete squad and/or missing currency producer
 * @param selected - Selected defender IDs
 * @param limit - Squad slot capacity
 * @param realm - Active defending realm
 */
export function renderWarningModalContent(
  elements: WarningModalElements,
  state: WarningState,
  selected: string[],
  limit: number,
  realm: string,
): void {
  const { isIncomplete, isMissingProducer } = state
  const currency = getRealmCurrency(realm)
  const currencyName = getRealmCurrencyName(realm)
  const defendersList = getDefendersListForRealm(realm)
  const sampleProducer = defendersList.find((d) => isCurrencyProducer(d))
  const sampleProducerName = sampleProducer
    ? sampleProducer.name
    : t('def_sunflower_name') || 'Solflower'

  if (elements.titleEl) {
    if (isMissingProducer && !isIncomplete) {
      elements.titleEl.textContent = t('noProducerTitle') || 'No Producing Units'
    } else if (isMissingProducer && isIncomplete) {
      elements.titleEl.textContent = t('squadWarningTitle') || 'Squad Warning'
    } else {
      elements.titleEl.textContent = t('squadIncompleteTitle') || 'Incomplete Squad'
    }
  }

  if (elements.descEl) {
    const safeSymbol = escapeHtml(currency.symbol)
    const safeCurrencyName = escapeHtml(currencyName)
    const safeProducer = escapeHtml(sampleProducerName)
    if (isMissingProducer && !isIncomplete) {
      const template = escapeHtml(
        t('noProducerWarning') ||
          'You have not selected any {currency} producing units (such as {producer}). Without generating {currencyName}, you will struggle to summon reinforcements as the battle progresses! Are you sure you want to proceed?',
      )
      elements.descEl.innerHTML = template
        .replace('{currency}', `<strong class="hl-currency">${safeSymbol}</strong>`)
        .replace('{currencyName}', `<strong class="hl-currency">${safeCurrencyName}</strong>`)
        .replace('{producer}', `<strong class="hl-slot">${safeProducer}</strong>`)
    } else if (isMissingProducer && isIncomplete) {
      const template = escapeHtml(
        t('noProducerAndIncompleteWarning') ||
          'Your squad has empty slots and NO {currency} producing units selected! Without generating {currencyName}, deploying new defenses will be extremely difficult. Are you sure you want to proceed?',
      )
      elements.descEl.innerHTML = template
        .replace('{current}', `<strong class="hl-slot">${selected.length}</strong>`)
        .replace('{max}', `<strong class="hl-slot">${limit}</strong>`)
        .replace('{currency}', `<strong class="hl-currency">${safeSymbol}</strong>`)
        .replace('{currencyName}', `<strong class="hl-currency">${safeCurrencyName}</strong>`)
    } else {
      const template = escapeHtml(
        t('squadIncompleteWarning') ||
          'Your squad only has {current} of {max} defenders selected. Are you sure you want to march into battle without a full roster?',
      )
      elements.descEl.innerHTML = template
        .replace('{current}', `<strong class="hl-slot">${selected.length}</strong>`)
        .replace('{max}', `<strong class="hl-slot">${limit}</strong>`)
    }
  }

  if (!elements.slotStripEl) {
    return
  }

  elements.slotStripEl.innerHTML = ''
  for (let i = 0; i < limit; i++) {
    const pill = document.createElement('div')
    const unitId = selected[i]
    if (unitId && DEFENDERS_MAP[unitId]) {
      const unit = getDefenderInfo(unitId, realm) || DEFENDERS_MAP[unitId]
      const isCurrency = isCurrencyProducer(unit)
      pill.className = `slot-pill filled ${isCurrency ? 'is-currency-producer' : ''}`
      pill.innerHTML = `<span>${unit.icon}</span> <span>${escapeHtml(unit.name)}</span>${isCurrency ? ' <span class="pill-coin-pip">🪙</span>' : ''}`
    } else {
      pill.className = 'slot-pill empty'
      pill.innerHTML = `<span>⭕</span> <span>${escapeHtml(t('slotEmpty'))}</span>`
    }
    elements.slotStripEl.appendChild(pill)
  }

  if (isMissingProducer) {
    const callout = document.createElement('div')
    callout.className = 'warning-producer-callout'
    callout.innerHTML = `
      <span class="callout-icon">⚠️</span>
      <span class="callout-text">
        <strong>${escapeHtml(t('noProducerAlert') || 'Missing Currency Producer')}</strong>: ${escapeHtml(currency.symbol)} ${escapeHtml(currencyName)} (${escapeHtml(t('currencyRate') || '+25 / 10 seconds')})
      </span>
    `
    elements.slotStripEl.appendChild(callout)
  }
}
