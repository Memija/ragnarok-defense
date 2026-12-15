let svgInstanceCounter = 0
const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const HTML_ESCAPE_RE = /[&<>"']/g
const SCOPE_SVG_RE = /\bid="([^"]+)"|url\((['"]?)#([^)'"]+)\2\)|\b(xlink:href|href)="#([^"]+)"/g
const STRIP_UID_RE = /-u\d+$/

function withScopedUid(id: string, uid: number): string {
  return `${id.replace(STRIP_UID_RE, '')}-u${uid}`
}

/**
 * Escapes HTML special characters to prevent injection in template strings.
 * @param value - Raw string to escape
 * @returns Escaped HTML-safe string
 */
export function escapeHtml(value: string): string {
  return value.replace(HTML_ESCAPE_RE, (ch) => HTML_ESCAPE_MAP[ch])
}

/**
 * Ensures every inline SVG instance has globally unique `<defs>` IDs so hidden modals
 * (`display: none`) or repeated cards never shadow gradients or filters in visible UI.
 * Re-scoping an already scoped SVG replaces its `-uN` suffix cleanly.
 * @param svg - Raw inline SVG markup
 * @returns SVG markup with uniquely scoped element IDs
 */
export function scopeSvgIds(svg: string): string {
  if (!svg || !svg.includes('<svg') || !svg.includes('id="')) {
    return svg
  }
  const uid = ++svgInstanceCounter
  return svg.replace(
    SCOPE_SVG_RE,
    (_m: string, defId?: string, urlQuote = '', urlId?: string, hrefAttr = '', hrefId = '') => {
      if (defId !== undefined) {
        return `id="${withScopedUid(defId, uid)}"`
      }
      if (urlId !== undefined) {
        return `url(${urlQuote}#${withScopedUid(urlId, uid)}${urlQuote})`
      }
      return `${hrefAttr}="#${withScopedUid(hrefId, uid)}"`
    },
  )
}

/**
 * Formats a slugified identifier (e.g. `althjofs-wheel`) into a title-cased fallback label.
 * @param slug - Hyphen or underscore separated slug
 * @returns Human-readable title string
 */
export function formatSlugTitle(slug: string): string {
  return slug
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}
