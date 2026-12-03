import type { Attacker } from '@/entities/Attacker'
import type { Defender } from '@/entities/Defender'
import type { FloatingText } from '@/types'

export type { FloatingText }

export interface WeatherParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  angle: number
  vAngle: number
}

export type WaveKind = 'scout' | 'standard' | 'major' | 'final'

export type EnemyUnitKind =
  | 'basic'
  | 'small_troll'
  | 'fenrir_wolf'
  | 'conehead'
  | 'berserker'
  | 'shieldbearer'
  | 'flame_drake'
  | 'buckethead'
  | 'troll'
  | 'draugr_jarl'
  | 'frost_giant'
  | 'magma_juggernaut'

export interface WaveSpec {
  waveNumber: number
  count: number
  kind: WaveKind
}

export interface ResourceAssessment {
  isInfinite: boolean
  deployedCost: number
  producerCount: number
  effectiveWealth: number
  resourcePressure: number
  winterDepth: number
  empowerment: number
}

export interface QueuedWaveSpawn {
  row: number
  unitKind: EnemyUnitKind
  delayMs: number
  warned?: boolean
}

export interface IncomingLaneWarning {
  row: number
  timer: number
  maxTimer: number
  isHeavy: boolean
}

export type BattleDebrisKind =
  | 'bronze_cone'
  | 'iron_bucket'
  | 'tower_shield'
  | 'frost_helm'
  | 'jarl_crown'
  | 'sword'
  | 'mace'
  | 'axe'
  | 'dane_axe'
  | 'ice_maul'
  | 'spear'
  | 'club'
  | 'crag_stone'
  | 'magma_slag'

export interface BattleDebris {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vRot: number
  groundY: number
  bounced: boolean
  life: number
  maxLife: number
  kind: BattleDebrisKind
}

export interface DyingEnemyVisual {
  attacker: Attacker
  timer: number
  duration: number
  soulX: number
  soulY: number
  soulColor: string
}

export interface AlthjofMillLayout {
  spanW: number
  wheelR: number
  wheelX: number
  wheelY: number
  pinionR: number
  pinionX: number
  pinionY: number
}

export interface FloaterStamp {
  canvas: HTMLCanvasElement
  w: number
  h: number
}

export interface WaveDirectorContext {
  readonly level: number
  readonly realm: string
  readonly sun: number
  readonly currentWave: number
  readonly defenders: readonly Defender[]
  readonly ordnanceHeat: number
  readonly totalOrdnanceCast: number
  peakResourcePower: number
}

export type NextLevelCallback = (
  realm: string,
  nextCity: string | undefined,
  nextLevel: number,
  previousSquad: string[],
) => void
