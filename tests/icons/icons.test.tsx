import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Icon, iconNames, iconCatalog } from '@loie-ui/react'

const mount = (el: React.ReactElement) => {
  const div = document.createElement('div')
  div.innerHTML = renderToStaticMarkup(el)
  return div.firstElementChild as SVGSVGElement
}
describe('Icon registry', () => {
  it('keeps the original entrypoints and exposes distinct glyphs and labels for every key', () => {
    expect(iconNames.length).toBeGreaterThanOrEqual(128)
    expect(iconNames[0]).toBe('plus')
    expect(iconNames.at(-1)).toBe('file')
    expect(Object.keys(iconCatalog)).toEqual(iconNames)
    const paths = new Set<string>()
    for (const name of iconNames) {
      const meta = iconCatalog[name]
      expect(meta.zh).toMatch(/[\u4e00-\u9fff]/)
      expect(meta.en).toMatch(/[a-zA-Z]/)
      expect(meta.keywords.length).toBeGreaterThan(0)
      expect(name).toMatch(/^[a-z]+(?:-[a-z]+)*$/)
      const svg = mount(<Icon name={name} />)
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24')
      expect(svg.getAttribute('stroke')).toBe('currentColor')
      expect(svg.getAttribute('aria-hidden')).toBe('true')
      const d = svg.querySelector('path')!.getAttribute('d')!
      expect(d).toMatch(/^M[0-9]/)
      expect(d).not.toMatch(/NaN|Infinity|undefined/)
      expect(paths.has(d), name).toBe(false)
      paths.add(d)
    }
  })
  it('covers common AI use cases and all navigation groups', () => {
    expect(new Set(iconNames.map((name) => iconCatalog[name].group))).toEqual(
      new Set(['ai', 'media', 'navigation', 'actions', 'data', 'general']),
    )
    const ai = iconNames.filter((name) => iconCatalog[name].group === 'ai')
    expect(ai.length).toBeGreaterThanOrEqual(40)
    expect(ai).toEqual(
      expect.arrayContaining([
        'model',
        'agent',
        'rag',
        'mcp',
        'tools',
        'workflow',
        'chat',
        'token',
        'streaming',
        'cost',
        'speech-to-text',
        'knowledge',
        'thinking',
      ]),
    )
  })
  it('supports labelled images, an external accessible name and SVG overrides', () => {
    const svg = mount(<Icon name="robot" aria-label="Assistant" size={32} strokeWidth={1.6} />)
    expect(svg.getAttribute('role')).toBe('img')
    expect(svg.hasAttribute('aria-hidden')).toBe(false)
    expect(svg.getAttribute('width')).toBe('32')
    expect(svg.getAttribute('height')).toBe('32')
    expect(svg.getAttribute('stroke-width')).toBe('1.6')
    const named = mount(<Icon name="rag" aria-labelledby="reference-label" />)
    expect(named.hasAttribute('aria-hidden')).toBe(false)
    expect(named.getAttribute('aria-labelledby')).toBe('reference-label')
  })
})
