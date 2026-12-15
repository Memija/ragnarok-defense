import { describe, expect, it } from 'vitest'

import { getSquadSynergies, isKnownDefenderId, normalizeRealm } from '@/utils/squad-synergy'

describe('squad-synergy utilities', () => {
  describe('normalizeRealm and isKnownDefenderId', () => {
    it('normalizes valid realms and falls back to midgard for empty or whitespace inputs', () => {
      expect(normalizeRealm('Svartalfheim')).toBe('svartalfheim')
      expect(normalizeRealm('  ALFHEIM  ')).toBe('alfheim')
      expect(normalizeRealm(undefined)).toBe('midgard')
      expect(normalizeRealm('')).toBe('midgard')
      expect(normalizeRealm('   ')).toBe('midgard')
    })

    it('recognizes valid defenders while rejecting unknown and Object.prototype keys', () => {
      expect(isKnownDefenderId('sunflower')).toBe(true)
      expect(isKnownDefenderId('sunflower_svartalfheim')).toBe(true)
      expect(isKnownDefenderId('peashooter')).toBe(true)
      expect(isKnownDefenderId('einherjar')).toBe(true)

      expect(isKnownDefenderId('nonexistent_unit')).toBe(false)
      expect(isKnownDefenderId('toString')).toBe(false)
      expect(isKnownDefenderId('constructor')).toBe(false)
      expect(isKnownDefenderId('__proto__')).toBe(false)
      expect(isKnownDefenderId('valueOf')).toBe(false)
    })
  })

  describe('getSquadSynergies', () => {
    it('scores a complete squad with all five pillars and both combo bonuses at 100%', () => {
      const report = getSquadSynergies(
        ['sunflower', 'wallnut', 'repeater', 'snowpea', 'kernelpult', 'torchwood', 'cherrybomb'],
        'svartalfheim',
      )

      expect(report).toEqual({
        hasEconomy: true,
        hasTank: true,
        hasDPS: true,
        hasCrowdControl: true,
        hasBurstAOE: true,
        hasFlameBoost: true,
        hasFreezeCombo: true,
        synergyScore: 100,
        coveredCount: 5,
        totalPillars: 5,
      })
    })

    it('returns 0% for empty, unknown, or prototype-key-only selections', () => {
      const empty = getSquadSynergies([], 'midgard')
      expect(empty.synergyScore).toBe(0)
      expect(empty.coveredCount).toBe(0)
      expect(empty.totalPillars).toBe(5)

      const prototypeOnly = getSquadSynergies(['toString', 'constructor', '__proto__'], '   ')
      expect(prototypeOnly.synergyScore).toBe(0)
      expect(prototypeOnly.coveredCount).toBe(0)
    })

    it('recognizes realm-specific currency producers and deduplicates repeated IDs', () => {
      const report = getSquadSynergies(
        ['sunflower_svartalfheim', 'sunflower_svartalfheim', 'potatomine'],
        'svartalfheim',
      )

      expect(report.hasEconomy).toBe(true)
      expect(report.hasTank).toBe(true)
      expect(report.hasDPS).toBe(false)
      expect(report.coveredCount).toBe(2)
      expect(report.synergyScore).toBe(40)
    })

    it('counts KernelPult as DPS alone and adds CrowdControl when paired with dedicated DPS', () => {
      const kernelAlone = getSquadSynergies(['kernelpult'], 'svartalfheim')
      expect(kernelAlone.hasDPS).toBe(true)
      expect(kernelAlone.hasCrowdControl).toBe(false)

      const kernelWithEinherjar = getSquadSynergies(['kernelpult', 'einherjar'], 'svartalfheim')
      expect(kernelWithEinherjar.hasDPS).toBe(true)
      expect(kernelWithEinherjar.hasCrowdControl).toBe(true)
      expect(kernelWithEinherjar.hasFreezeCombo).toBe(false)
    })

    it('detects FlameBoost with PeaShooter and BurstAOE across Jalapeno and Chomper', () => {
      const flameAndJalapeno = getSquadSynergies(['torchwood', 'peashooter', 'jalapeno'])
      expect(flameAndJalapeno.hasFlameBoost).toBe(true)
      expect(flameAndJalapeno.hasBurstAOE).toBe(true)

      const torchwoodAlone = getSquadSynergies(['torchwood', 'chomper'])
      expect(torchwoodAlone.hasFlameBoost).toBe(false)
      expect(torchwoodAlone.hasBurstAOE).toBe(true)
    })
  })
})
