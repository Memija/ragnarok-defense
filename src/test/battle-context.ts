import { vi } from 'vitest'

import { ParticleSystem } from '@/engine/ParticleSystem'
import type { Attacker } from '@/entities/Attacker'
import type { Projectile } from '@/entities/Projectile'
import type { BattleContext } from '@/types'

/**
 * Creates a lightweight mocked `BattleContext` for isolated unit tests.
 * @param realm - Active realm ID
 * @param city - Optional stronghold slug
 * @returns Mocked battle context with real `ParticleSystem` and vi spies
 */
export function createMockBattleContext(realm = 'svartalfheim', city?: string): BattleContext {
  const attackers: Attacker[] = []
  const projectiles: Projectile[] = []
  const particles = new ParticleSystem()
  return {
    width: 1200,
    height: 600,
    realm,
    city,
    sun: 500,
    attackers,
    projectiles,
    particles,
    hasAttackerInRow: (row: number, minX = 0) =>
      attackers.some((a) => !a.markedForDeletion && a.row === row && a.x >= minX),
    updateUI: vi.fn(),
    addFloatingText: vi.fn(),
    computeOrdnanceDamage: (base: number) => base,
    registerOrdnanceCast: vi.fn(),
    triggerScreenShake: vi.fn(),
    handleEnemyArmorBreak: vi.fn(),
  }
}

/**
 * Creates a detached canvas 2D rendering context for unit draw tests.
 * @returns Mocked 2D rendering context from `src/test/setup.ts`
 */
export function createTestCanvasContext(): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Expected 2D canvas context in jsdom test environment')
  }
  return ctx
}
