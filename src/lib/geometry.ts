export type GeometryLength = { readonly value: number; readonly unit: 'px' | '%' | 'rem' }
export type GeometryValue = number | GeometryLength | null
export const px = (value: number): GeometryLength => ({ value, unit: 'px' })
export const percent = (value: number): GeometryLength => ({ value, unit: '%' })

type GeometryRule = { sheet: CSSStyleSheet; rule: CSSStyleRule; id: string }
const rules = new WeakMap<HTMLElement, GeometryRule>()
const sequences = new WeakMap<Document, number>()
const lengths = new Set(['top', 'right', 'bottom', 'left', 'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height'])

function serialize(property: string, value: GeometryValue): string | null {
  const custom = /^--[a-z][a-z0-9-]{0,80}$/.test(property)
  if (!custom && !lengths.has(property) && property !== 'opacity') throw new TypeError('Unsupported kit geometry property')
  if (value === null) return null
  const number = typeof value === 'number' ? value : value && typeof value === 'object' ? value.value : Number.NaN
  if (!Number.isFinite(number) || Math.abs(number) > 100_000_000) throw new TypeError('Kit geometry must be a finite bounded number')
  if (typeof value === 'number') {
    if (property === 'opacity' && (value < 0 || value > 1)) throw new TypeError('Opacity must be between zero and one')
    if (lengths.has(property) && value !== 0) throw new TypeError('A geometry length requires an explicit unit')
    return String(value)
  }
  if (property === 'opacity' || !['px', '%', 'rem'].includes(value.unit)) throw new TypeError('Unsupported kit geometry unit')
  return `${number}${value.unit}`
}

function containsMarker(list: CSSRuleList): boolean {
  return Array.from(list).some((rule) =>
    ('selectorText' in rule && rule.selectorText === '.ui-kit-geometry-sentinel') ||
    ('cssRules' in rule && containsMarker(rule.cssRules as CSSRuleList)),
  )
}

function geometrySheet(doc: Document): CSSStyleSheet {
  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      if (!sheet.href || new URL(sheet.href, doc.baseURI).origin !== new URL(doc.baseURI).origin) continue
      if (containsMarker(sheet.cssRules)) return sheet
    } catch {
      // Cross-origin or unavailable sheets never become a positioning owner.
    }
  }
  throw new Error('The first-party kit geometry stylesheet must be loaded before rendering interactive components')
}

/**
 * Kit-internal numeric geometry. Declarations live in an already-loaded,
 * same-origin stylesheet; no style attribute or style element is created.
 * Consumers describe semantic options, never pass arbitrary CSS through here.
 */
export function setGeometry(element: HTMLElement, values: Readonly<Record<string, GeometryValue>>): void {
  // Validate the whole update before changing a rule so malformed input cannot
  // partially replace another element's last accepted position.
  const updates = Object.entries(values).map(([property, value]) => [property, serialize(property, value)] as const)
  if (!updates.length) return
  let current = rules.get(element)
  if (!current && updates.every(([, value]) => value === null)) return
  if (!current) {
    const doc = element.ownerDocument
    const sheet = geometrySheet(doc)
    const sequence = (sequences.get(doc) ?? 0) + 1
    sequences.set(doc, sequence)
    const id = `kit-${sequence}`
    const index = sheet.insertRule(`[data-ui-geometry="${id}"] {}`, sheet.cssRules.length)
    current = { sheet, rule: sheet.cssRules[index] as CSSStyleRule, id }
    rules.set(element, current)
    element.dataset.uiGeometry = id
  }
  for (const [property, value] of updates) {
    if (value === null) current.rule.style.removeProperty(property)
    else current.rule.style.setProperty(property, value)
  }
  if (current.rule.style.length === 0) clearGeometry(element)
}

/** Release one component's owned rule; safe after unmount or repeated cleanup. */
export function clearGeometry(element: HTMLElement): void {
  const current = rules.get(element)
  if (!current) return
  const index = Array.from(current.sheet.cssRules).indexOf(current.rule)
  if (index !== -1) current.sheet.deleteRule(index)
  if (element.dataset.uiGeometry === current.id) delete element.dataset.uiGeometry
  rules.delete(element)
}
