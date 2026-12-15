import { describe, expect, it } from 'vitest'

import { escapeHtml, formatSlugTitle, scopeSvgIds } from '@/utils/dom'

describe('dom utilities', () => {
  it('escapes HTML special characters while leaving plain text untouched', () => {
    expect(escapeHtml(`<script>"a" & 'b'</script>`)).toBe(
      '&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;',
    )
    expect(escapeHtml('plain text')).toBe('plain text')
  })

  it('formats hyphenated and underscored slugs into trimmed title-cased labels', () => {
    expect(formatSlugTitle('althjofs-wheel')).toBe('Althjofs Wheel')
    expect(formatSlugTitle('sindris_forge')).toBe('Sindris Forge')
    expect(formatSlugTitle('--leading_and-trailing--')).toBe('Leading And Trailing')
  })

  it('scopes inline SVG definition IDs, url() refs (bare & quoted), and hrefs uniquely', () => {
    const svg =
      '<svg><defs><linearGradient id="g1"></linearGradient></defs><rect fill="url(#g1)" stroke="url(\'#g1\')"/><use href="#g1" xlink:href="#g1"/></svg>'
    const scoped1 = scopeSvgIds(svg)
    const scoped2 = scopeSvgIds(scoped1)

    expect(scoped1).toMatch(/id="g1-u\d+"/)
    expect(scoped1).toMatch(/url\(#g1-u\d+\)/)
    expect(scoped1).toMatch(/url\('#g1-u\d+'\)/)
    expect(scoped1).toMatch(/href="#g1-u\d+"/)
    expect(scoped1).toMatch(/xlink:href="#g1-u\d+"/)
    expect(scoped2).not.toBe(scoped1)
    expect(scoped2).not.toMatch(/-u\d+-u\d+/)
    expect(scopeSvgIds('<svg><rect/></svg>')).toBe('<svg><rect/></svg>')
    expect(scopeSvgIds('')).toBe('')
  })
})
