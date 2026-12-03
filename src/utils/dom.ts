let svgInstanceCounter = 0
const SCOPE_SVG_RE = /\bid="([^"]+)"|url\(#([^)]+)\)|\b(xlink:href|href)="#([^"]+)"/g
const STRIP_UID_RE = /-u\d+$/

/**
 * Escapes HTML special characters to prevent injection in template strings.
 * @param value - Raw string to escape
 * @returns Escaped HTML-safe string
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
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
    (_m, defId?: string, urlId?: string, hrefAttr?: string, hrefId?: string) => {
      if (defId !== undefined) {
        return `id="${defId.replace(STRIP_UID_RE, '')}-u${uid}"`
      }
      if (urlId !== undefined) {
        return `url(#${urlId.replace(STRIP_UID_RE, '')}-u${uid})`
      }
      return `${hrefAttr}="#${(hrefId || '').replace(STRIP_UID_RE, '')}-u${uid}"`
    },
  )
}

/**
 * Formats a slugified identifier (e.g. `althjofs-wheel`) into a title-cased fallback label.
 * @param slug - Hyphen or underscore separated slug
 * @returns Human-readable title string
 */
export function formatSlugTitle(slug: string): string {
  return slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())
}
