import type { AlthjofMillLayout, WeatherParticle } from './types'

export function isDwarvenWaterwayCity(realm: string, city?: string): boolean {
  return realm === 'svartalfheim' && (city === 'althjofs-wheel' || city === 'andvaris-falls')
}

export function isDwarvenForgeCity(realm: string, city?: string): boolean {
  return realm === 'svartalfheim' && !isDwarvenWaterwayCity(realm, city)
}

export function getAlthjofMillLayout(w: number, h: number, gridX: number): AlthjofMillLayout {
  const spanW = Math.max(320, w - gridX)
  const wheelR = Math.max(82, Math.min(148, Math.min(h * 0.33, spanW * 0.19)))
  const wheelX = gridX + spanW * 0.56
  const wheelY = h * 0.49
  const pinionR = Math.round(wheelR * 0.34)
  const meshAng = -Math.PI * 0.76
  const pinionX = wheelX + Math.cos(meshAng) * (wheelR + pinionR - 6)
  const pinionY = wheelY + Math.sin(meshAng) * (wheelR + pinionR - 6)
  return { spanW, wheelR, wheelX, wheelY, pinionR, pinionX, pinionY }
}

export function getDwarvenWallRunes(city?: string): string[] {
  switch (city) {
    case 'ivaldis-workshop':
      return ['ᛁ', 'ᚹ', 'ᚨ', 'ᛚ', 'ᛞ', 'ᛁ', 'ᛊ', 'ᛟ', 'ᚱ']
    case 'jarnsmida-quarry':
      return ['ᛃ', 'ᚨ', 'ᚱ', 'ᚾ', 'ᛊ', 'ᛗ', 'ᛁ', 'ᛞ', 'ᚨ']
    case 'dvalins-depths':
      return ['ᛞ', 'ᚹ', 'ᚨ', 'ᛚ', 'ᛁ', 'ᚾ', 'ᛞ', 'ᛖ', 'ᛈ']
    case 'sindris-forge':
      return ['ᛊ', 'ᛁ', 'ᚾ', 'ᛞ', 'ᚱ', 'ᛁ', 'ᚠ', 'ᛟ', 'ᚱ']
    default:
      return ['ᚾ', 'ᛁ', 'ᛞ', 'ᚨ', 'ᚹ', 'ᛖ', 'ᛚ', 'ᛚ', 'ᛁ', 'ᚱ']
  }
}

export interface WeatherBounds {
  width: number
  height: number
  realm: string
  city?: string
}

export function setWeatherParticleProps(
  p: WeatherParticle,
  bounds: WeatherBounds,
  randomY = false,
): void {
  const { width: w, height: h, realm, city } = bounds

  if (realm === 'jotunheim' || realm === 'niflheim') {
    p.x = Math.random() * w
    p.y = randomY ? Math.random() * h : -10
    p.vx = -3.0 - Math.random() * 5.0
    p.vy = 1.5 + Math.random() * 3.5
    p.size = 1.5 + Math.random() * 3.8
    p.alpha = 0.4 + Math.random() * 0.55
    p.angle = Math.random() * Math.PI * 2
    p.vAngle = (Math.random() - 0.5) * 0.09
  } else if (realm === 'asgard') {
    p.x = Math.random() * w
    p.y = randomY ? Math.random() * h : h + 10
    p.vx = (Math.random() - 0.5) * 0.8
    p.vy = -0.6 - Math.random() * 1.2
    p.size = 2.0 + Math.random() * 3.0
    p.alpha = 0.3 + Math.random() * 0.5
    p.angle = Math.random() * Math.PI * 2
    p.vAngle = (Math.random() - 0.5) * 0.03
  } else if (realm === 'helheim') {
    p.x = Math.random() * w
    p.y = randomY ? Math.random() * h : h + 10
    p.vx = (Math.random() - 0.5) * 0.5
    p.vy = -0.5 - Math.random() * 1.5
    p.size = 1.5 + Math.random() * 2.5
    p.alpha = 0.2 + Math.random() * 0.4
    p.angle = Math.random() * Math.PI * 2
    p.vAngle = (Math.random() - 0.5) * 0.02
  } else if (isDwarvenWaterwayCity(realm, city)) {
    p.x = Math.random() * w
    p.y = randomY ? Math.random() * h : h + 10
    p.vx = (Math.random() - 0.5) * 1.8
    p.vy = -0.8 - Math.random() * 2.2
    p.size = 1.6 + Math.random() * 3.0
    p.alpha = 0.25 + Math.random() * 0.45
    p.angle = Math.random() * Math.PI * 2
    p.vAngle = (Math.random() - 0.5) * 0.04
  } else if (realm === 'muspelheim' || realm === 'svartalfheim') {
    p.x = Math.random() * w
    p.y = randomY ? Math.random() * h : h + 10
    p.vx = (Math.random() - 0.5) * 1.5
    p.vy = -1.2 - Math.random() * 3.5
    p.size = 1.8 + Math.random() * 3.2
    p.alpha = 0.4 + Math.random() * 0.5
    p.angle = Math.random() * Math.PI * 2
    p.vAngle = (Math.random() - 0.5) * 0.05
  } else if (realm === 'vanaheim' || realm === 'alfheim') {
    p.x = Math.random() * w
    p.y = randomY ? Math.random() * h : -10
    p.vx = 0.8 + Math.random() * 1.5
    p.vy = 0.8 + Math.random() * 1.5
    p.size = 2.5 + Math.random() * 4.0
    p.alpha = 0.4 + Math.random() * 0.5
    p.angle = Math.random() * Math.PI * 2
    p.vAngle = (Math.random() - 0.5) * 0.06
  } else {
    p.x = Math.random() * w
    p.y = randomY ? Math.random() * h : -10
    p.vx = 0.5 + Math.random() * 1.0
    p.vy = 0.6 + Math.random() * 1.0
    p.size = 1.5 + Math.random() * 2.5
    p.alpha = 0.3 + Math.random() * 0.4
    p.angle = Math.random() * Math.PI * 2
    p.vAngle = (Math.random() - 0.5) * 0.04
  }
}

export function createWeatherParticle(bounds: WeatherBounds, randomY = false): WeatherParticle {
  const p: WeatherParticle = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 0,
    alpha: 0,
    angle: 0,
    vAngle: 0,
  }
  setWeatherParticleProps(p, bounds, randomY)
  return p
}

export function initWeatherParticles(bounds: WeatherBounds): WeatherParticle[] {
  const particles: WeatherParticle[] = []
  const count = bounds.realm === 'jotunheim' ? 160 : 80
  for (let i = 0; i < count; i++) {
    particles.push(createWeatherParticle(bounds, true))
  }
  return particles
}

export function stepWeatherParticles(
  particles: WeatherParticle[],
  bounds: WeatherBounds,
  dtScale: number,
): void {
  const { width: w, height: h } = bounds
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    p.x += p.vx * dtScale
    p.y += p.vy * dtScale
    p.angle += p.vAngle * dtScale

    if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) {
      setWeatherParticleProps(p, bounds, false)
    }
  }
}
