import type { LocationNode } from '@/data/locations'
import { t } from '@/i18n'

export type { LocationNode }

export interface WorldLandmark {
  id:
    | 'lava_vein'
    | 'mushroom_grove'
    | 'crystal_cavern'
    | 'guardian_statues'
    | 'ore_railway'
    | 'canal_bridge'
    | 'waterwheel_sluice'
    | 'quarry_mine'
  name: string
  whisper: string
  px: number
  py: number
  radius: number
  accent: string
  lightAccent: string
  hover: number
  flare: number
}

export interface MapRipple {
  px: number
  py: number
  age: number
  maxAge: number
  maxRadius: number
  color: string
  rings: number
}

export interface BurstParticle {
  px: number
  py: number
  vx: number
  vy: number
  size: number
  age: number
  maxAge: number
  color: string
  glow: boolean
}

export interface WorldToast {
  px: number
  py: number
  title: string
  subtitle: string
  accent: string
  lightAccent: string
  age: number
  maxAge: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface ZoomControlRects {
  bar: Rect
  out: Rect
  reset: Rect
  in: Rect
}

export interface BannerPipHit {
  x: number
  y: number
  r: number
  loc: LocationNode
}

export interface ActiveCardRect extends Rect {
  loc: LocationNode
}

export function createDefaultLandmarks(): WorldLandmark[] {
  return [
    {
      id: 'lava_vein',
      name: 'Magma Fissure',
      whisper: 'Deep volcanic heat feeds the royal forges',
      px: 0.052,
      py: 0.545,
      radius: 0.05,
      accent: '#fb923c',
      lightAccent: '#ea580c',
      hover: 0,
      flare: 0,
    },
    {
      id: 'mushroom_grove',
      name: 'Luminous Fungal Grove',
      whisper: 'Glowing spores drift through the humid depths',
      px: 0.515,
      py: 0.455,
      radius: 0.044,
      accent: '#c084fc',
      lightAccent: '#7e22ce',
      hover: 0,
      flare: 0,
    },
    {
      id: 'crystal_cavern',
      name: 'Runic Quartz Vein',
      whisper: 'Hums with ancient subterranean magic',
      px: 0.585,
      py: 0.305,
      radius: 0.046,
      accent: '#38bdf8',
      lightAccent: '#0284c7',
      hover: 0,
      flare: 0,
    },
    {
      id: 'guardian_statues',
      name: 'Twin Sentinel Statues',
      whisper: 'Carved dwarven kings guarding the great viaduct',
      px: 0.57,
      py: 0.65,
      radius: 0.048,
      accent: '#fbbf24',
      lightAccent: '#b45309',
      hover: 0,
      flare: 0,
    },
    {
      id: 'ore_railway',
      name: 'Royal Ore Railway',
      whisper: 'Express gold ore train dispatched to Nidavellir',
      px: 0.64,
      py: 0.795,
      radius: 0.052,
      accent: '#f59e0b',
      lightAccent: '#b45309',
      hover: 0,
      flare: 0,
    },
    {
      id: 'canal_bridge',
      name: 'Brightwater Footbridge',
      whisper: 'Stone crossing above the glowing lower canal',
      px: 0.835,
      py: 0.79,
      radius: 0.048,
      accent: '#2dd4bf',
      lightAccent: '#0f766e',
      hover: 0,
      flare: 0,
    },
    {
      id: 'waterwheel_sluice',
      name: 'Canal Sluice Gate',
      whisper: "Torrent opened — Althjof's Great Wheel surges!",
      px: 0.692,
      py: 0.432,
      radius: 0.042,
      accent: '#38bdf8',
      lightAccent: '#0e7490',
      hover: 0,
      flare: 0,
    },
    {
      id: 'quarry_mine',
      name: 'Quarry Rim Railway',
      whisper: 'Ore cart surges along the upper quarry rim',
      px: 0.932,
      py: 0.215,
      radius: 0.046,
      accent: '#fbbf24',
      lightAccent: '#b45309',
      hover: 0,
      flare: 0,
    },
  ]
}

export function getLocalizedLocName(loc: LocationNode): string {
  const key = `loc_${loc.id.replace(/-/g, '_')}_name`
  const val = t(key)
  return val !== key ? val : loc.name
}

export function getLocalizedChapter(loc: LocationNode): string {
  const chapterPrefix = loc.chapter ? loc.chapter.split('·')[0].trim() : ''
  if (chapterPrefix.toLowerCase() === 'prologue') {
    return t('prologue')
  }
  const key = `loc_${loc.id.replace(/-/g, '_')}_chapter`
  const val = t(key)
  return val !== key ? val : chapterPrefix || t('prologue')
}

export function getLocalizedDesc(loc: LocationNode): string {
  const key = `loc_${loc.id.replace(/-/g, '_')}_desc`
  const val = t(key)
  return val !== key ? val : loc.desc
}

export function getLocalizedObjective(loc: LocationNode): string {
  const key = `loc_${loc.id.replace(/-/g, '_')}_objective`
  const val = t(key)
  return val !== key ? val : loc.storyObjective || ''
}

export function getLocalizedSubtitle(loc: LocationNode): string {
  const key = `loc_${loc.id.replace(/-/g, '_')}_sub`
  const val = t(key)
  return val !== key ? val : loc.subtitle
}

export function getLocalizedThreat(loc: LocationNode): string {
  const key = `threat_${loc.threat.toLowerCase()}`
  const val = t(key)
  return val !== key ? val : loc.threat
}
