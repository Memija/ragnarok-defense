import { describe, expect, it, vi } from 'vitest'

import {
  DIFFICULTY_LEVELS,
  setDifficultyLevel,
  setInfiniteResourcesForLevel,
  setStartingCurrencyForLevel,
} from '@/config'
import type { EnemyUnitKind, WaveDirectorContext } from '@/engine/game/types'
import {
  addIncomingLaneWarning,
  applyFimbulwinterScaling,
  computeInterSalvoGapMs,
  computeInterWaveDelayMs,
  computeIntraSalvoGapMs,
  computeOrdnanceDamage,
  computePostClearDelayMs,
  computeSalvoSize,
  computeStragglerDelayMs,
  evaluateWinterDepthCurve,
  generateWaveSpec,
  getInitialSpawnGraceMs,
  getResourceAssessment,
  getWinterOnsetWave,
  isHeavyEnemyKind,
  pickSpawnRowsForWave,
  resolveDynamicEnemyKind,
} from '@/engine/game/wave-director'
import { instantiateEnemyUnit, pickEnemyUnitForWave } from '@/engine/game/wave-roster'
import { BasicZombie, ConeheadZombie } from '@/units/attackers'
import { PeaShooter, SunFlower } from '@/units/defenders'

function makeDirectorCtx(overrides: Partial<WaveDirectorContext> = {}): WaveDirectorContext {
  return {
    level: 1,
    realm: 'svartalfheim',
    sun: 150,
    currentWave: 1,
    defenders: [],
    peakResourcePower: 150,
    ordnanceHeat: 0,
    totalOrdnanceCast: 0,
    ...overrides,
  }
}

describe('wave-director and wave-roster', () => {
  it('evaluates winter curve, onset wave, resource assessments, and ordnance dampening across difficulties', () => {
    expect(evaluateWinterDepthCurve(0.5)).toBe(0)
    expect(evaluateWinterDepthCurve(1.5)).toBeGreaterThan(0)
    expect(evaluateWinterDepthCurve(2.5)).toBeGreaterThan(0.25)
    expect(evaluateWinterDepthCurve(3.5)).toBeGreaterThan(0.55)
    expect(evaluateWinterDepthCurve(6.0)).toBeGreaterThan(2)

    for (const diff of DIFFICULTY_LEVELS) {
      setDifficultyLevel(diff)
      expect(getWinterOnsetWave(1)).toBeGreaterThanOrEqual(2)
      expect(getWinterOnsetWave(7)).toBeGreaterThanOrEqual(4)
      expect(getInitialSpawnGraceMs(1, 150)).toBeGreaterThan(0)
    }
    setDifficultyLevel('normal')

    // Deficit vs surplus vs infinite resource assessments
    const poorCtx = makeDirectorCtx({ sun: 25, currentWave: 4 })
    const poorAssess = getResourceAssessment(poorCtx, 4)
    expect(poorAssess.isInfinite).toBe(false)

    const richCtx = makeDirectorCtx({
      sun: 2500,
      currentWave: 6,
      ordnanceHeat: 3.5,
      totalOrdnanceCast: 6,
      defenders: [new SunFlower(200, 100, 0, 0), new PeaShooter(300, 100, 0, 1)],
    })
    const richAssess = getResourceAssessment(richCtx, 6)
    expect(richAssess.empowerment).toBeGreaterThan(poorAssess.empowerment)
    expect(computeOrdnanceDamage(richCtx, 1800)).toBeLessThanOrEqual(1800)

    setInfiniteResourcesForLevel(1, true)
    const infCtx = makeDirectorCtx({
      sun: 9999,
      currentWave: 6,
      defenders: [new SunFlower(200, 100, 0, 0)],
    })
    const infAssess = getResourceAssessment(infCtx, 6)
    expect(infAssess.isInfinite).toBe(true)
    expect(computeOrdnanceDamage(infCtx, 1800)).toBeLessThan(1800)
    setInfiniteResourcesForLevel(1, false)
  })

  it('computes wave specs, delays, row shuffles, lane warnings, and Fimbulwinter scaling', () => {
    setStartingCurrencyForLevel(2, 600)
    const ctx = makeDirectorCtx({ level: 2 })
    for (let w = 1; w <= 8; w++) {
      const spec = generateWaveSpec(ctx, w)
      expect(spec.count).toBeGreaterThan(0)
      expect(computeSalvoSize(ctx, spec)).toBeGreaterThanOrEqual(1)
      expect(computeIntraSalvoGapMs(ctx, spec)).toBeGreaterThan(0)
      expect(computeInterSalvoGapMs(ctx, spec)).toBeGreaterThan(0)
      expect(computeInterWaveDelayMs(ctx, w)).toBeGreaterThan(0)
      expect(computeStragglerDelayMs(ctx, w)).toBeGreaterThan(0)
      expect(computePostClearDelayMs(ctx, w)).toBeGreaterThan(0)
    }

    const picked = pickSpawnRowsForWave(12, 5, 2)
    expect(picked.rows).toHaveLength(12)
    expect(picked.lastRow).toBe(picked.rows[11])

    expect(isHeavyEnemyKind('frost_giant')).toBe(true)
    expect(isHeavyEnemyKind('basic')).toBe(false)

    // Incoming lane warnings merge duplicates
    const warnings: { row: number; timer: number; maxTimer: number; isHeavy: boolean }[] = []
    addIncomingLaneWarning(warnings, 1, 1200, false)
    addIncomingLaneWarning(warnings, 1, 2000, true)
    expect(warnings).toHaveLength(1)
    expect(warnings[0].timer).toBe(2000)
    expect(warnings[0].isHeavy).toBe(true)

    // Dynamic promotion & Fimbulwinter scaling
    const lowAssess = getResourceAssessment(makeDirectorCtx(), 1)
    expect(resolveDynamicEnemyKind('basic', lowAssess)).toBe('basic')

    const highAssess = {
      ...lowAssess,
      empowerment: 6.0,
      winterDepth: 4.0,
      resourcePressure: 3.5,
    }
    const randSpy = vi.spyOn(Math, 'random')
    for (const r of [0.05, 0.2, 0.4, 0.6, 0.85]) {
      randSpy.mockReturnValueOnce(0.01).mockReturnValueOnce(r)
      expect(resolveDynamicEnemyKind('basic', highAssess)).toBeTruthy()
    }
    const medAssess = { ...highAssess, empowerment: 2.5 }
    for (const r of [0.1, 0.35, 0.6, 0.85]) {
      randSpy.mockReturnValueOnce(0.01).mockReturnValueOnce(r)
      expect(resolveDynamicEnemyKind('conehead', medAssess)).toBeTruthy()
    }
    randSpy.mockRestore()

    const enemy = new ConeheadZombie(800, 100, 1)
    const baseHp = enemy.maxHealth
    applyFimbulwinterScaling(enemy, highAssess)
    expect(enemy.maxHealth).toBeGreaterThan(baseHp)
    expect(enemy.winterTier).toBe(3)

    const noopEnemy = new BasicZombie(800, 100, 1)
    applyFimbulwinterScaling(noopEnemy, { ...lowAssess, empowerment: 0 })
  })

  it('picks realm-appropriate enemies and instantiates every enemy kind cleanly', () => {
    const realms = ['jotunheim', 'niflheim', 'muspelheim', 'svartalfheim', 'midgard']
    for (const realm of realms) {
      const ctx = makeDirectorCtx({ realm, level: 5 })
      for (let w = 1; w <= 8; w++) {
        const spec = generateWaveSpec(ctx, w)
        for (let i = 0; i < spec.count; i++) {
          const kind = pickEnemyUnitForWave(ctx, spec, i)
          expect(kind).toBeTruthy()
        }
      }
    }

    const allKinds: EnemyUnitKind[] = [
      'basic',
      'conehead',
      'buckethead',
      'small_troll',
      'troll',
      'fenrir_wolf',
      'berserker',
      'shieldbearer',
      'flame_drake',
      'frost_giant',
      'draugr_jarl',
      'magma_juggernaut',
    ]
    for (const kind of allKinds) {
      const unit = instantiateEnemyUnit(kind, 900, 120, 2)
      expect(unit.row).toBe(2)
    }
  })
})
