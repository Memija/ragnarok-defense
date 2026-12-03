import type { BattleContext } from '@/types'

import { Entity } from './Entity'

export type DefenderInitArgs = [
  x: number,
  y: number,
  width: number,
  height: number,
  health: number,
  cost: number,
  row: number,
  col: number,
]

export abstract class Defender extends Entity {
  cost: number
  row: number
  col: number

  constructor(...args: DefenderInitArgs) {
    const [x, y, width, height, health, cost, row, col] = args
    super(x, y, width, height, health)
    this.cost = cost
    this.row = row
    this.col = col
  }

  override update(deltaTime: number, game?: BattleContext): void {
    super.update(deltaTime, game)
  }
}
