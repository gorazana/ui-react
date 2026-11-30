import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearGeometry, percent, px, setGeometry } from './geometry'

describe('kit numeric geometry', () => {
  let fixture: HTMLStyleElement
  let sheet: CSSStyleSheet
  let frame: HTMLIFrameElement
  let doc: Document
  beforeEach(() => {
    frame = document.createElement('iframe')
    document.body.append(frame)
    doc = frame.contentDocument!
    fixture = doc.createElement('style')
    fixture.textContent = '.ui-kit-geometry-sentinel {}'
    doc.head.append(fixture)
    sheet = fixture.sheet!
    // jsdom does not fetch external CSS; model the already-loaded kit asset.
    Object.defineProperty(sheet, 'href', { value: new URL('/kit.css', doc.baseURI).href })
  })
  afterEach(() => frame.remove())

  function declarations(element: HTMLElement): CSSStyleDeclaration | undefined {
    return (Array.from(sheet.cssRules).find((rule) =>
      (rule as CSSStyleRule).selectorText === `[data-ui-geometry="${element.dataset.uiGeometry}"]`,
    ) as CSSStyleRule | undefined)?.style
  }

  it('positions an element in the loaded stylesheet without inline declarations', () => {
    const element = doc.createElement('div')
    const styleCount = doc.querySelectorAll('style').length
    setGeometry(element, { top: px(12.5), left: px(-3), '--scale': 0.9 })
    expect(declarations(element)?.getPropertyValue('top')).toBe('12.5px')
    expect(declarations(element)?.getPropertyValue('left')).toBe('-3px')
    expect(declarations(element)?.getPropertyValue('--scale')).toBe('0.9')
    expect(element.hasAttribute('style')).toBe(false)
    expect(doc.querySelectorAll('style')).toHaveLength(styleCount)
    clearGeometry(element)
  })

  it('isolates simultaneous instances and deletes only the released rule', () => {
    const first = doc.createElement('div')
    const second = doc.createElement('div')
    setGeometry(first, { left: px(20) })
    setGeometry(second, { left: px(40) })
    expect(first.dataset.uiGeometry).not.toBe(second.dataset.uiGeometry)
    clearGeometry(first)
    expect(first.hasAttribute('data-ui-geometry')).toBe(false)
    expect(declarations(second)?.getPropertyValue('left')).toBe('40px')
    clearGeometry(first)
    clearGeometry(second)
    expect(sheet.cssRules).toHaveLength(1)
  })

  it('merges gesture updates and removes selected declarations', () => {
    const element = doc.createElement('div')
    setGeometry(element, { '--y': px(25), '--x': px(7), opacity: 0.5 })
    setGeometry(element, { '--x': percent(110), opacity: null })
    expect(declarations(element)?.getPropertyValue('--y')).toBe('25px')
    expect(declarations(element)?.getPropertyValue('--x')).toBe('110%')
    expect(declarations(element)?.getPropertyValue('opacity')).toBe('')
    clearGeometry(element)
  })

  it('rejects unbounded, nonnumeric, unknown-property, and CSS-injection values atomically', () => {
    const element = doc.createElement('div')
    setGeometry(element, { top: px(20) })
    for (const invalid of [
      { top: px(Number.NaN) }, { top: px(Infinity) }, { top: px(1e12) },
      { top: '1px; color: red' }, { color: 1 }, { '--x]{}': 3 },
      { top: { value: 2, unit: 'url(https://example.test)' } },
    ]) {
      expect(() => setGeometry(element, invalid as never)).toThrow()
      expect(declarations(element)?.getPropertyValue('top')).toBe('20px')
    }
    clearGeometry(element)
  })

  it('requires the existing first-party stylesheet and never injects a fallback', () => {
    fixture.remove()
    const count = doc.querySelectorAll('style').length
    const element = doc.createElement('div')
    expect(() => setGeometry(element, { top: px(12) })).toThrow(/stylesheet/)
    expect(element.hasAttribute('data-ui-geometry')).toBe(false)
    expect(doc.querySelectorAll('style')).toHaveLength(count)
  })
})
