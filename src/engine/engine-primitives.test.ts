import { describe, expect, it } from 'vitest'

import { CANONICAL_WORLD_ORDER } from '@/data'
import { SoundManager } from '@/engine/audio'
import { EntitySpriteCache } from '@/engine/EntitySpriteCache'
import { Grid } from '@/engine/Grid'
import { Particle, ParticleSystem } from '@/engine/ParticleSystem'

describe('engine primitives (Audio, Grid, ParticleSystem, EntitySpriteCache)', () => {
  it('synthesizes all SoundManager UI, horn, and combat SFX and persists audio settings', () => {
    const sm = SoundManager.getInstance()
    expect(SoundManager.getInstance()).toBe(sm)

    sm.warmUp()
    sm.resumeContext()
    sm.setVolume(0.55)
    expect(sm.volume).toBeCloseTo(0.55)
    expect(localStorage.getItem('ragnarok_volume')).toBe('0.55')

    sm.playClick()
    sm.playLocked()
    sm.playSquirrelChirp()
    sm.playPlant()
    sm.playSun()
    sm.playScoutHorn()
    sm.playWave()
    sm.playVictory()
    sm.playDefeat()
    sm.playArmorBreak()
    sm.playBerserkRoar()
    sm.playExplosion()

    for (const shootType of ['pea', 'ice', 'fire', 'butter'] as const) {
      SoundManager.resetInstanceForTesting()
      SoundManager.getInstance().playShoot(shootType)
    }

    for (const attackStyle of ['blade', 'blunt', 'heavy', 'bite', 'fire_breath'] as const) {
      SoundManager.resetInstanceForTesting()
      SoundManager.getInstance().playEnemyAttack(attackStyle)
    }

    SoundManager.resetInstanceForTesting()
    SoundManager.getInstance().playHit()
    SoundManager.resetInstanceForTesting()
    SoundManager.getInstance().playArmorHit(false)
    SoundManager.resetInstanceForTesting()
    SoundManager.getInstance().playArmorHit(true)
    SoundManager.resetInstanceForTesting()
    SoundManager.getInstance().playEnemyDeath(false)
    SoundManager.resetInstanceForTesting()
    SoundManager.getInstance().playEnemyDeath(true)

    // Mute persistence & reload
    const sm2 = SoundManager.getInstance()
    expect(sm2.toggleMute()).toBe(true)
    expect(sm2.isMuted).toBe(true)
    sm2.playClick()
    expect(sm2.toggleMute()).toBe(false)
    sm2.setVolume(0.75, true)

    // Re-instantiate reading persisted settings
    localStorage.setItem('ragnarok_muted', 'true')
    localStorage.setItem('ragnarok_volume', '0.4')
    SoundManager.resetInstanceForTesting()
    const reloaded = SoundManager.getInstance()
    expect(reloaded.isMuted).toBe(true)
    expect(reloaded.volume).toBeCloseTo(0.4)
  })

  it('renders Grid across all realms, Svartalfheim waterway cities, and dark/light themes', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!

    for (const city of ['althjofs-wheel', 'andvaris-falls', 'sindris-forge'] as const) {
      const grid = new Grid(1200, 600, 'svartalfheim', city)
      grid.draw(ctx, false)
      grid.draw(ctx, true)
      grid.invalidateCache()
      grid.draw(ctx, false)

      const center = grid.getCellCenter(2, 4)
      expect(grid.getCellFromCoordinates(center.x, center.y)).toEqual({ row: 2, col: 4 })
      expect(grid.getCellFromCoordinates(0, 0)).toBeNull()
      expect(grid.getCellFromCoordinates(5000, 5000)).toBeNull()
    }

    for (const realm of CANONICAL_WORLD_ORDER) {
      const grid = new Grid(1000, 500, realm)
      grid.draw(ctx, false)
      grid.draw(ctx, true)
    }
  })

  it('emits, pools, updates, draws, and clears particles', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!

    const single = new Particle(10, 20, '#ff0000', 2, -1, 4, 200, 0.1)
    single.update(50)
    single.draw(ctx)
    expect(single.life).toBe(150)

    const ps = new ParticleSystem()
    ps.draw(ctx) // empty fast-path
    ps.emitExplosion(200, 200)
    expect(ps.particles.length).toBe(90)
    ps.update(100)
    ps.draw(ctx)

    // Expire all particles into pool and reuse pooled particles
    ps.update(1000)
    expect(ps.particles.length).toBe(0)
    ps.emit(50, 50, '#00ff00', 20, 4, 3, 150)
    expect(ps.particles.length).toBe(20)
    ps.clear()
    expect(ps.particles.length).toBe(0)
  })

  it('caches base sprites, frost overlays, flash highlights, and evicts cleanly', () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!

    let bakeCalls = 0
    const req = {
      key: 'test-sprite-unit',
      x: 100,
      y: 100,
      width: 60,
      height: 80,
      bounds: { padLeft: 10, padRight: 10, padTop: 10, padBottom: 10 },
      frameCount: 4,
      frameIndex: 0,
      isSlowed: false,
      flashAlpha: 0,
      bakeFn: (c: CanvasRenderingContext2D) => {
        bakeCalls++
        c.fillRect(100, 100, 60, 80)
      },
    }

    expect(EntitySpriteCache.drawCached(ctx, req)).toBe(true)
    expect(EntitySpriteCache.drawCached(ctx, req)).toBe(true)
    expect(bakeCalls).toBe(1)

    // Slowed frost sheet + hit flash overlay + negative frame index wrapping
    expect(
      EntitySpriteCache.drawCached(ctx, {
        ...req,
        frameIndex: -1,
        isSlowed: true,
        flashAlpha: 0.5,
      }),
    ).toBe(true)

    EntitySpriteCache.clear()
  })
})
