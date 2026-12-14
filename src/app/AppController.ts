import { APP_CONFIG, getEffectiveDpr, INITIAL_UNLOCKED_CITY, isCityUnlocked } from '@/config'
import { SoundManager } from '@/engine/audio'
import type { Game } from '@/engine/game'
import { MainMenu } from '@/engine/main-menu'
import type { MapMenu } from '@/engine/map-menu'
import type { DefenderSelectionModal } from '@/ui'

import { type AppChunkLoaders, prewarmLazyChunks } from './chunk-loaders'
import {
  type AppShellDom,
  bindIntentChunkPrewarm,
  isAnyModalOpen,
  runAsyncAction,
  sizeCanvasBacking,
  syncPausableView,
} from './shell-helpers'
import { resizeVisibleViews } from './view-resize'

const PLAYABLE_REALM = APP_CONFIG.defaultRealm

function resolvePlayableCity(city?: string): string {
  return city && isCityUnlocked(city) ? city : INITIAL_UNLOCKED_CITY
}

function openThemedDefenderModal(
  defenderModal: DefenderSelectionModal,
  opts: {
    realm: string
    city?: string
    level: number
    initialSelected: string[]
    onConfirm: (chosen: string[]) => void
  },
): void {
  const previousBodyClass = document.body.className
  document.body.className = opts.city
    ? `theme-${opts.realm} location-${opts.city}`
    : `theme-${opts.realm}`

  defenderModal.open({
    realm: opts.realm,
    city: opts.city,
    level: opts.level,
    initialSelected: opts.initialSelected,
    isMidGame: false,
    onConfirm: opts.onConfirm,
    onCancel: () => {
      document.body.className = previousBodyClass
    },
  })
}

/**
 * Orchestrates view transitions across the Yggdrasil Main Menu, 3D Svartalfheim Tactical Map,
 * Defender Selection Modal, and Active Battle Canvas, along with global pause/visibility lifecycle.
 */
export class AppController {
  private readonly dom: AppShellDom
  private readonly loaders: AppChunkLoaders
  private readonly mainMenu: MainMenu
  private game: Game | null = null
  private mapMenu: MapMenu | null = null
  private navSeq = 0
  private pausedByVisibility = false
  private disposePrewarm: (() => void) | null = null
  private isDisposed = false

  constructor(dom: AppShellDom, loaders: AppChunkLoaders) {
    this.dom = dom
    this.loaders = loaders
    this.mainMenu = new MainMenu(dom.menuCanvas, dom.menuCtx, (realm: string) => {
      if (realm === PLAYABLE_REALM) {
        runAsyncAction(this.openRealmMap(realm), 'open realm map')
      }
    })
  }

  private isGameActivelyPlaying(): boolean {
    return Boolean(this.game && this.game.gameState === 'playing')
  }

  private stopGame(): void {
    if (this.game) {
      this.game.stop()
      this.game = null
    }
  }

  private stopMapMenu(): void {
    if (this.mapMenu) {
      this.mapMenu.stop()
      this.mapMenu = null
    }
  }

  private handleResize = (): void => {
    resizeVisibleViews(this.dom, this.mainMenu, this.game)
  }

  private syncMenuPauseState = (): void => {
    const shouldPauseMenus = document.hidden || isAnyModalOpen()
    syncPausableView(this.mainMenu, shouldPauseMenus)
    syncPausableView(this.mapMenu, shouldPauseMenus)
  }

  private handleReturnFromMap = (): void => {
    if (this.isGameActivelyPlaying()) {
      return
    }
    window.__closeSettings?.()
    SoundManager.getInstance().playClick()
    this.returnToYggdrasil()
  }

  private handleResume = (): void => {
    this.syncMenuPauseState()
    if (document.hidden || isAnyModalOpen()) {
      return
    }
    if (
      this.game &&
      this.game.gameState === 'playing' &&
      (this.pausedByVisibility || this.game.isPaused)
    ) {
      this.pausedByVisibility = false
      this.game.resume()
    }
  }

  private handlePause = (): void => {
    this.syncMenuPauseState()
    if (this.game && !this.game.isPaused && this.game.gameState === 'playing') {
      this.pausedByVisibility = true
      this.game.pause()
    }
  }

  private handleModalVisibility = (): void => {
    this.syncMenuPauseState()
    if (!document.hidden && !isAnyModalOpen()) {
      this.pausedByVisibility = false
    }
  }

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.handlePause()
    } else {
      this.handleResume()
    }
  }

  private handleReturnToMenu = (): void => {
    if (this.isGameActivelyPlaying()) {
      return
    }
    SoundManager.getInstance().playClick()
    this.pausedByVisibility = false
    const shouldReturnToRealmMap = Boolean(
      this.game && this.game.realm === PLAYABLE_REALM && this.game.city,
    )
    const activeRealm = this.game?.realm || PLAYABLE_REALM
    this.stopGame()

    if (shouldReturnToRealmMap) {
      runAsyncAction(this.openRealmMap(activeRealm), 'open realm map')
    } else {
      this.returnToYggdrasil()
    }
  }

  private prepareNextLevel = async (
    nextRealm: string,
    nextCity: string | undefined,
    nextLevel: number,
    previousSquad: string[],
  ): Promise<void> => {
    if (!this.game || this.isGameActivelyPlaying()) {
      return
    }
    const activeGame = this.game
    const seq = ++this.navSeq
    const defenderModal = await this.loaders.getDefenderModal()
    if (seq !== this.navSeq || this.game !== activeGame || this.isGameActivelyPlaying()) {
      return
    }

    openThemedDefenderModal(defenderModal, {
      realm: nextRealm,
      city: nextCity,
      level: nextLevel,
      initialSelected: previousSquad,
      onConfirm: (chosen) => {
        if (this.game === activeGame) {
          this.game.startNextBattle(nextCity, nextLevel, chosen)
        }
      },
    })
  }

  /**
   * Starts the Yggdrasil main menu, attaches global listeners, arms intent chunk prewarming,
   * and exposes the typed `window` navigation bridge.
   */
  public start(): void {
    window.addEventListener('resize', this.handleResize)
    this.handleResize()
    this.mainMenu.start()
    this.syncMenuPauseState()

    this.disposePrewarm = bindIntentChunkPrewarm({
      onWarmUp: () => {
        SoundManager.getInstance().warmUp()
      },
      onPrewarm: () => prewarmLazyChunks(this.loaders),
    })

    this.dom.returnFromMapBtn?.addEventListener('click', this.handleReturnFromMap)
    this.dom.returnBtn?.addEventListener('click', this.handleReturnToMenu)
    window.addEventListener('ragnarok-modal-visibility', this.handleModalVisibility)
    document.addEventListener('visibilitychange', this.handleVisibilityChange)
    window.addEventListener('focus', this.handleResume)

    window.__startGame = this.startGame
    window.__launchGame = this.launchGame
    window.__promptDefenderSelection = this.promptDefenderSelection
    window.__getGame = () => this.game
    window.__openRealmMap = this.openRealmMap
    window.__returnToYggdrasil = this.returnToYggdrasil
  }

  /**
   * Launches a battle directly for the playable realm and unlocked stronghold.
   * @param realm - Target realm ID
   * @param city - Optional stronghold slug (falls back to initial unlocked stronghold)
   * @param chosenDefenders - Optional pre-selected defender IDs
   */
  public launchGame = async (
    realm: string,
    city?: string,
    chosenDefenders?: string[],
  ): Promise<void> => {
    if (realm !== PLAYABLE_REALM) {
      return
    }
    const seq = ++this.navSeq
    const safeCity = resolvePlayableCity(city)

    const [{ Game: GameClass }, { CITY_LEVELS }, { getSavedLoadout }] = await Promise.all([
      this.loaders.loadGame(),
      this.loaders.loadData(),
      this.loaders.loadUtils(),
    ])
    if (seq !== this.navSeq || !this.dom.mainMenuDiv || !this.dom.gameContainer) {
      return
    }

    this.pausedByVisibility = false
    document.body.className = `theme-${realm} location-${safeCity}`

    this.mainMenu.stop()
    this.stopMapMenu()
    this.stopGame()

    this.dom.mainMenuDiv.classList.add('hidden')
    this.dom.mainMenuDiv.classList.remove('active')
    this.dom.mapMenuDiv?.classList.add('hidden')
    this.dom.gameContainer.classList.remove('hidden')

    const targetLevel = CITY_LEVELS[safeCity] || 1
    const squad =
      chosenDefenders && chosenDefenders.length > 0
        ? chosenDefenders
        : getSavedLoadout(targetLevel, realm)

    const dpr = getEffectiveDpr()
    const rect = this.dom.canvas.parentElement?.getBoundingClientRect()
    const width = rect && rect.width > 0 ? rect.width : Math.max(1, window.innerWidth - 120)
    const height = rect && rect.height > 0 ? rect.height : Math.max(1, window.innerHeight - 72)

    sizeCanvasBacking(this.dom.canvas, this.dom.ctx, { width, height, dpr, cssSize: 'full' })

    this.game = new GameClass(this.dom.canvas, this.dom.ctx, realm, safeCity, squad, {
      level: targetLevel,
      onPrepareNextLevel: (nr, nc, nl, ps) => {
        runAsyncAction(this.prepareNextLevel(nr, nc, nl, ps), 'prepare next level')
      },
    })
    this.game.start()
  }

  /**
   * Lazily opens the Defender Selection Modal for a playable stronghold before battle.
   * @param realm - Optional realm ID (must match the playable realm when provided)
   * @param city - Optional stronghold slug
   */
  public promptDefenderSelection = async (realm?: string, city?: string): Promise<void> => {
    if (this.isGameActivelyPlaying() || (realm && realm !== PLAYABLE_REALM)) {
      return
    }
    const seq = ++this.navSeq
    const safeCity = resolvePlayableCity(city)

    const [defenderModal, { CITY_LEVELS }, { getSavedLoadout }] = await Promise.all([
      this.loaders.getDefenderModal(),
      this.loaders.loadData(),
      this.loaders.loadUtils(),
    ])
    if (seq !== this.navSeq || this.isGameActivelyPlaying()) {
      return
    }

    const targetLevel = CITY_LEVELS[safeCity] || 1
    const initialSelected = getSavedLoadout(targetLevel, PLAYABLE_REALM)
    openThemedDefenderModal(defenderModal, {
      realm: PLAYABLE_REALM,
      city: safeCity,
      level: targetLevel,
      initialSelected,
      onConfirm: (chosen) => {
        runAsyncAction(this.launchGame(PLAYABLE_REALM, safeCity, chosen), 'launch battle')
      },
    })
  }

  /**
   * Starts a battle immediately when defenders are provided, or opens defender selection otherwise.
   * @param realm - Target realm ID
   * @param city - Optional stronghold slug
   * @param chosenDefenders - Optional pre-selected defender IDs
   */
  public startGame = (realm: string, city?: string, chosenDefenders?: string[]): void => {
    if (chosenDefenders && chosenDefenders.length > 0) {
      runAsyncAction(this.launchGame(realm, city, chosenDefenders), 'launch battle')
    } else {
      runAsyncAction(this.promptDefenderSelection(realm, city), 'open defender selection')
    }
  }

  /**
   * Transitions back to the Yggdrasil World Tree Main Menu when no battle is actively playing.
   */
  public returnToYggdrasil = (): void => {
    if (this.isGameActivelyPlaying()) {
      return
    }
    this.navSeq++
    this.pausedByVisibility = false
    this.stopGame()
    this.stopMapMenu()
    document.body.className = ''
    this.dom.mapMenuDiv?.classList.add('hidden')
    this.dom.gameContainer?.classList.add('hidden')
    if (this.dom.mainMenuDiv) {
      this.dom.mainMenuDiv.classList.remove('hidden')
      this.dom.mainMenuDiv.classList.add('active')
      this.handleResize()
      this.mainMenu.built = false
      this.mainMenu.start()
      this.syncMenuPauseState()
    }
  }

  /**
   * Lazily loads and mounts the 3D Tactical Realm Map view for the playable realm.
   * @param realm - Target realm ID
   */
  public openRealmMap = async (realm: string): Promise<void> => {
    if (realm !== PLAYABLE_REALM || this.isGameActivelyPlaying()) {
      return
    }
    const seq = ++this.navSeq
    const { MapMenu: MapMenuClass } = await this.loaders.loadMapMenu()
    if (seq !== this.navSeq || this.isGameActivelyPlaying()) {
      return
    }

    this.pausedByVisibility = false
    this.stopGame()
    this.mainMenu.stop()
    this.stopMapMenu()
    if (this.dom.mainMenuDiv) {
      this.dom.mainMenuDiv.classList.add('hidden')
      this.dom.mainMenuDiv.classList.remove('active')
    }
    this.dom.gameContainer?.classList.add('hidden')
    this.dom.mapMenuDiv?.classList.remove('hidden')
    this.handleResize()

    document.body.className = `theme-${realm}`
    this.mapMenu = new MapMenuClass(
      this.dom.mapCanvas,
      this.dom.mapCtx,
      realm,
      (city: string) => {
        this.startGame(realm, city)
      },
      () => {
        this.returnToYggdrasil()
      },
    )
    this.mapMenu.start()
    this.syncMenuPauseState()
  }

  /**
   * Idempotently stops all active views, cancels pending async transitions and prewarm timers,
   * and detaches all global shell listeners.
   */
  public dispose = (): void => {
    if (this.isDisposed) {
      return
    }
    this.isDisposed = true
    this.navSeq++
    this.pausedByVisibility = false
    this.disposePrewarm?.()
    this.disposePrewarm = null
    this.stopGame()
    this.stopMapMenu()
    this.mainMenu.stop()
    window.removeEventListener('resize', this.handleResize)
    window.removeEventListener('ragnarok-modal-visibility', this.handleModalVisibility)
    document.removeEventListener('visibilitychange', this.handleVisibilityChange)
    window.removeEventListener('focus', this.handleResume)
    this.dom.returnFromMapBtn?.removeEventListener('click', this.handleReturnFromMap)
    this.dom.returnBtn?.removeEventListener('click', this.handleReturnToMenu)
  }
}
