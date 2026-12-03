import { DEFENDER_ICONS } from './defender-icons'

export type DefenderCategory = 'plants' | 'towers' | 'siege' | 'ordnance'

export interface CategoryMeta {
  id: DefenderCategory
  name: string
  icon: string
  subtitle: string
  color: string
  badgeBg: string
  badgeBorder: string
}

export const CATEGORIES: Record<DefenderCategory, CategoryMeta> = {
  plants: {
    id: 'plants',
    name: 'Sacred Plants',
    icon: DEFENDER_ICONS.cat_plants,
    subtitle: 'Living floral spirits nurtured by the roots of Yggdrasil',
    color: '#4caf50',
    badgeBg: 'rgba(76, 175, 80, 0.18)',
    badgeBorder: 'rgba(76, 175, 80, 0.45)',
  },
  towers: {
    id: 'towers',
    name: 'Towers',
    icon: DEFENDER_ICONS.cat_towers,
    subtitle: 'Ancient runic fortifications, spires, and bastions',
    color: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.18)',
    badgeBorder: 'rgba(56, 189, 248, 0.45)',
  },
  siege: {
    id: 'siege',
    name: 'Siege',
    icon: DEFENDER_ICONS.kernelpult,
    subtitle: 'Heavy dwarven artillery and mechanical war engines',
    color: '#fb923c',
    badgeBg: 'rgba(251, 146, 60, 0.18)',
    badgeBorder: 'rgba(251, 146, 60, 0.45)',
  },
  ordnance: {
    id: 'ordnance',
    name: 'Ordnance',
    icon: DEFENDER_ICONS.cherrybomb,
    subtitle: 'Runic mines, magma explosives, and thermal charges',
    color: '#f87171',
    badgeBg: 'rgba(248, 113, 113, 0.18)',
    badgeBorder: 'rgba(248, 113, 113, 0.45)',
  },
}
