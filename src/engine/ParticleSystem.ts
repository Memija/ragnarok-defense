export type ParticleInitArgs = [
  x: number,
  y: number,
  color: string,
  speedX: number,
  speedY: number,
  size: number,
  life: number,
  gravity?: number,
]

export type ParticleEmitArgs = [
  x: number,
  y: number,
  color: string,
  count: number,
  speed: number,
  size: number,
  life: number,
  gravity?: number,
]

export class Particle {
  x = 0
  y = 0
  vx = 0
  vy = 0
  life = 0
  maxLife = 0
  color = '#ffffff'
  size = 1
  gravity = 0.05

  constructor(...args: ParticleInitArgs) {
    this.reset(...args)
  }

  reset(...args: ParticleInitArgs): void {
    const [x, y, color, speedX, speedY, size, life, gravity = 0.05] = args
    this.x = x
    this.y = y
    this.vx = speedX
    this.vy = speedY
    this.color = color
    this.size = size
    this.life = life
    this.maxLife = life
    this.gravity = gravity
  }

  update(deltaTime: number): void {
    const timeScale = deltaTime / 16
    this.x += this.vx * timeScale
    this.vy += this.gravity * timeScale
    this.y += this.vy * timeScale
    this.life -= deltaTime
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.globalAlpha = Math.max(0, this.life / this.maxLife)
    ctx.fillStyle = this.color
    ctx.beginPath()
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
    ctx.fill()
  }
}

export class ParticleSystem {
  private static readonly MAX_PARTICLES = 600
  particles: Particle[] = []
  private pool: Particle[] = []

  emit(...args: ParticleEmitArgs): void {
    const [x, y, color, count, speed, size, life, gravity = 0.05] = args
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= ParticleSystem.MAX_PARTICLES) {
        break
      }
      const angle = Math.random() * Math.PI * 2
      const currentSpeed = Math.random() * speed
      const vx = Math.cos(angle) * currentSpeed
      const vy = Math.sin(angle) * currentSpeed
      const pSize = size + Math.random() * size

      const p = this.pool.pop()
      if (p) {
        p.reset(x, y, color, vx, vy, pSize, life, gravity)
        this.particles.push(p)
      } else {
        this.particles.push(new Particle(x, y, color, vx, vy, pSize, life, gravity))
      }
    }
  }

  emitExplosion(x: number, y: number): void {
    this.emit(x, y, '#ff5722', 40, 8, 5, 600, 0)
    this.emit(x, y, '#ffeb3b', 20, 10, 4, 400, 0)
    this.emit(x, y, '#757575', 30, 4, 8, 800, -0.01)
  }

  update(deltaTime: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.update(deltaTime)
      if (p.life <= 0) {
        if (this.pool.length < ParticleSystem.MAX_PARTICLES) {
          this.pool.push(p)
        }
        const last = this.particles.pop()
        if (i < this.particles.length && last) {
          this.particles[i] = last
        }
      }
    }
  }

  clear(): void {
    for (const p of this.particles) {
      if (this.pool.length < ParticleSystem.MAX_PARTICLES) {
        this.pool.push(p)
      }
    }
    this.particles.length = 0
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const len = this.particles.length
    if (len === 0) {
      return
    }
    let lastColor = ''
    const tau = Math.PI * 2
    for (let i = 0; i < len; i++) {
      const p = this.particles[i]
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
      if (p.color !== lastColor) {
        lastColor = p.color
        ctx.fillStyle = lastColor
      }
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, tau)
      ctx.fill()
    }
    ctx.globalAlpha = 1.0
  }
}
