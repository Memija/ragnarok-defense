import type { SquadMixPreset } from '@/utils/loadout-presets'

export interface SelectionModalOptions {
  realm: string
  city?: string
  level: number
  initialSelected?: string[]
  isMidGame?: boolean
  onConfirm: (selectedDefenders: string[]) => void
  onCancel?: () => void
}

export interface PresetMeta {
  id: SquadMixPreset
  nameKey: string
  defaultName: string
  icon: string
  tag: string
  titleKey: string
  defaultTitle: string
}

export const PRESET_DEFINITIONS: Record<SquadMixPreset, PresetMeta> = {
  best: {
    id: 'best',
    nameKey: 'presetBestName',
    defaultName: 'Best Possible Mix',
    icon: '⚡',
    tag: 'Optimal',
    titleKey: 'presetBestDesc',
    defaultTitle: 'Ideal synergy of Economy, Defense, Ranged Attack & Crowd Control',
  },
  heavy_attack: {
    id: 'heavy_attack',
    nameKey: 'presetHeavyName',
    defaultName: 'Heavy Firepower',
    icon: '⚔️',
    tag: 'Attack',
    titleKey: 'presetHeavyDesc',
    defaultTitle: 'Maximum sustained damage, fireballs & explosive burst',
  },
  fortified: {
    id: 'fortified',
    nameKey: 'presetFortifiedName',
    defaultName: 'Fortified Bastion',
    icon: '🛡️',
    tag: 'Defense',
    titleKey: 'presetFortifiedDesc',
    defaultTitle: 'High health stone walls, icy slow & paralyzing butter',
  },
  balanced: {
    id: 'balanced',
    nameKey: 'presetBalancedName',
    defaultName: 'Balanced Squad',
    icon: '⚖️',
    tag: 'Balanced',
    titleKey: 'presetBalancedDesc',
    defaultTitle: 'Standard versatile defensive loadout',
  },
}

export const DIFFICULTY_BADGE_CONFIG: Record<
  string,
  { icon: string; nameKey: string; descKey: string; cls: string }
> = {
  easy: { icon: '🌿', nameKey: 'difficultyEasy', descKey: 'difficultyEasyDesc', cls: 'is-easy' },
  normal: {
    icon: '🛡️',
    nameKey: 'difficultyNormal',
    descKey: 'difficultyNormalDesc',
    cls: 'is-normal',
  },
  hard: { icon: '🔥', nameKey: 'difficultyHard', descKey: 'difficultyHardDesc', cls: 'is-hard' },
  extra_hard: {
    icon: '💀',
    nameKey: 'difficultyExtraHard',
    descKey: 'difficultyExtraHardDesc',
    cls: 'is-extra-hard',
  },
}
