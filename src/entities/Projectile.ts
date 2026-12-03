import type { BattleContext } from '@/types'

import { Entity } from './Entity'

export type ProjectileInitArgs = [
  x: number,
  y: number,
  width: number,
  height: number,
  health: number,
  speed: number,
  damage: number,
  row: number,
]

export abstract class Projectile extends Entity {
  speed: number
  damage: number
  row: number

  constructor(...args: ProjectileInitArgs) {
    const [x, y, width, height, health, speed, damage, row] = args
    super(x, y, width, height, health)
    this.speed = speed
    this.damage = damage
    this.row = row
  }

  override update(deltaTime: number, game?: BattleContext): void {
    this.x += this.speed * (deltaTime / 1000)
    const maxX = game && typeof game.width === 'number' && game.width > 0 ? game.width + 60 : 2560
    if (this.x > maxX) {
      this.markedForDeletion = true
    }
  }
}
