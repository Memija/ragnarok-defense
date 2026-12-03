export interface RealmNode {
  id: string
  name: string
  title: string
  sub: string
  x: number
  y: number
  color: string
  rune: string
  radius: number
  pulse: number
  locked: boolean
}

export interface Branch {
  x1: number
  y1: number
  cx: number
  cy: number
  x2: number
  y2: number
  w1: number
  w2: number
  depth: number
  seed: number
  realmId?: string
  isRoot: boolean
  hover: number
  len: number
}

export interface BatchedLeaf {
  x: number
  y: number
  rx: number
  ry: number
  rot: number
  branchIdx: number
}

export interface LeafBatch {
  colorDark: string
  colorLight: string
  leaves: BatchedLeaf[]
}

export interface CosmicMote {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alpha: number
  colorDark: string
  colorLight: string
}

export interface CanopyCloud {
  x: number
  y: number
  rx: number
  ry: number
  colorDark: string
  colorLight: string
  seed: number
}

export interface WaterRipple {
  x: number
  y: number
  r: number
  maxR: number
  life: number
}

export interface RatatoskrState {
  branchIdx: number
  t: number
  speed: number
  dir: number
  state: 'running' | 'nibbling' | 'lookout'
  stateTimer: number
  scurryTimer: number
  pauseTimer: number
  dist: number
  heading: number
  posX: number
  posY: number
  jumpY: number
  jumpVy: number
  acornScale: number
  bubbleTimer: number
  bubbleText: string
  transitionCooldown: number
  trail: { x: number; y: number; life: number; r: number; color: string }[]
  crunchParticles: { x: number; y: number; vx: number; vy: number; life: number; color: string }[]
}

export function sr(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function qbz(p0: number, p1: number, p2: number, t: number): number {
  const m = 1 - t
  return m * m * p0 + 2 * m * t * p1 + t * t * p2
}

export function createInitialRealms(): RealmNode[] {
  return [
    {
      id: 'asgard',
      name: 'Asgard',
      title: 'Realm of the Aesir',
      sub: 'Golden City of the Gods',
      x: 0.5,
      y: 0.15,
      color: '#fbbf24',
      rune: 'ᚨ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
    {
      id: 'alfheim',
      name: 'Alfheim',
      title: 'Realm of Light Elves',
      sub: 'Luminous Fairy Meadows',
      x: 0.22,
      y: 0.26,
      color: '#f472b6',
      rune: 'ᛉ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
    {
      id: 'vanaheim',
      name: 'Vanaheim',
      title: 'Realm of Nature',
      sub: 'Wild Primordial Sanctuary',
      x: 0.78,
      y: 0.26,
      color: '#4ade80',
      rune: 'ᚹ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
    {
      id: 'svartalfheim',
      name: 'Svartalfheim',
      title: 'Realm of Dwarves',
      sub: 'Great Subterranean Forges',
      x: 0.14,
      y: 0.46,
      color: '#f97316',
      rune: 'ᚲ',
      radius: 0.062,
      pulse: 0,
      locked: false,
    },
    {
      id: 'midgard',
      name: 'Midgard',
      title: 'Realm of Mortals',
      sub: 'Heart of the World Tree',
      x: 0.5,
      y: 0.48,
      color: '#38bdf8',
      rune: 'ᛗ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
    {
      id: 'jotunheim',
      name: 'Jotunheim',
      title: 'Realm of Frost Giants',
      sub: 'Barren Glacial Peaks',
      x: 0.86,
      y: 0.46,
      color: '#22d3ee',
      rune: 'ᚦ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
    {
      id: 'niflheim',
      name: 'Niflheim',
      title: 'Realm of Ice and Mist',
      sub: 'Primordial Frozen Mist',
      x: 0.24,
      y: 0.7,
      color: '#a5f3fc',
      rune: 'ᛁ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
    {
      id: 'muspelheim',
      name: 'Muspelheim',
      title: 'Realm of Fire',
      sub: 'Domain of Lord Surtr',
      x: 0.76,
      y: 0.7,
      color: '#ef4444',
      rune: 'ᛊ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
    {
      id: 'helheim',
      name: 'Helheim',
      title: 'Realm of the Dead',
      sub: 'Silent Obsidian Domain',
      x: 0.5,
      y: 0.88,
      color: '#94a3b8',
      rune: 'ᚺ',
      radius: 0.056,
      pulse: 0,
      locked: true,
    },
  ]
}

export function createInitialRatatoskr(): RatatoskrState {
  return {
    branchIdx: 0,
    t: 0.35,
    speed: 135,
    dir: 1,
    state: 'running',
    stateTimer: 0,
    scurryTimer: 1.6,
    pauseTimer: 0,
    dist: 0,
    heading: 0,
    posX: 0,
    posY: 0,
    jumpY: 0,
    jumpVy: 0,
    acornScale: 0,
    bubbleTimer: 0,
    bubbleText: '✧ ᛉ ✧',
    transitionCooldown: 0,
    trail: [],
    crunchParticles: [],
  }
}
