import { describe, expect, it, vi } from 'vitest'

import { setDifficultyLevel, setForeignUnitsMode, setInfiniteResourcesForLevel } from '@/config'
import { CANONICAL_WORLD_ORDER } from '@/data'
import { Game } from '@/engine/game'
import { SnowProjectile } from '@/entities'
import { mountAppDom } from '@/test/dom-fixture'
import {
  BasicZombie,
  BerserkerDraugr,
  BucketheadZombie,
  Butter,
  ConeheadZombie,
  DraugrJarl,
  FenrirRaider,
  FirePea,
  FlameDrake,
  JotunnFrostbreaker,
  Kernel,
  MagmaJuggernaut,
  Pea,
  ShieldwallDraugr,
  SmallTroll,
  Troll,
} from '@/units'

function createGameInstance(
  realm = 'svartalfheim',
  city?: string,
  defenders?: string[],
  level = 1,
): Game {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
  Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 1160 })
  Object.defineProperty(canvas, 'clientHeight', { configurable: true, value: 648 })
  const ctx = canvas.getContext('2d')!
  return new Game(canvas, ctx, realm, city, defenders, { level })
}

describe('Game battle engine & renderers', () => {
  it('places all defenders, handles shovel/jalapeno, simulates combat collisions, armor breaks, and enemy deaths', () => {
    mountAppDom()
    setForeignUnitsMode('allow')
    const allUnits = [
      'sunflower',
      'peashooter',
      'wallnut',
      'snowpea',
      'repeater',
      'potatomine',
      'torchwood',
      'chomper',
      'kernelpult',
      'cherrybomb',
      'einherjar',
      'jalapeno',
    ]

    const game = createGameInstance('svartalfheim', 'althjofs-wheel', allUnits, 3)
    game.sun = 5000
    game.start()

    // Place every defender across the grid
    let col = 0
    let row = 0
    for (const unitId of allUnits) {
      if (unitId === 'jalapeno') {
        continue
      }
      game.selectedUnit = unitId
      game.placeUnit(row, col, unitId)
      col++
      if (col >= 5) {
        col = 0
        row++
      }
    }
    expect(game.defenders.length).toBeGreaterThanOrEqual(10)

    // Spawn all enemy types and hit them with projectiles + melee + jalapeno + Valkyrie
    const enemies = [
      new BasicZombie(650, game.grid.getCellCenter(0, 5).y - 45, 0),
      new ConeheadZombie(700, game.grid.getCellCenter(0, 6).y - 45, 0),
      new BucketheadZombie(740, game.grid.getCellCenter(1, 6).y - 45, 1),
      new SmallTroll(720, game.grid.getCellCenter(1, 5).y - 45, 1),
      new Troll(760, game.grid.getCellCenter(2, 6).y - 45, 2),
      new FenrirRaider(680, game.grid.getCellCenter(2, 5).y - 45, 2),
      new BerserkerDraugr(710, game.grid.getCellCenter(3, 5).y - 45, 3),
      new ShieldwallDraugr(740, game.grid.getCellCenter(3, 6).y - 45, 3),
      new FlameDrake(750, game.grid.getCellCenter(4, 6).y - 45, 4),
      new JotunnFrostbreaker(790, game.grid.getCellCenter(4, 7).y - 45, 4),
      new DraugrJarl(810, game.grid.getCellCenter(0, 7).y - 45, 0),
      new MagmaJuggernaut(820, game.grid.getCellCenter(1, 7).y - 45, 1),
    ]
    game.attackers.push(...enemies)

    // Add every projectile type directly colliding with enemies
    const c0 = game.grid.getCellCenter(0, 5)
    game.projectiles.push(
      new Pea(655, c0.y, 0),
      new FirePea(705, c0.y, 0),
      new SnowProjectile(705, c0.y, 0),
      new Kernel(655, c0.y, 0),
      new Butter(705, c0.y, 0),
    )

    // Trigger armor breaks & kills across all visual kinds so death-effects & battle-debris run
    for (const enemy of enemies) {
      game.handleEnemyArmorBreak(enemy)
    }

    // Cast Jalapeno on row 0 (and test ordnance heat / scaling)
    game.selectedUnit = 'jalapeno'
    game.placeUnit(0, 4, 'jalapeno')

    // Test Shovel removal
    game.selectedUnit = 'shovel'
    game.placeUnit(0, 0, 'shovel')

    // Force an enemy to breach left edge to launch a Valkyrie
    const breacher = new BasicZombie(game.grid.startX - 40, game.grid.getCellCenter(2, 0).y - 45, 2)
    game.attackers.push(breacher)

    // Advance simulation frames (updates waves, ambient currency, particles, projectiles, death animations, debris)
    game.spawnGraceTimer = 50
    game.ambientCurrencyTimer = 9000
    for (let i = 0; i < 12; i++) {
      game.update(180)
      game.draw()
    }

    // Exercise input handlers: hover preview, click canvas, sidebar click, keyboard hotkeys
    const center = game.grid.getCellCenter(2, 3)
    game.selectedUnit = 'peashooter'
    game.handleMouseMove({ offsetX: center.x, offsetY: center.y } as MouseEvent)
    game.draw()
    game.handleCanvasClick({ offsetX: center.x, offsetY: center.y } as MouseEvent)
    game.handleMouseLeave()

    // Sidebar unit click + shovel click
    const unitCard = document.querySelector<HTMLElement>('#unit-sidebar .unit-card')
    unitCard?.click()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    // Theme, language, difficulty, infinite resource, resize, pause/resume handlers
    document.body.dataset.activeTheme = 'light'
    game.pause()
    game.handleThemeChange()
    setInfiniteResourcesForLevel(3, true)
    game.handleInfiniteResourcesSettingChange()
    setDifficultyLevel('extra_hard')
    game.handleDifficultySettingChange()
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: 'de' } }))
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: 'en' } }))
    game.resize(1000, 560)
    game.resume()

    // Wave banners across all wave kinds
    game.triggerWaveBanner('Scout Wave', 'standard')
    game.draw()
    game.triggerWaveBanner('Final Onslaught', 'final')
    game.draw()

    // Victory & Defeat overlay screens + click restart
    game.gameState = 'victory'
    game.draw()
    game.handleCanvasClick({ offsetX: game.width / 2, offsetY: game.height / 2 + 80 } as MouseEvent)

    game.gameState = 'defeat'
    game.draw()
    game.handleCanvasClick({ offsetX: game.width / 2, offsetY: game.height / 2 + 80 } as MouseEvent)

    // Start next battle & stop cleanup
    game.startNextBattle('andvaris-falls', 2, ['sunflower', 'peashooter', 'wallnut'])
    game.stop()
  })

  it('renders castle keeps, waterways, dwarf animations, and realm atmospheres in dark and light themes', () => {
    mountAppDom()
    setForeignUnitsMode('allow')

    // All Svartalfheim city variants (althjofs-wheel, andvaris-falls, sindris-forge)
    for (const city of ['althjofs-wheel', 'andvaris-falls', 'sindris-forge'] as const) {
      const game = createGameInstance('svartalfheim', city, ['sunflower', 'peashooter'], 2)
      document.body.dataset.activeTheme = 'dark'
      game.isLightTheme = false
      // Step time so waterway dwarf cycles through actions & atmospheres animate
      for (let i = 0; i < 6; i++) {
        game.update(1200)
        game.draw()
      }
      document.body.dataset.activeTheme = 'light'
      game.isLightTheme = true
      game.draw()
      game.stop()
    }

    // All other Nine Realms atmospheres & castle keeps (dark + light)
    for (const realm of CANONICAL_WORLD_ORDER) {
      if (realm === 'svartalfheim') {
        continue
      }
      const game = createGameInstance(realm, undefined, ['sunflower', 'peashooter'], 1)
      game.isLightTheme = false
      game.update(300)
      game.draw()
      game.isLightTheme = true
      game.draw()
      game.stop()
    }

    // Verify onPrepareNextLevel callback wiring
    const onPrepare = vi.fn()
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    const g2 = new Game(
      canvas,
      ctx,
      'svartalfheim',
      'althjofs-wheel',
      ['sunflower', 'peashooter'],
      {
        level: 1,
        onPrepareNextLevel: onPrepare,
      },
    )
    g2.gameState = 'victory'
    g2.draw()
    g2.stop()
  })
})
