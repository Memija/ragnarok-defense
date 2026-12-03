import type { WeatherParticle } from '../types'
import { isDwarvenForgeCity, isDwarvenWaterwayCity } from '../weather'
import type { GameSpriteCacheStore } from './sprite-caches'
import { MOTE_SPRITE_LOGICAL } from './sprite-caches'

export interface RealmAtmosOpts {
  width: number
  height: number
  gridX: number
  time: number
  realm: string
  isLight: boolean
  weatherParticles: readonly WeatherParticle[]
  sprites: GameSpriteCacheStore
}

export function drawOtherRealmAtmosphere(
  ctx: CanvasRenderingContext2D,
  opts: RealmAtmosOpts,
): void {
  const { width: w, height: h, gridX, time, realm, isLight, weatherParticles, sprites } = opts

  if (realm === 'jotunheim') {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let a = 0; a < 3; a++) {
      const aGrad = ctx.createLinearGradient(gridX, 0, w, h * 0.5)
      const aAlpha = 0.18 + Math.sin(time * 0.6 + a * 1.8) * 0.08
      aGrad.addColorStop(0, `rgba(0, 229, 255, ${aAlpha})`)
      aGrad.addColorStop(0.5, `rgba(105, 240, 174, ${aAlpha * 0.8})`)
      aGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = aGrad
      ctx.beginPath()
      ctx.moveTo(gridX, 0)
      for (let x = gridX; x <= w; x += 30) {
        const waveY =
          h * 0.15 +
          Math.sin(time * 1.2 + x * 0.008 + a) * 45 +
          Math.cos(time * 0.8 + x * 0.015) * 20
        ctx.lineTo(x, waveY)
      }
      ctx.lineTo(w, 0)
      ctx.closePath()
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'

    ctx.fillStyle = isLight ? '#bfdbfe' : '#081829'
    ctx.beginPath()
    ctx.moveTo(gridX, h)
    ctx.lineTo(gridX + 50, h * 0.4)
    ctx.lineTo(gridX + 170, h * 0.65)
    ctx.lineTo(gridX + 310, h * 0.28)
    ctx.lineTo(gridX + 470, h * 0.55)
    ctx.lineTo(gridX + 600, h * 0.2)
    ctx.lineTo(w, h * 0.45)
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = isLight ? '#93c5fd' : '#10273f'
    ctx.beginPath()
    ctx.moveTo(gridX, h)
    ctx.lineTo(gridX + 110, h * 0.48)
    ctx.lineTo(gridX + 230, h * 0.72)
    ctx.lineTo(gridX + 390, h * 0.38)
    ctx.lineTo(gridX + 540, h * 0.65)
    ctx.lineTo(w, h * 0.42)
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = 'rgba(224, 247, 250, 0.75)'
    ctx.beginPath()
    ctx.moveTo(gridX + 390, h * 0.38)
    ctx.lineTo(gridX + 360, h * 0.5)
    ctx.lineTo(gridX + 420, h * 0.5)
    ctx.closePath()
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(gridX + 110, h * 0.48)
    ctx.lineTo(gridX + 90, h * 0.56)
    ctx.lineTo(gridX + 130, h * 0.56)
    ctx.closePath()
    ctx.fill()

    for (let i = 0; i < 3; i++) {
      const fogX = gridX + ((time * 35 + i * 260) % (w - gridX))
      const fogY = h * (0.35 + i * 0.22)
      const fGrad = ctx.createRadialGradient(fogX, fogY, 0, fogX, fogY, 200)
      fGrad.addColorStop(0, 'rgba(178, 235, 242, 0.16)')
      fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = fGrad
      ctx.fillRect(fogX - 200, fogY - 100, 400, 200)
    }

    const snowSprite = sprites.getMoteSprite(
      isLight ? '#0284c7' : '#e1f5fe',
      isLight ? '#38bdf8' : '#00e5ff',
      5,
      true,
    )
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    for (let i = 0; i < weatherParticles.length; i++) {
      const p = weatherParticles[i]
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.globalAlpha = isLight ? p.alpha * 0.7 : p.alpha
      const drawSz = MOTE_SPRITE_LOGICAL * (p.size / 4)
      ctx.drawImage(snowSprite, -drawSz * 0.5, -drawSz * 0.5, drawSz, drawSz)
      ctx.restore()
    }
    ctx.restore()
  } else if (realm === 'asgard') {
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    for (let i = 0; i < 5; i++) {
      const shaftX = 380 + i * 130 + Math.sin(time * 0.4 + i) * 25
      const sg = ctx.createLinearGradient(shaftX, 0, shaftX, h)
      sg.addColorStop(0, isLight ? 'rgba(245, 158, 11, 0.14)' : 'rgba(255, 235, 180, 0.18)')
      sg.addColorStop(0.6, isLight ? 'rgba(251, 191, 36, 0.05)' : 'rgba(255, 213, 79, 0.06)')
      sg.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = sg
      ctx.fillRect(shaftX - 40, 0, 80, h)
    }
    const asgardSprite = sprites.getMoteSprite(
      isLight ? '#d97706' : '#ffe082',
      isLight ? '#f59e0b' : '#ffd54f',
      8,
    )
    for (let i = 0; i < weatherParticles.length; i++) {
      const p = weatherParticles[i]
      ctx.globalAlpha = isLight ? p.alpha * 0.8 : p.alpha
      const drawSz = MOTE_SPRITE_LOGICAL * (p.size / 4)
      ctx.drawImage(asgardSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
    }
    ctx.restore()
  } else if (realm === 'helheim') {
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    const helSprite = sprites.getMoteSprite(
      isLight ? '#64748b' : '#90a4ae',
      isLight ? '#475569' : '#607d8b',
      8,
    )
    for (let i = 0; i < weatherParticles.length; i++) {
      const p = weatherParticles[i]
      ctx.globalAlpha = isLight ? p.alpha * 0.75 : p.alpha
      const drawSz = MOTE_SPRITE_LOGICAL * (p.size / 4)
      ctx.drawImage(helSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
    }
    ctx.restore()
  } else if (realm === 'muspelheim' || realm === 'svartalfheim') {
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    const fill =
      realm === 'svartalfheim' ? (isLight ? '#d97706' : '#ffb300') : isLight ? '#dc2626' : '#ff7043'
    const shadow =
      realm === 'svartalfheim' ? (isLight ? '#d97706' : '#ff8f00') : isLight ? '#dc2626' : '#ff5722'
    const sparkSprite = sprites.getMoteSprite(fill, shadow, 10)
    for (let i = 0; i < weatherParticles.length; i++) {
      const p = weatherParticles[i]
      ctx.globalAlpha = isLight ? p.alpha * 0.85 : p.alpha
      const drawSz = MOTE_SPRITE_LOGICAL * (p.size / 4)
      ctx.drawImage(sparkSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
    }
    ctx.restore()
  } else if (realm === 'vanaheim' || realm === 'alfheim') {
    ctx.save()
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
    const fill =
      realm === 'alfheim' ? (isLight ? '#db2777' : '#ff80ab') : isLight ? '#16a34a' : '#81c784'
    const shadow =
      realm === 'alfheim' ? (isLight ? '#ec4899' : '#ff4081') : isLight ? '#22c55e' : '#66bb6a'
    const sporeSprite = sprites.getMoteSprite(fill, shadow, 8)
    for (let i = 0; i < weatherParticles.length; i++) {
      const p = weatherParticles[i]
      ctx.globalAlpha = isLight ? p.alpha * 0.8 : p.alpha
      const drawSz = MOTE_SPRITE_LOGICAL * (p.size / 4)
      ctx.drawImage(sporeSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz)
    }
    ctx.restore()
  }
}

export class BgGradientCache {
  private cached: CanvasGradient | null = null
  private width = 0
  private height = 0
  private realm = ''
  private city?: string
  private theme = ''

  clear(): void {
    this.cached = null
  }

  get(
    ctx: CanvasRenderingContext2D,
    opts: { width: number; height: number; realm: string; city?: string; isLight: boolean },
  ): CanvasGradient {
    const currentTheme = opts.isLight ? 'light' : 'dark'
    if (
      this.cached &&
      this.theme === currentTheme &&
      this.width === opts.width &&
      this.height === opts.height &&
      this.realm === opts.realm &&
      this.city === opts.city
    ) {
      return this.cached
    }

    const bgGradient = ctx.createRadialGradient(
      opts.width / 2,
      opts.height / 2,
      0,
      opts.width / 2,
      opts.height / 2,
      opts.width,
    )
    const waterway = isDwarvenWaterwayCity(opts.realm, opts.city)
    const forge = isDwarvenForgeCity(opts.realm, opts.city)

    if (opts.isLight) {
      if (opts.realm === 'asgard') {
        bgGradient.addColorStop(0, '#fef9c3')
        bgGradient.addColorStop(1, '#fde68a')
      } else if (opts.realm === 'helheim') {
        bgGradient.addColorStop(0, '#f1f5f9')
        bgGradient.addColorStop(1, '#cbd5e1')
      } else if (opts.realm === 'vanaheim') {
        bgGradient.addColorStop(0, '#ecfdf5')
        bgGradient.addColorStop(1, '#a7f3d0')
      } else if (opts.realm === 'jotunheim') {
        bgGradient.addColorStop(0, '#f0f9ff')
        bgGradient.addColorStop(1, '#bae6fd')
      } else if (waterway) {
        if (opts.city === 'andvaris-falls') {
          bgGradient.addColorStop(0, '#f0f9ff')
          bgGradient.addColorStop(0.5, '#e0f2fe')
          bgGradient.addColorStop(1, '#bae6fd')
        } else {
          bgGradient.addColorStop(0, '#f0fdfa')
          bgGradient.addColorStop(0.5, '#ccfbf1')
          bgGradient.addColorStop(1, '#99f6e4')
        }
      } else if (forge) {
        bgGradient.addColorStop(0, '#fffbeb')
        bgGradient.addColorStop(0.6, '#fef3c7')
        bgGradient.addColorStop(1, '#fde68a')
      } else if (opts.realm === 'muspelheim') {
        bgGradient.addColorStop(0, '#fff7ed')
        bgGradient.addColorStop(1, '#fed7aa')
      } else {
        bgGradient.addColorStop(0, '#f8fafc')
        bgGradient.addColorStop(1, '#e2e8f0')
      }
    } else {
      if (opts.realm === 'asgard') {
        bgGradient.addColorStop(0, '#2e2410')
        bgGradient.addColorStop(1, '#0e0b04')
      } else if (opts.realm === 'helheim') {
        bgGradient.addColorStop(0, '#192730')
        bgGradient.addColorStop(1, '#05080a')
      } else if (opts.realm === 'vanaheim') {
        bgGradient.addColorStop(0, '#152d1d')
        bgGradient.addColorStop(1, '#051108')
      } else if (opts.realm === 'jotunheim') {
        bgGradient.addColorStop(0, '#0c2338')
        bgGradient.addColorStop(1, '#030b13')
      } else if (waterway) {
        bgGradient.addColorStop(0, '#0d191d')
        bgGradient.addColorStop(0.5, '#081013')
        bgGradient.addColorStop(1, '#030608')
      } else if (forge) {
        bgGradient.addColorStop(0, '#1a2218')
        bgGradient.addColorStop(0.6, '#101610')
        bgGradient.addColorStop(1, '#070c07')
      } else {
        bgGradient.addColorStop(0, '#1b2838')
        bgGradient.addColorStop(1, '#0b131c')
      }
    }

    this.cached = bgGradient
    this.width = opts.width
    this.height = opts.height
    this.realm = opts.realm
    this.city = opts.city
    this.theme = currentTheme
    return bgGradient
  }
}
