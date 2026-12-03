import type { Grid } from '@/engine/Grid'
import type { ParticleSystem } from '@/engine/ParticleSystem'
import type { Attacker } from '@/entities/Attacker'
import type { Defender } from '@/entities/Defender'
import type { Projectile } from '@/entities/Projectile'
import type { FloatingText, GameState } from '@/types'
import type { Valkyrie } from '@/units/defenders'

import type {
  BattleDebris,
  DyingEnemyVisual,
  IncomingLaneWarning,
  WaveKind,
  WeatherParticle,
} from '../types'
import { isDwarvenForgeCity, isDwarvenWaterwayCity } from '../weather'
import { drawForgeAtmosphere } from './atmosphere-forge'
import { type BgGradientCache, drawOtherRealmAtmosphere } from './atmosphere-realms'
import type { WaterwayAtmosRenderer } from './atmosphere-waterway'
import { drawBattleDebris } from './battle-debris'
import {
  drawDyingEnemies,
  drawFloatingTexts,
  drawStatusAilments,
  drawSummoningPreview,
  type SummoningPreviewCache,
} from './battle-fx'
import type { CastleCacheRenderer } from './castle-cache'
import { drawCastle } from './castle-live'
import { drawFimbulwinterFrost, drawIncomingLaneWarnings, drawWaveBanner } from './overlays-hud'
import { drawRealmEntranceIntro, drawVictoryDefeatOverlays } from './overlays-screens'
import type { GameSpriteCacheStore } from './sprite-caches'

export interface BattleRendererCaches {
  bgCache: BgGradientCache
  castleCache: CastleCacheRenderer
  waterwayAtmos: WaterwayAtmosRenderer
  sprites: GameSpriteCacheStore
  previewCache: SummoningPreviewCache
}

export interface BattleDrawState {
  width: number
  height: number
  realm: string
  city?: string
  isLightTheme: boolean
  grid: Grid
  shakeTimer: number
  shakeMagnitude: number
  lastTime: number
  weatherParticles: readonly WeatherParticle[]
  valkyries: readonly Valkyrie[]
  defenders: readonly Defender[]
  attackers: readonly Attacker[]
  dyingEnemies: readonly DyingEnemyVisual[]
  battleDebris: readonly BattleDebris[]
  projectiles: readonly Projectile[]
  particles: ParticleSystem
  floatingTexts: readonly FloatingText[]
  valkyrieAvailable: readonly boolean[]
  gameState: GameState
  odinCommandTimer: number
  waveBannerTimer: number
  waveBannerMaxTimer: number
  waveBannerKind: WaveKind
  waveBannerHeader: string
  waveBannerText: string
  realmEntranceTimer: number
  laneWarnings: readonly IncomingLaneWarning[]
  selectedUnit: string | null
  hoverCell: { row: number; col: number } | null
  mouseX: number
  mouseY: number
  currentWave: number
  zombiesKilled: number
}

export function drawBattleFrame(
  ctx: CanvasRenderingContext2D,
  s: BattleDrawState,
  caches: BattleRendererCaches,
  empowerment: number,
): void {
  const isLight = s.isLightTheme
  const waterway = isDwarvenWaterwayCity(s.realm, s.city)
  const forge = isDwarvenForgeCity(s.realm, s.city)

  if (s.shakeTimer > 0) {
    ctx.save()
    ctx.translate(
      (Math.random() - 0.5) * s.shakeMagnitude,
      (Math.random() - 0.5) * s.shakeMagnitude,
    )
  }

  if (s.shakeTimer > 0 || (!waterway && !forge)) {
    ctx.fillStyle = caches.bgCache.get(ctx, {
      width: s.width,
      height: s.height,
      realm: s.realm,
      city: s.city,
      isLight,
    })
    ctx.fillRect(0, 0, s.width, s.height)
  }

  if (waterway) {
    caches.waterwayAtmos.drawAtmosphere(ctx, {
      width: s.width,
      height: s.height,
      isLight,
      city: s.city,
      grid: s.grid,
      weatherParticles: s.weatherParticles,
      sprites: caches.sprites,
    })
  } else if (forge) {
    drawForgeAtmosphere(ctx, {
      width: s.width,
      height: s.height,
      gridX: s.grid.startX,
      time: performance.now() / 1000,
      isLight,
      weatherParticles: s.weatherParticles,
      sprites: caches.sprites,
    })
  } else {
    drawOtherRealmAtmosphere(ctx, {
      width: s.width,
      height: s.height,
      gridX: s.grid.startX,
      time: performance.now() / 1000,
      realm: s.realm,
      isLight,
      weatherParticles: s.weatherParticles,
      sprites: caches.sprites,
    })
  }

  s.grid.draw(ctx, isLight)
  if (waterway) {
    caches.waterwayAtmos.drawRightThreshold(ctx, {
      width: s.width,
      height: s.height,
      isLight,
      city: s.city,
      grid: s.grid,
      weatherParticles: s.weatherParticles,
      sprites: caches.sprites,
    })
  }
  drawCastle(ctx, {
    width: s.width,
    height: s.height,
    realm: s.realm,
    city: s.city,
    isLight,
    grid: s.grid,
    attackers: s.attackers,
    valkyrieAvailable: s.valkyrieAvailable,
    gameState: s.gameState,
    odinCommandTimer: s.odinCommandTimer,
    waveBannerTimer: s.waveBannerTimer,
    mouseX: s.mouseX,
    mouseY: s.mouseY,
    castleCache: caches.castleCache,
    sprites: caches.sprites,
  })

  for (let i = 0; i < s.valkyries.length; i++) {
    s.valkyries[i].draw(ctx)
  }
  for (let i = 0; i < s.defenders.length; i++) {
    s.defenders[i].draw(ctx)
  }
  drawDyingEnemies(ctx, s.dyingEnemies, caches.sprites)
  for (let i = 0; i < s.attackers.length; i++) {
    s.attackers[i].draw(ctx)
  }
  drawBattleDebris(ctx, s.battleDebris)
  drawStatusAilments(ctx, s.attackers)
  for (let i = 0; i < s.projectiles.length; i++) {
    s.projectiles[i].draw(ctx)
  }
  s.particles.draw(ctx)
  drawFimbulwinterFrost(ctx, {
    empowerment,
    width: s.width,
    height: s.height,
    lastTime: s.lastTime,
    sprites: caches.sprites,
  })
  drawSummoningPreview(ctx, {
    selectedUnit: s.selectedUnit,
    hoverCell: s.hoverCell,
    grid: s.grid,
    width: s.width,
    realm: s.realm,
    isLight,
    defenders: s.defenders,
    previewCache: caches.previewCache,
  })
  drawFloatingTexts(ctx, s.floatingTexts, caches.sprites, isLight)
  drawRealmEntranceIntro(ctx, {
    realmEntranceTimer: s.realmEntranceTimer,
    width: s.width,
    height: s.height,
    realm: s.realm,
    city: s.city,
  })
  drawIncomingLaneWarnings(ctx, {
    gameState: s.gameState,
    laneWarnings: s.laneWarnings,
    grid: s.grid,
    width: s.width,
  })
  drawWaveBanner(ctx, {
    waveBannerTimer: s.waveBannerTimer,
    waveBannerMaxTimer: s.waveBannerMaxTimer,
    waveBannerKind: s.waveBannerKind,
    waveBannerHeader: s.waveBannerHeader,
    waveBannerText: s.waveBannerText,
    width: s.width,
    grid: s.grid,
    isLight,
  })
  drawVictoryDefeatOverlays(ctx, {
    gameState: s.gameState,
    width: s.width,
    height: s.height,
    realm: s.realm,
    city: s.city,
    currentWave: s.currentWave,
    zombiesKilled: s.zombiesKilled,
  })

  if (s.shakeTimer > 0) {
    ctx.restore()
  }
}
