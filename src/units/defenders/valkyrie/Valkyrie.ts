import { Entity } from '@/entities/Entity'
import type { BattleContext } from '@/types'

import { drawCelestialValkyrie, drawForgeBolt, drawWaterwayRam } from './valkyrie-renderers'

export class Valkyrie extends Entity {
  speed = 850
  row: number
  realm: string
  city?: string

  constructor(x: number, y: number, row: number, realm = 'midgard', city?: string) {
    super(x, y, 75, 75, 1000000)
    this.row = row
    this.realm = realm
    this.city = city
  }

  private isDwarvenWaterway(): boolean {
    return (
      this.realm === 'svartalfheim' &&
      (this.city === 'althjofs-wheel' || this.city === 'andvaris-falls')
    )
  }

  override update(deltaTime: number, game?: BattleContext): void {
    super.update(deltaTime, game)

    this.x += this.speed * (deltaTime / 1000)

    if (this.isDwarvenWaterway()) {
      // Hydrodynamic canal wave bobbing & churning splash particles
      this.y += Math.sin(this.animTimer / 50) * 1.5
      if (game && Math.random() < 0.6) {
        game.particles.emit(this.x - 20, this.y + this.height / 2, '#2dd4bf', 4, 3, 2, 200)
        game.particles.emit(
          this.x - 35,
          this.y + this.height / 2 + (Math.random() - 0.5) * 16,
          '#e0f2fe',
          3,
          2,
          2,
          180,
        )
      }
    } else if (this.realm === 'svartalfheim') {
      // Fiery Dwarven forge siege bolt smoke & sparks
      this.y += Math.sin(this.animTimer / 70) * 1.0
      if (game && Math.random() < 0.5) {
        game.particles.emit(this.x - 15, this.y + this.height / 2, '#ff8c00', 4, 3, 2, 220)
      }
    } else {
      // Celestial Valkyrie divine flight
      this.y += Math.sin(this.animTimer / 100) * 2
      if (game && Math.random() < 0.4) {
        game.particles.emit(this.x, this.y + this.height / 2, '#fff59d', 5, 3, 2, 300)
      }
    }

    const maxX = game ? game.width + 60 : 2560
    if (this.x > maxX) {
      this.markedForDeletion = true
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.drawWithTransform(ctx, (c) => {
      const cx = this.x + this.width * 0.5
      const cy = this.y + this.height * 0.5
      const t = this.animTimer / 60

      if (this.isDwarvenWaterway()) {
        drawWaterwayRam(c, cx, cy, t)
      } else if (this.realm === 'svartalfheim') {
        drawForgeBolt(c, cx, cy)
      } else {
        drawCelestialValkyrie(c, cx, cy, t)
      }
    })
  }
}
