import indexHtml from '../../index.html?raw'

const htmlPartials = import.meta.glob<string>('../templates/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const HTML_INCLUDE_RE = /<!--\s*@include\s+src\/templates\/([\w.-]+\.html)\s*-->/g

let cachedBodyHtml: string | null = null

/**
 * Extracts and caches the body markup from index.html (with HTML partials expanded
 * and inline scripts stripped) so DOM-driven UI and game tests execute against the
 * real application DOM structure.
 * @returns Sanitized inner HTML for document.body
 */
function getIndexBodyHtml(): string {
  if (cachedBodyHtml !== null) {
    return cachedBodyHtml
  }
  const expandedHtml = indexHtml.replace(HTML_INCLUDE_RE, (_match, fileName: string) => {
    const partial = htmlPartials[`../templates/${fileName}`]
    if (partial === undefined) {
      throw new Error(`Missing HTML partial for test fixture: src/templates/${fileName}`)
    }
    return partial
  })
  const bodyMatch = expandedHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i)
  const bodyContent = bodyMatch ? bodyMatch[1] : ''
  const sanitized = bodyContent.replace(/<script[\s\S]*?<\/script>/gi, '')
  cachedBodyHtml = sanitized
  return sanitized
}

/**
 * Mounts the real application DOM into document.body and configures deterministic
 * canvas/container layout bounds for jsdom tests.
 */
export function mountAppDom(): void {
  document.body.innerHTML = getIndexBodyHtml()
  document.body.dataset.theme = 'dark'
  document.body.dataset.activeTheme = 'dark'

  const sizedIds = ['main-menu', 'map-menu', 'game-container', 'app-layout']
  for (const id of sizedIds) {
    const el = document.getElementById(id)
    if (el) {
      Object.defineProperty(el, 'clientWidth', { configurable: true, value: 1280 })
      Object.defineProperty(el, 'clientHeight', { configurable: true, value: 720 })
      el.getBoundingClientRect = () =>
        ({
          x: 0,
          y: 0,
          top: 0,
          left: 0,
          right: 1280,
          bottom: 720,
          width: 1280,
          height: 720,
          toJSON: () => ({}),
        }) as DOMRect
    }
  }

  const canvasIds = ['menu-canvas', 'map-canvas', 'game-canvas']
  for (const id of canvasIds) {
    const canvas = document.getElementById(id) as HTMLCanvasElement | null
    if (canvas) {
      canvas.width = 1280
      canvas.height = 720
      canvas.getBoundingClientRect = () =>
        ({
          x: 0,
          y: 0,
          top: 0,
          left: 0,
          right: 1280,
          bottom: 720,
          width: 1280,
          height: 720,
          toJSON: () => ({}),
        }) as DOMRect
      if (canvas.parentElement) {
        Object.defineProperty(canvas.parentElement, 'clientWidth', {
          configurable: true,
          value: 1160,
        })
        Object.defineProperty(canvas.parentElement, 'clientHeight', {
          configurable: true,
          value: 648,
        })
        canvas.parentElement.getBoundingClientRect = () =>
          ({
            x: 0,
            y: 0,
            top: 0,
            left: 0,
            right: 1160,
            bottom: 648,
            width: 1160,
            height: 648,
            toJSON: () => ({}),
          }) as DOMRect
      }
    }
  }

  document.body.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 1280,
      bottom: 720,
      width: 1280,
      height: 720,
      toJSON: () => ({}),
    }) as DOMRect
}
