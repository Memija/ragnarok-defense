import { getInfiniteResourcesForLevel, getNextUnlockedCity } from '@/config'
import { CITY_LEVELS } from '@/data'
import { SoundManager } from '@/engine/audio'
import type { Grid } from '@/engine/Grid'
import type { GameState } from '@/types'

import type { NextLevelCallback } from './types'
import { isDwarvenWaterwayCity } from './weather'

export interface GameInputHost {
  readonly width: number
  readonly height: number
  readonly realm: string
  readonly city?: string
  readonly level: number
  readonly grid: Grid
  readonly isPaused: boolean
  readonly gameState: GameState
  readonly selectedDefenders: string[]
  readonly sidebarUnitCardEls: HTMLElement[]
  readonly onPrepareNextLevel?: NextLevelCallback
  selectedUnit: string | null
  odinCommandTimer: number
  placeUnit(row: number, col: number, unitType: string): void
  restartBattle(): void
  startNextBattle(nextCity: string | undefined, nextLevel: number, defenders: string[]): void
}

export function handleBattleKeyDown(host: GameInputHost, e: KeyboardEvent): void {
  if (host.isPaused) {
    return
  }
  const activeEl = document.activeElement
  if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
    return
  }

  const key = e.key.toUpperCase()
  const unitCards = host.sidebarUnitCardEls.filter((el) => !el.classList.contains('shovel-card'))

  if (/^[1-9]$/.test(key)) {
    const idx = parseInt(key, 10) - 1
    if (idx < unitCards.length) {
      unitCards[idx].click()
    }
  } else if (key === '0') {
    if (unitCards.length >= 10) {
      unitCards[9].click()
    }
  } else if (key === 'D') {
    const shovelCard = host.sidebarUnitCardEls.find((el) => el.classList.contains('shovel-card'))
    if (shovelCard) {
      shovelCard.click()
    }
  } else if (key === 'ESCAPE') {
    for (let i = 0; i < host.sidebarUnitCardEls.length; i++) {
      host.sidebarUnitCardEls[i].classList.remove('selected')
    }
    host.selectedUnit = null
  }
}

export function handleBattleSidebarClick(host: GameInputHost, e: MouseEvent): void {
  if (host.isPaused) {
    return
  }
  const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('.unit-card')
  if (!card || card.classList.contains('unavailable')) {
    return
  }

  SoundManager.getInstance().playClick()
  if (card.classList.contains('selected')) {
    card.classList.remove('selected')
    host.selectedUnit = null
  } else {
    for (let i = 0; i < host.sidebarUnitCardEls.length; i++) {
      host.sidebarUnitCardEls[i].classList.remove('selected')
    }
    card.classList.add('selected')
    host.selectedUnit = card.dataset.unit || null
  }
}

function handleOverlayClick(host: GameInputHost, x: number, y: number): boolean {
  const cx = host.width / 2
  const cy = host.height / 2
  const inLeftBtn = x >= cx - 140 && x <= cx - 10 && y >= cy + 40 && y <= cy + 85
  if (inLeftBtn) {
    SoundManager.getInstance().playClick()
    const nextUnlockedCity =
      host.gameState === 'victory' && host.realm === 'svartalfheim' && host.city
        ? getNextUnlockedCity(host.city)
        : null
    if (nextUnlockedCity) {
      const nextLevel = CITY_LEVELS[nextUnlockedCity] || host.level + 1
      if (host.onPrepareNextLevel) {
        host.onPrepareNextLevel(host.realm, nextUnlockedCity, nextLevel, [
          ...host.selectedDefenders,
        ])
      } else {
        host.startNextBattle(nextUnlockedCity, nextLevel, host.selectedDefenders)
      }
      return true
    }
    host.restartBattle()
    return true
  }

  const inRightBtn = x >= cx + 10 && x <= cx + 140 && y >= cy + 40 && y <= cy + 85
  if (inRightBtn) {
    SoundManager.getInstance().playClick()
    const returnBtn = document.getElementById('return-menu-btn')
    if (returnBtn) {
      returnBtn.click()
    }
    return true
  }

  return false
}

export function handleBattleCanvasClick(host: GameInputHost, e: MouseEvent): void {
  if (host.isPaused && host.gameState === 'playing') {
    return
  }
  const x = e.offsetX
  const y = e.offsetY

  if (host.gameState === 'defeat' || host.gameState === 'victory') {
    if (handleOverlayClick(host, x, y)) {
      return
    }
  }

  const cell = host.grid.getCellFromCoordinates(x, y)
  if (cell && host.selectedUnit) {
    host.placeUnit(cell.row, cell.col, host.selectedUnit)
    return
  }

  if (
    !host.selectedUnit &&
    host.gameState === 'playing' &&
    isDwarvenWaterwayCity(host.realm, host.city)
  ) {
    const wallW = host.grid.startX
    const h = host.height
    const bastionLeft = Math.max(76, Math.round(wallW * 0.28))
    const bastionRight = wallW - 58
    const bastionW = Math.max(56, bastionRight - bastionLeft)
    const bastionCenterX = Math.round((bastionLeft + bastionRight) / 2)
    const embW = Math.min(76, bastionW)
    const balconyFloorY = Math.round(h * 0.28)
    const embTopY = Math.max(38, balconyFloorY - 85)
    if (
      x >= bastionCenterX - embW * 0.5 - 8 &&
      x <= bastionCenterX + embW * 0.5 + 8 &&
      y >= embTopY - 8 &&
      y <= balconyFloorY + 12
    ) {
      host.odinCommandTimer = 1350
      SoundManager.getInstance().playClick()
    }
  }
}

export function shouldClampInfiniteGrace(level: number, gameState: GameState): boolean {
  return gameState === 'playing' && getInfiniteResourcesForLevel(level)
}
