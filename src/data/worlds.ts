export type WorldId =
  | 'svartalfheim'
  | 'vanaheim'
  | 'asgard'
  | 'midgard'
  | 'jotunheim'
  | 'niflheim'
  | 'muspelheim'
  | 'helheim'
  | 'alfheim'

export interface WorldMeta {
  id: WorldId
  name: string
  title: string
  sub: string
  icon: string
  rune: string
  color: string
  badgeBg: string
  badgeBorder: string
  lightColor: string
  lightBadgeBg: string
  lightBadgeBorder: string
}

export const CANONICAL_WORLD_ORDER: readonly WorldId[] = [
  'svartalfheim',
  'vanaheim',
  'asgard',
  'midgard',
  'jotunheim',
  'muspelheim',
  'niflheim',
  'helheim',
  'alfheim',
] as const

export const WORLDS: Record<WorldId, WorldMeta> = {
  svartalfheim: {
    id: 'svartalfheim',
    name: 'Svartalfheim',
    title: 'Realm of Dwarves',
    sub: 'Great Subterranean Forges',
    icon: '⚒️',
    rune: 'ᚲ',
    color: '#f97316',
    badgeBg: 'rgba(249, 115, 22, 0.18)',
    badgeBorder: 'rgba(249, 115, 22, 0.45)',
    lightColor: '#c2410c',
    lightBadgeBg: '#ffedd5',
    lightBadgeBorder: 'rgba(234, 88, 12, 0.45)',
  },
  vanaheim: {
    id: 'vanaheim',
    name: 'Vanaheim',
    title: 'Realm of Nature',
    sub: 'Wild Primordial Sanctuary',
    icon: '🌿',
    rune: 'ᚹ',
    color: '#4ade80',
    badgeBg: 'rgba(74, 222, 128, 0.18)',
    badgeBorder: 'rgba(74, 222, 128, 0.45)',
    lightColor: '#15803d',
    lightBadgeBg: '#dcfce7',
    lightBadgeBorder: 'rgba(22, 163, 74, 0.45)',
  },
  asgard: {
    id: 'asgard',
    name: 'Asgard',
    title: 'Realm of the Aesir',
    sub: 'Golden City of the Gods',
    icon: '⚡',
    rune: 'ᚨ',
    color: '#fbbf24',
    badgeBg: 'rgba(251, 191, 36, 0.18)',
    badgeBorder: 'rgba(251, 191, 36, 0.45)',
    lightColor: '#b45309',
    lightBadgeBg: '#fef3c7',
    lightBadgeBorder: 'rgba(217, 119, 6, 0.48)',
  },
  midgard: {
    id: 'midgard',
    name: 'Midgard',
    title: 'Realm of Mortals',
    sub: 'Heart of the World Tree',
    icon: '🌱',
    rune: 'ᛗ',
    color: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.18)',
    badgeBorder: 'rgba(56, 189, 248, 0.45)',
    lightColor: '#0369a1',
    lightBadgeBg: '#e0f2fe',
    lightBadgeBorder: 'rgba(2, 132, 199, 0.45)',
  },
  jotunheim: {
    id: 'jotunheim',
    name: 'Jötunheim',
    title: 'Realm of Frost Giants',
    sub: 'Barren Glacial Peaks',
    icon: '❄️',
    rune: 'ᚦ',
    color: '#22d3ee',
    badgeBg: 'rgba(34, 211, 238, 0.18)',
    badgeBorder: 'rgba(34, 211, 238, 0.45)',
    lightColor: '#0e7490',
    lightBadgeBg: '#cffafe',
    lightBadgeBorder: 'rgba(8, 145, 178, 0.45)',
  },
  niflheim: {
    id: 'niflheim',
    name: 'Niflheim',
    title: 'Realm of Ice and Mist',
    sub: 'Primordial Frozen Mist',
    icon: '🌫️',
    rune: 'ᛁ',
    color: '#a5f3fc',
    badgeBg: 'rgba(165, 243, 252, 0.18)',
    badgeBorder: 'rgba(165, 243, 252, 0.45)',
    lightColor: '#0f766e',
    lightBadgeBg: '#ccfbf1',
    lightBadgeBorder: 'rgba(13, 148, 136, 0.45)',
  },
  muspelheim: {
    id: 'muspelheim',
    name: 'Muspelheim',
    title: 'Realm of Fire',
    sub: 'Domain of Lord Surtr',
    icon: '🔥',
    rune: 'ᛊ',
    color: '#ef4444',
    badgeBg: 'rgba(239, 68, 68, 0.18)',
    badgeBorder: 'rgba(239, 68, 68, 0.45)',
    lightColor: '#b91c1c',
    lightBadgeBg: '#fee2e2',
    lightBadgeBorder: 'rgba(220, 38, 38, 0.45)',
  },
  helheim: {
    id: 'helheim',
    name: 'Helheim',
    title: 'Realm of the Dead',
    sub: 'Silent Obsidian Domain',
    icon: '💀',
    rune: 'ᚺ',
    color: '#c084fc',
    badgeBg: 'rgba(192, 132, 252, 0.18)',
    badgeBorder: 'rgba(192, 132, 252, 0.45)',
    lightColor: '#6d28d9',
    lightBadgeBg: '#f3e8ff',
    lightBadgeBorder: 'rgba(126, 34, 206, 0.42)',
  },
  alfheim: {
    id: 'alfheim',
    name: 'Alfheim',
    title: 'Realm of Light Elves',
    sub: 'Luminous Fairy Meadows',
    icon: '✨',
    rune: 'ᛉ',
    color: '#f472b6',
    badgeBg: 'rgba(244, 114, 182, 0.18)',
    badgeBorder: 'rgba(244, 114, 182, 0.45)',
    lightColor: '#be185d',
    lightBadgeBg: '#fce7f3',
    lightBadgeBorder: 'rgba(219, 39, 119, 0.42)',
  },
}

/**
 * Returns metadata for a realm identifier, falling back to Midgard.
 * @param worldId - Realm identifier
 * @returns Realm metadata object
 */
export function getWorldMeta(worldId?: string): WorldMeta {
  const norm = (worldId || 'midgard').toLowerCase().trim() as WorldId
  return WORLDS[norm] || WORLDS.midgard
}
