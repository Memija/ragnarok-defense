import { getForeignUnitsMode, isForeignWorldAllowedInLimited } from '@/config/foreign-units-config'
import { t } from '@/i18n'
import { scopeSvgIds } from '@/utils/dom'

import {
  type DefenderInfo,
  DEFENDERS_LIST,
  DEFENDERS_MAP,
  getSunflowerForRealm,
  isCurrencyProducer,
  REALM_SUNFLOWERS,
} from './defenders'
import { CANONICAL_WORLD_ORDER, type WorldId, type WorldMeta, WORLDS } from './worlds'

export interface WorldDefendersGroup {
  world: WorldMeta
  defenders: DefenderInfo[]
  isHomeWorld: boolean
}

function translateField(primaryKey: string, fallbackKey: string, fallbackValue: string): string {
  const primary = t(primaryKey)
  if (primary !== primaryKey) {
    return primary
  }
  const secondary = t(fallbackKey)
  return secondary !== fallbackKey ? secondary : fallbackValue
}

/**
 * Fast raw metadata lookup without localization or SVG ID scoping.
 * @param id - Defender identifier
 * @param realm - Optional defending realm context
 * @returns Defender metadata or undefined
 */
export function getRawDefenderInfo(id: string, realm?: string): DefenderInfo | undefined {
  if (id.startsWith('sunflower_')) {
    const targetRealm = id.slice(10)
    return {
      ...getSunflowerForRealm(targetRealm),
      id,
      world: targetRealm as WorldId,
      isCurrencyProducer: true,
    }
  }
  if (id === 'sunflower') {
    if (realm) {
      const normRealm = realm.toLowerCase().trim() as WorldId
      return {
        ...getSunflowerForRealm(normRealm),
        id,
        world: normRealm,
        isCurrencyProducer: true,
      }
    }
    return DEFENDERS_MAP[id] || REALM_SUNFLOWERS.midgard
  }
  return DEFENDERS_MAP[id]
}

/**
 * Checks whether a defender is permitted when defending a specific realm under current settings.
 * @param defenderId - Defender identifier
 * @param realm - Active defending realm
 * @returns True if allowed
 */
export function isDefenderAllowedInRealm(defenderId: string, realm?: string): boolean {
  const mode = getForeignUnitsMode()
  if (mode === 'allow') {
    return true
  }
  const normRealm = (realm || 'midgard').toLowerCase().trim() as WorldId
  const def = getRawDefenderInfo(defenderId, normRealm) || DEFENDERS_MAP[defenderId]
  if (!def) {
    return false
  }
  if (isCurrencyProducer(def) && (def.id === 'sunflower' || def.id === `sunflower_${normRealm}`)) {
    return true
  }
  const unitWorld = (def.world || def.origin.toLowerCase().trim()) as WorldId
  if (unitWorld === normRealm) {
    return true
  }
  if (mode === 'disable') {
    return false
  }
  return isForeignWorldAllowedInLimited(unitWorld)
}

/**
 * Returns a localized copy of a defender descriptor with optionally scoped SVG icon IDs.
 * @param def - Base defender descriptor
 * @param realm - Optional defending realm context
 * @param scopeIcon - Whether to uniquely scope SVG gradient/filter IDs
 * @returns Localized defender descriptor
 */
export function getLocalizedDefender(
  def: DefenderInfo,
  realm?: string,
  scopeIcon = true,
): DefenderInfo {
  const isSunflower = isCurrencyProducer(def)
  let effectiveRealm = realm
    ? realm.toLowerCase().trim()
    : def.origin
      ? def.origin.toLowerCase().trim()
      : 'midgard'

  if (def.id.startsWith('sunflower_')) {
    effectiveRealm = def.id.slice(10)
  }

  const keyPrefix = isSunflower ? `def_sunflower_${effectiveRealm}` : `def_${def.id}`
  const targetWorld = (
    def.world ||
    (def.id.startsWith('sunflower_') ? effectiveRealm : '') ||
    def.origin ||
    'midgard'
  ).toLowerCase()
  const originKey = `world_${targetWorld}`
  const catKey = `cat_${def.category}_title`

  const tOrigin = t(originKey)
  const origin = tOrigin !== originKey ? tOrigin : def.origin
  const tCat = isSunflower ? catKey : t(catKey)
  const categoryName = isSunflower ? def.categoryName : tCat !== catKey ? tCat : def.categoryName

  return {
    ...def,
    icon: scopeIcon ? scopeSvgIds(def.icon) : def.icon,
    world: targetWorld as WorldId,
    isCurrencyProducer: isSunflower,
    name: translateField(`${keyPrefix}_name`, `def_${def.id}_name`, def.name),
    desc: translateField(`${keyPrefix}_desc`, `def_${def.id}_desc`, def.desc),
    tooltip: translateField(`${keyPrefix}_tooltip`, `def_${def.id}_tooltip`, def.tooltip),
    role: translateField(`${keyPrefix}_role`, `def_${def.id}_role`, def.role),
    origin,
    categoryName,
  }
}

/**
 * Builds the realm-contextualized defenders roster (substituting the host realm's currency producer).
 * @param realm - Active defending realm
 * @returns Defenders array contextualized for the realm
 */
export function getDefendersListForRealm(realm?: string): DefenderInfo[] {
  const normRealm = (typeof realm === 'string' ? realm : 'midgard').toLowerCase().trim() as WorldId
  const contextualSunflower: DefenderInfo = {
    ...getSunflowerForRealm(normRealm),
    id: 'sunflower',
    world: normRealm,
    isCurrencyProducer: true,
  }
  const list = DEFENDERS_LIST.map((def) => (def.id === 'sunflower' ? contextualSunflower : def))

  if (normRealm !== 'midgard') {
    list.push({
      ...REALM_SUNFLOWERS.midgard,
      id: 'sunflower_midgard',
      world: 'midgard',
      isCurrencyProducer: true,
    })
  }
  if (normRealm !== 'alfheim') {
    list.push({
      ...REALM_SUNFLOWERS.alfheim,
      id: 'sunflower_alfheim',
      world: 'alfheim',
      isCurrencyProducer: true,
    })
  }

  return list
}

/**
 * Returns the localized defenders list for a realm.
 * @param realm - Optional realm context
 * @returns Array of localized defenders
 */
export function getLocalizedDefendersList(realm?: string): DefenderInfo[] {
  const list = realm ? getDefendersListForRealm(realm) : DEFENDERS_LIST
  return list.map((d) => getLocalizedDefender(d, realm))
}

/**
 * Returns a lookup map of localized defenders indexed by ID.
 * @param realm - Optional realm context
 * @returns Record mapping defender ID to localized metadata
 */
export function getLocalizedDefendersMap(realm?: string): Record<string, DefenderInfo> {
  const map: Record<string, DefenderInfo> = {}
  const list = realm ? getDefendersListForRealm(realm) : DEFENDERS_LIST
  for (const def of list) {
    map[def.id] = getLocalizedDefender(def, realm)
  }
  return map
}

/**
 * Looks up a single localized defender by ID.
 * @param id - Defender identifier
 * @param realm - Optional defending realm context
 * @param scopeIcon - Whether to scope inline SVG IDs
 * @returns Localized defender descriptor or undefined
 */
export function getDefenderInfo(
  id: string,
  realm?: string,
  scopeIcon = true,
): DefenderInfo | undefined {
  const base = getRawDefenderInfo(id, realm)
  if (!base) {
    return undefined
  }
  const targetRealm = id.startsWith('sunflower_') ? id.slice(10) : realm
  return getLocalizedDefender(base, targetRealm, scopeIcon)
}

/**
 * Groups defenders by home realm, placing the active defending realm first.
 * @param realm - Active defending realm
 * @returns Ordered array of realm defender groups
 */
export function getDefendersGroupedByWorld(realm?: string): WorldDefendersGroup[] {
  const normRealm = (realm || 'midgard').toLowerCase().trim() as WorldId
  const defendersList = getDefendersListForRealm(normRealm)

  const groupsMap = new Map<WorldId, DefenderInfo[]>()
  for (const def of defendersList) {
    const wId = (def.world || def.origin.toLowerCase()) as WorldId
    const bucket = groupsMap.get(wId) ?? []
    bucket.push(def)
    groupsMap.set(wId, bucket)
  }

  const orderedWorldIds: WorldId[] = [
    normRealm,
    ...CANONICAL_WORLD_ORDER.filter((id) => id !== normRealm),
  ]

  const result: WorldDefendersGroup[] = []
  for (const wId of orderedWorldIds) {
    const units = groupsMap.get(wId)
    if (units && units.length > 0) {
      result.push({
        world: WORLDS[wId] || {
          id: wId,
          name: wId.replace(/\b\w/g, (c) => c.toUpperCase()),
          title: `Realm of ${wId}`,
          sub: '',
          icon: '✦',
          rune: 'ᛟ',
          color: '#ffd700',
          badgeBg: 'rgba(255, 215, 0, 0.18)',
          badgeBorder: 'rgba(255, 215, 0, 0.45)',
          lightColor: '#b45309',
          lightBadgeBg: '#fef3c7',
          lightBadgeBorder: 'rgba(217, 119, 6, 0.45)',
        },
        defenders: units,
        isHomeWorld: wId === normRealm,
      })
    }
  }

  return result
}
