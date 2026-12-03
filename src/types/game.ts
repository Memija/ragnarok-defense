import type { ParticleSystem } from '@/engine/ParticleSystem'
import type { Attacker } from '@/entities/Attacker'
import type { Projectile } from '@/entities/Projectile'

export type GameState = 'playing' | 'victory' | 'defeat'

export interface FloatingText {
  x: number
  y: number
  text: string
  color: string
  alpha: number
  scale: number
  life: number
  maxLife: number
  vy: number
  isCritical?: boolean
}

export interface BattleContext {
  readonly width: number
  readonly height: number
  readonly realm: string
  readonly city?: string
  sun: number
  readonly attackers: Attacker[]
  readonly projectiles: Projectile[]
  readonly particles: ParticleSystem
  hasAttackerInRow(row: number, minX?: number): boolean
  updateUI(): void
  addFloatingText(x: number, y: number, text: string, color: string, isCritical?: boolean): void
  computeOrdnanceDamage(baseDamage: number): number
  registerOrdnanceCast(heatAmount: number): void
  triggerScreenShake(duration: number, intensity: number): void
  handleEnemyArmorBreak(attacker: Attacker): void
}

export interface ActiveGameHandle {
  readonly gameState: GameState
  readonly isPaused: boolean
  readonly level: number
  readonly realm: string
  readonly city?: string
  pause(): void
  resume(): void
  stop(): void
  resize(width: number, height: number): void
  startNextBattle(city: string | undefined, level: number, squad: string[]): void
}

export interface DefenderSelectionModalHandle {
  getActiveLevel(): number | null
  open(options: {
    realm: string
    city?: string
    level: number
    initialSelected: string[]
    isMidGame?: boolean
    onConfirm: (chosen: string[]) => void
    onCancel?: () => void
  }): void
  close(): void
}
