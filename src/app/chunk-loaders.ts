import type { DefenderSelectionModal } from '@/ui'

import { createLazyLoader } from './shell-helpers'

export interface AppChunkLoaders {
  loadMapMenu: () => Promise<typeof import('@/engine/map-menu')>
  loadUtils: () => Promise<typeof import('@/utils')>
  loadData: () => Promise<typeof import('@/data')>
  loadGame: () => Promise<typeof import('@/engine/game')>
  getDefenderModal: () => Promise<DefenderSelectionModal>
}

/**
 * Creates memoized dynamic-import loaders for heavy application views and datasets.
 * Failed loads automatically clear their cache entry so subsequent attempts retry.
 * @returns Collection of lazy chunk loaders.
 */
export function createAppChunkLoaders(): AppChunkLoaders {
  return {
    loadMapMenu: createLazyLoader(() => import('@/engine/map-menu')),
    loadUtils: createLazyLoader(() => import('@/utils')),
    loadData: createLazyLoader(() => import('@/data')),
    loadGame: createLazyLoader(() => import('@/engine/game')),
    getDefenderModal: createLazyLoader<DefenderSelectionModal>(() =>
      import('@/ui/defender-selection').then(({ DefenderSelectionModal: ModalClass }) => {
        const modalInstance = new ModalClass()
        window.__defenderSelectionModal = modalInstance
        return modalInstance
      }),
    ),
  }
}

/**
 * Triggers non-blocking background prewarming of lazy application chunks and the 3D realm map.
 * @param loaders - Lazy chunk loader registry
 */
export function prewarmLazyChunks(loaders: AppChunkLoaders): void {
  const logFailure = (err: unknown): void => {
    console.warn('Background chunk prewarm failed:', err)
  }
  void loaders
    .loadMapMenu()
    .then(({ MapMenu: MapMenuClass }) => MapMenuClass.prewarmWorld())
    .catch(logFailure)
  void loaders.loadData().catch(logFailure)
  void loaders.getDefenderModal().catch(logFailure)
  void loaders.loadGame().catch(logFailure)
}
