import type { ActiveGameHandle, DefenderSelectionModalHandle } from './game'

export interface ForeignWorldsModalHandle {
  isOpen(): boolean
  open(): void
  close(): void
}

declare global {
  interface Window {
    __openSettings?: (initialTab?: string) => void
    __closeSettings?: () => void
    __getGame?: () => ActiveGameHandle | null
    __defenderSelectionModal?: DefenderSelectionModalHandle | null
    __foreignWorldsModal?: ForeignWorldsModalHandle | null
    __foreignTroopsModal?: ForeignWorldsModalHandle | null
    __openForeignWorldsModal?: () => Promise<void>
    __openForeignTroopsModal?: () => Promise<void>
    __startGame?: (realm: string, city?: string, chosenDefenders?: string[]) => void
    __launchGame?: (realm: string, city?: string, chosenDefenders?: string[]) => Promise<void>
    __promptDefenderSelection?: (realm?: string, city?: string) => Promise<void>
    __openRealmMap?: (realm: string) => Promise<void>
    __returnToYggdrasil?: () => void
    webkitAudioContext?: typeof AudioContext
  }
}
