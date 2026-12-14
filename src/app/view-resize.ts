import { getEffectiveDpr } from '@/config'
import type { Game } from '@/engine/game'
import type { MainMenu } from '@/engine/main-menu'

import { type AppShellDom, sizeCanvasBacking } from './shell-helpers'

/**
 * Resizes whichever view canvas is currently visible (Main Menu, Tactical Map, or Active Battle)
 * using rounded DPR backing dimensions.
 * @param dom - Application shell DOM references
 * @param mainMenu - Yggdrasil MainMenu instance
 * @param game - Currently mounted battle Game instance, if any
 */
export function resizeVisibleViews(dom: AppShellDom, mainMenu: MainMenu, game: Game | null): void {
  const dpr = getEffectiveDpr()
  if (dom.mainMenuDiv && !dom.mainMenuDiv.classList.contains('hidden')) {
    const rect = dom.mainMenuDiv.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      const menuDpr = rect.width <= 520 ? 1 : Math.min(dpr, 1.5)
      sizeCanvasBacking(dom.menuCanvas, dom.menuCtx, {
        width: rect.width,
        height: rect.height,
        dpr: menuDpr,
        cssSize: 'px',
      })
      mainMenu.built = false
    }
  }
  if (dom.mapMenuDiv && !dom.mapMenuDiv.classList.contains('hidden')) {
    const rect = document.body.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      sizeCanvasBacking(dom.mapCanvas, dom.mapCtx, {
        width: rect.width,
        height: rect.height,
        dpr,
        cssSize: 'px',
      })
    }
  }
  if (
    game &&
    dom.gameContainer &&
    !dom.gameContainer.classList.contains('hidden') &&
    dom.canvas.parentElement
  ) {
    const parentW = dom.canvas.parentElement.clientWidth
    const parentH = dom.canvas.parentElement.clientHeight
    if (parentW > 0 && parentH > 0) {
      sizeCanvasBacking(dom.canvas, dom.ctx, {
        width: parentW,
        height: parentH,
        dpr,
        cssSize: 'full',
      })
      game.resize(parentW, parentH)
    }
  }
}
