import { getEffectiveDpr, INITIAL_UNLOCKED_CITY, isCityUnlocked } from '@/config'
import { SoundManager } from '@/engine/audio'
import type { Game } from '@/engine/game'
import { MainMenu } from '@/engine/main-menu'
import type { MapMenu } from '@/engine/map-menu'
import { detectLang, ensureLocaleLoaded, t } from '@/i18n'
import type { DefenderSelectionModal } from '@/ui'
import { initUI } from '@/ui'

import '@fontsource/cinzel/600.css'
import '@fontsource/cinzel/700.css'
import '@fontsource/cinzel/800.css'
import '@fontsource/cinzel/900.css'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/outfit/600.css'
import '@fontsource/outfit/700.css'
import './styles/index.less'

const REALM_HEADER_INFO: Record<string, { name: string; icon: string }> = {
  asgard: { name: 'Asgard', icon: '⚡' },
  alfheim: { name: 'Alfheim', icon: '✨' },
  vanaheim: { name: 'Vanaheim', icon: '🌿' },
  svartalfheim: { name: 'Svartalfheim', icon: '⚒️' },
  midgard: { name: 'Midgard', icon: '🌱' },
  jotunheim: { name: 'Jötunheim', icon: '❄️' },
  niflheim: { name: 'Niflheim', icon: '🌫️' },
  muspelheim: { name: 'Muspelheim', icon: '🔥' },
  helheim: { name: 'Helheim', icon: '💀' },
}

export function isKnownRootRoute(): boolean {
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/'
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
  return (
    currentPath === basePath || currentPath === `${basePath === '/' ? '' : basePath}/index.html`
  )
}

function redirectTo404(): void {
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/'
  const target404 = `${basePath === '/' ? '' : basePath}/404.html?from=${encodeURIComponent(
    window.location.pathname + window.location.search,
  )}`
  window.location.replace(target404)
}

function isAnyModalOpen(): boolean {
  const modalIds = ['settings-modal', 'defender-modal', 'foreign-worlds-modal']
  for (const id of modalIds) {
    const el = document.getElementById(id)
    if (el && !el.classList.contains('hidden')) {
      return true
    }
  }
  return false
}

function updateLaunchRealmHeader(realm: string, city?: string): void {
  const info = REALM_HEADER_INFO[realm] || REALM_HEADER_INFO.midgard
  const realmNameEl = document.getElementById('realm-name')
  const realmIconEl = document.getElementById('realm-icon')

  let displayName = info.name
  if (city) {
    const cityKey = `loc_${city.replace(/-/g, '_')}_name`
    const transCity = t(cityKey)
    const cityFormatted =
      transCity !== cityKey
        ? transCity
        : city.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    const worldKey = `world_${realm}`
    const transWorld = t(worldKey)
    const worldName = transWorld !== worldKey ? transWorld : info.name
    displayName = `${worldName} - ${cityFormatted}`
  }

  if (realmNameEl) {
    realmNameEl.textContent = displayName
  }
  if (realmIconEl) {
    realmIconEl.textContent = info.icon
  }
}

export async function bootstrapApp(): Promise<void> {
  if (!isKnownRootRoute()) {
    redirectTo404()
    return
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null
  const ctx = canvas?.getContext('2d') ?? null
  const menuCanvas = document.getElementById('menu-canvas') as HTMLCanvasElement | null
  const menuCtx = menuCanvas?.getContext('2d') ?? null
  const mapCanvas = document.getElementById('map-canvas') as HTMLCanvasElement | null
  const mapCtx = mapCanvas?.getContext('2d') ?? null

  if (
    !canvas ||
    !ctx ||
    !canvas.parentElement ||
    !menuCanvas ||
    !menuCtx ||
    !mapCanvas ||
    !mapCtx
  ) {
    return
  }

  let mapMenuPromise: Promise<typeof import('@/engine/map-menu')> | null = null
  const loadMapMenuModule = () => (mapMenuPromise ??= import('@/engine/map-menu'))

  let utilsPromise: Promise<typeof import('@/utils')> | null = null
  const loadUtilsModule = () => (utilsPromise ??= import('@/utils'))

  let dataPromise: Promise<typeof import('@/data')> | null = null
  const loadDataModule = () => (dataPromise ??= import('@/data'))

  let gamePromise: Promise<typeof import('@/engine/game')> | null = null
  const loadGameModule = () => (gamePromise ??= import('@/engine/game'))

  let defenderModalPromise: Promise<DefenderSelectionModal> | null = null
  const getDefenderModal = () =>
    (defenderModalPromise ??= import('@/ui/defender-selection').then(
      ({ DefenderSelectionModal: ModalClass }) => {
        const modalInstance = new ModalClass()
        window.__defenderSelectionModal = modalInstance
        return modalInstance
      },
    ))

  const initialLang = detectLang()
  if (initialLang !== 'en') {
    await ensureLocaleLoaded(initialLang)
  }

  initUI()

  const layout = document.getElementById('app-layout')
  if (layout) {
    layout.style.opacity = '1'
  }

  const mainMenuDiv = document.getElementById('main-menu')
  const mapMenuDiv = document.getElementById('map-menu')
  const gameContainer = document.getElementById('game-container')
  const returnBtn = document.getElementById('return-menu-btn')
  const returnFromMapBtn = document.getElementById('return-from-map-btn')

  let game: Game | null = null
  let mapMenu: MapMenu | null = null
  let navSeq = 0
  let pausedByVisibility = false

  const isGameActivelyPlaying = () => Boolean(game && game.gameState === 'playing')

  const mainMenu = new MainMenu(menuCanvas, menuCtx, (realm: string) => {
    if (realm === 'svartalfheim') {
      void openRealmMap(realm)
    }
  })

  const resizeMenu = () => {
    const dpr = getEffectiveDpr()
    if (mainMenuDiv && !mainMenuDiv.classList.contains('hidden')) {
      const rect = mainMenuDiv.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const menuDpr = rect.width <= 520 ? 1 : Math.min(dpr, 1.5)
        menuCanvas.width = Math.round(rect.width * menuDpr)
        menuCanvas.height = Math.round(rect.height * menuDpr)
        menuCtx.setTransform(1, 0, 0, 1, 0, 0)
        menuCtx.scale(menuDpr, menuDpr)
        menuCanvas.style.width = `${rect.width}px`
        menuCanvas.style.height = `${rect.height}px`
        if (mainMenu) {
          mainMenu.built = false
        }
      }
    }
    if (mapMenuDiv && !mapMenuDiv.classList.contains('hidden')) {
      const rect = document.body.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        mapCanvas.width = rect.width * dpr
        mapCanvas.height = rect.height * dpr
        mapCtx.setTransform(1, 0, 0, 1, 0, 0)
        mapCtx.scale(dpr, dpr)
        mapCanvas.style.width = `${rect.width}px`
        mapCanvas.style.height = `${rect.height}px`
      }
    }
    if (
      game &&
      gameContainer &&
      !gameContainer.classList.contains('hidden') &&
      canvas.parentElement
    ) {
      const parentW = canvas.parentElement.clientWidth
      const parentH = canvas.parentElement.clientHeight
      canvas.width = parentW * dpr
      canvas.height = parentH * dpr
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.scale(dpr, dpr)
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      game.resize(parentW, parentH)
    }
  }

  const syncMenuPauseState = () => {
    const shouldPauseMenus = document.hidden || isAnyModalOpen()
    if (mainMenu && mainMenu.isActive) {
      if (shouldPauseMenus) {
        mainMenu.pause()
      } else {
        mainMenu.resume()
      }
    }
    if (mapMenu && mapMenu.isActive) {
      if (shouldPauseMenus) {
        mapMenu.pause()
      } else {
        mapMenu.resume()
      }
    }
  }

  const prepareNextLevel = async (
    nextRealm: string,
    nextCity: string | undefined,
    nextLevel: number,
    previousSquad: string[],
  ) => {
    if (!game || isGameActivelyPlaying()) {
      return
    }
    const defenderModal = await getDefenderModal()
    if (!game || isGameActivelyPlaying()) {
      return
    }
    const previousBodyClass = document.body.className
    document.body.className = nextCity
      ? `theme-${nextRealm} location-${nextCity}`
      : `theme-${nextRealm}`

    defenderModal.open({
      realm: nextRealm,
      city: nextCity,
      level: nextLevel,
      initialSelected: previousSquad,
      isMidGame: false,
      onConfirm: (chosen) => {
        if (game) {
          game.startNextBattle(nextCity, nextLevel, chosen)
        }
      },
      onCancel: () => {
        document.body.className = previousBodyClass
      },
    })
  }

  const launchGame = async (realm: string, city?: string, chosenDefenders?: string[]) => {
    if (realm !== 'svartalfheim') {
      return
    }
    const seq = ++navSeq
    const safeCity = city && isCityUnlocked(city) ? city : INITIAL_UNLOCKED_CITY

    const [{ Game: GameClass }, { CITY_LEVELS }, { getSavedLoadout }] = await Promise.all([
      loadGameModule(),
      loadDataModule(),
      loadUtilsModule(),
    ])
    if (seq !== navSeq) {
      return
    }

    if (mainMenuDiv && gameContainer) {
      document.body.className = `theme-${realm} location-${safeCity}`
      updateLaunchRealmHeader(realm, safeCity)

      mainMenu.stop()
      if (mapMenu) {
        mapMenu.stop()
      }

      mainMenuDiv.classList.add('hidden')
      mainMenuDiv.classList.remove('active')
      mapMenuDiv?.classList.add('hidden')
      gameContainer.classList.remove('hidden')

      const targetLevel = CITY_LEVELS[safeCity] || 1
      const squad =
        chosenDefenders && chosenDefenders.length > 0
          ? chosenDefenders
          : getSavedLoadout(targetLevel, realm)

      const dpr = getEffectiveDpr()
      const rect = canvas.parentElement?.getBoundingClientRect()
      const width = rect && rect.width > 0 ? rect.width : window.innerWidth - 120
      const height = rect && rect.height > 0 ? rect.height : window.innerHeight - 72

      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.scale(dpr, dpr)
      canvas.style.width = '100%'
      canvas.style.height = '100%'

      if (game) {
        game.stop()
      }
      game = new GameClass(canvas, ctx, realm, safeCity, squad, {
        level: targetLevel,
        onPrepareNextLevel: (nr, nc, nl, ps) => {
          void prepareNextLevel(nr, nc, nl, ps)
        },
      })
      game.start()
    }
  }

  const promptDefenderSelection = async (realm?: string, city?: string) => {
    if (isGameActivelyPlaying()) {
      return
    }
    const activeRealm = 'svartalfheim'
    if (realm && realm !== 'svartalfheim') {
      return
    }
    const safeCity = city && isCityUnlocked(city) ? city : INITIAL_UNLOCKED_CITY

    const [defenderModal, { CITY_LEVELS }, { getSavedLoadout }] = await Promise.all([
      getDefenderModal(),
      loadDataModule(),
      loadUtilsModule(),
    ])
    if (isGameActivelyPlaying()) {
      return
    }

    const targetLevel = CITY_LEVELS[safeCity] || 1
    const initialSelected = getSavedLoadout(targetLevel, activeRealm)
    const previousBodyClass = document.body.className
    document.body.className = `theme-${activeRealm} location-${safeCity}`

    defenderModal.open({
      realm: activeRealm,
      city: safeCity,
      level: targetLevel,
      initialSelected,
      isMidGame: false,
      onConfirm: (chosen) => {
        void launchGame(activeRealm, safeCity, chosen)
      },
      onCancel: () => {
        document.body.className = previousBodyClass
      },
    })
  }

  const startGame = (realm: string, city?: string, chosenDefenders?: string[]) => {
    if (chosenDefenders && chosenDefenders.length > 0) {
      void launchGame(realm, city, chosenDefenders)
    } else {
      void promptDefenderSelection(realm, city)
    }
  }

  const returnToYggdrasil = () => {
    if (isGameActivelyPlaying()) {
      return
    }
    navSeq++
    if (game) {
      game.stop()
      game = null
    }
    if (mapMenu) {
      mapMenu.stop()
      mapMenu = null
    }
    document.body.className = ''
    mapMenuDiv?.classList.add('hidden')
    gameContainer?.classList.add('hidden')
    if (mainMenuDiv) {
      mainMenuDiv.classList.remove('hidden')
      mainMenuDiv.classList.add('active')
      resizeMenu()
      mainMenu.built = false
      mainMenu.start()
      syncMenuPauseState()
    }
  }

  const openRealmMap = async (realm: string) => {
    if (isGameActivelyPlaying()) {
      return
    }
    const seq = ++navSeq
    const { MapMenu: MapMenuClass } = await loadMapMenuModule()
    if (seq !== navSeq) {
      return
    }

    if (game) {
      game.stop()
      game = null
    }
    mainMenu.stop()
    if (mapMenu) {
      mapMenu.stop()
      mapMenu = null
    }
    if (mainMenuDiv) {
      mainMenuDiv.classList.add('hidden')
      mainMenuDiv.classList.remove('active')
    }
    gameContainer?.classList.add('hidden')
    mapMenuDiv?.classList.remove('hidden')
    resizeMenu()

    document.body.className = `theme-${realm}`
    mapMenu = new MapMenuClass(
      mapCanvas,
      mapCtx,
      realm,
      (city: string) => {
        startGame(realm, city)
      },
      () => {
        returnToYggdrasil()
      },
    )
    mapMenu.start()
    syncMenuPauseState()
  }

  window.addEventListener('resize', resizeMenu)
  resizeMenu()
  mainMenu.start()
  syncMenuPauseState()

  let hasWarmedChunks = false
  const warmChunksOnIntent = () => {
    if (hasWarmedChunks) {
      return
    }
    hasWarmedChunks = true
    SoundManager.getInstance().warmUp()
    const scheduleWarm = () => {
      void loadMapMenuModule().then(({ MapMenu: MapMenuClass }) => MapMenuClass.prewarmWorld())
      void loadDataModule()
      void getDefenderModal()
      void loadGameModule()
    }
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(scheduleWarm, { timeout: 2000 })
    } else {
      setTimeout(scheduleWarm, 300)
    }
  }
  window.addEventListener('pointerdown', warmChunksOnIntent, { once: true, passive: true })
  window.addEventListener('keydown', warmChunksOnIntent, { once: true, passive: true })

  if (returnFromMapBtn) {
    returnFromMapBtn.addEventListener('click', () => {
      if (isGameActivelyPlaying()) {
        return
      }
      window.__closeSettings?.()
      SoundManager.getInstance().playClick()
      returnToYggdrasil()
    })
  }

  const handleResume = () => {
    syncMenuPauseState()
    if (document.hidden) {
      return
    }
    if (game && game.gameState === 'playing') {
      if (pausedByVisibility || (!isAnyModalOpen() && game.isPaused)) {
        pausedByVisibility = false
        game.resume()
      }
    }
  }

  const handlePause = () => {
    syncMenuPauseState()
    if (game && !game.isPaused && game.gameState === 'playing') {
      pausedByVisibility = true
      game.pause()
    }
  }

  const handleReturnToMenu = () => {
    if (isGameActivelyPlaying()) {
      return
    }
    SoundManager.getInstance().playClick()
    pausedByVisibility = false
    const shouldReturnToRealmMap = Boolean(game && game.realm === 'svartalfheim' && game.city)
    const activeRealm = game?.realm || 'svartalfheim'

    if (game) {
      game.stop()
      game = null
    }

    if (shouldReturnToRealmMap) {
      void openRealmMap(activeRealm)
    } else {
      returnToYggdrasil()
    }
  }

  if (returnBtn) {
    returnBtn.addEventListener('click', handleReturnToMenu)
  }

  window.addEventListener('ragnarok-modal-visibility', syncMenuPauseState)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      handlePause()
    } else {
      handleResume()
    }
  })
  window.addEventListener('focus', handleResume)

  window.__startGame = startGame
  window.__launchGame = launchGame
  window.__promptDefenderSelection = promptDefenderSelection
  window.__getGame = () => game
  window.__openRealmMap = openRealmMap
  window.__returnToYggdrasil = returnToYggdrasil
}

if (typeof window !== 'undefined' && !import.meta.env.VITEST) {
  void bootstrapApp()
}
