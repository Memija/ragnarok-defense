import { detectLang, ensureLocaleLoaded } from '@/i18n'
import { initUI } from '@/ui'

import { AppController } from './app/AppController'
import { createAppChunkLoaders } from './app/chunk-loaders'
import {
  isKnownRootRoute,
  queryAppShellDom,
  redirectTo404,
  runAsyncAction,
} from './app/shell-helpers'

import '@fontsource/cinzel/600.css'
import '@fontsource/cinzel/700.css'
import '@fontsource/cinzel/800.css'
import '@fontsource/cinzel/900.css'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/outfit/600.css'
import '@fontsource/outfit/700.css'
import './styles/index.less'

export { isKnownRootRoute }

let activeController: AppController | null = null

/**
 * Bootstraps the Ragnarök Defense application shell: guards unknown routes,
 * loads the initial locale bundle, initializes settings UI, and starts `AppController`.
 * @returns An idempotent teardown callback, or `null` when skipped due to an unknown route
 * or missing shell canvases.
 */
export async function bootstrapApp(): Promise<(() => void) | null> {
  if (!isKnownRootRoute()) {
    redirectTo404()
    return null
  }

  const dom = queryAppShellDom()
  if (!dom) {
    return null
  }

  const loaders = createAppChunkLoaders()
  const initialLang = detectLang()
  if (initialLang !== 'en') {
    try {
      await ensureLocaleLoaded(initialLang)
    } catch (err: unknown) {
      console.warn(`Failed to load locale "${initialLang}", falling back to English:`, err)
    }
  }

  activeController?.dispose()
  activeController = null

  initUI()
  if (dom.layout) {
    dom.layout.style.opacity = '1'
  }

  const controller = new AppController(dom, loaders)
  activeController = controller
  controller.start()

  return () => {
    controller.dispose()
    if (activeController === controller) {
      activeController = null
    }
  }
}

if (typeof window !== 'undefined' && !import.meta.env.VITEST) {
  runAsyncAction(bootstrapApp(), 'bootstrap Ragnarök Defense')
}
