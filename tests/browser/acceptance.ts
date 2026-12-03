import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page, type TestInfo } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

export interface Interaction {
  id: string
  label: string
  selector?: string
  setup?: string[]
}

export interface Entry {
  id: string
  label: string
  exports: string[]
  source: string[]
  fullPage: boolean
  states: string[]
  interactions: Interaction[]
}

export const coverage = JSON.parse(readFileSync(new URL('../../docs/phase2/coverage.json', import.meta.url), 'utf8')) as {
  schemaVersion: number
  counts: { entries: number; renderingExports: number; aliases: number; namedExports: number }
  entries: Entry[]
}
const canonicalTokens = JSON.parse(readFileSync(new URL('../../src/brand/styles/source/tokens.source.json', import.meta.url), 'utf8')) as {
  modes: Record<string, Record<string, string>>
}
const canonicalGlyphSource = readFileSync(new URL('../../src/styles/glyphs.generated.css', import.meta.url), 'utf8')
const canonicalGlyphHashes = Object.fromEntries(Array.from(
  canonicalGlyphSource.matchAll(/([^{}]+)\{\s*--ui-glyph:\s*url\("([^"]+)"\)\s*;\s*\}/g),
).flatMap(([, selectors, url]) => Array.from(selectors!.matchAll(/\[data-glyph="([^"]+)"\]/g), ([, name]) => [
  name!, createHash('sha256').update(decodeURIComponent(url!)).digest('hex'),
])))
if (Object.keys(canonicalGlyphHashes).length !== new Set(Array.from(canonicalGlyphSource.matchAll(/\[data-glyph="([^"]+)"\]/g), match => match[1])).size) {
  throw new Error('Every canonical glyph selector must have a resolved source asset')
}
if (coverage.schemaVersion !== 1 || coverage.entries.length !== coverage.counts.entries || !coverage.entries.length) {
  throw new Error('The reviewed gallery coverage ledger is missing or inconsistent')
}

export const productionCSP = {
  'default-src': "'self'", 'base-uri': "'self'", 'object-src': "'none'",
  'frame-ancestors': "'none'", 'form-action': "'self'", 'img-src': "'self' data:",
  'style-src': "'self'", 'script-src': "'self'", 'font-src': "'self'",
}

function parseCSP(value: string) {
  return Object.fromEntries(value.split(';').map(directive => directive.trim()).filter(Boolean).map(directive => {
    const [name, ...tokens] = directive.split(/\s+/)
    return [name, tokens.join(' ')]
  }))
}

interface HTTPError { method: string; url: string; status: number; body: string | null }
interface ConsoleError { text: string; url: string }

export class BrowserGuard {
  private readonly errors: string[] = []
  private readonly consoleErrors: ConsoleError[] = []
  private readonly httpErrors: HTTPError[] = []
  constructor(readonly page: Page) {}

  async install() {
    this.page.on('pageerror', error => this.errors.push(error.message))
    this.page.on('console', message => {
      if (message.type() === 'error') this.consoleErrors.push({ text: message.text(), url: message.location().url })
    })
    this.page.on('response', response => {
      if (response.status() >= 400) this.httpErrors.push({ method: response.request().method(), url: response.url(), status: response.status(), body: response.request().postData() })
    })
    await this.page.addInitScript(() => {
      const state = { csp: [] as string[], styleMutations: [] as string[] }
      Object.assign(window, { __GORAZANA_ACCEPTANCE__: state })
      document.addEventListener('securitypolicyviolation', event => {
        state.csp.push(`${event.effectiveDirective}: ${event.blockedURI} (${event.disposition})`)
      })
      const record = (element: Element) => {
        if (element.tagName === 'STYLE' || element.hasAttribute('style')) {
          state.styleMutations.push(`${element.tagName.toLowerCase()}#${element.id}.${element.className} ${element.getAttribute('style') ?? ''}`)
        }
        element.querySelectorAll('style,[style]').forEach(child => {
          state.styleMutations.push(`${child.tagName.toLowerCase()}#${child.id}.${child.className} ${child.getAttribute('style') ?? ''}`)
        })
      }
      new MutationObserver(records => {
        for (const mutation of records) {
          if (mutation.type === 'attributes' && mutation.target instanceof Element) {
            if (mutation.target.hasAttribute('style') || mutation.oldValue !== null) {
              state.styleMutations.push(`${mutation.target.tagName.toLowerCase()}#${mutation.target.id}: ${mutation.oldValue ?? ''} -> ${mutation.target.getAttribute('style') ?? ''}`)
            }
          }
          mutation.addedNodes.forEach(node => { if (node instanceof Element) record(node) })
        }
      }).observe(document, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['style'] })
    })
  }

  private expectedFailure(error: HTTPError) {
    if (new URL(this.page.url()).searchParams.get('fixture') !== 'help-progress-error'
      || error.method !== 'POST' || error.status !== 503 || new URL(error.url).pathname !== '/api/help/progress') return false
    try { return JSON.parse(error.body ?? '{}').key === 'gallery.fail' } catch { return false }
  }

  async clean() {
    expect(this.errors, 'No uncaught browser errors').toEqual([])
    const expected = this.httpErrors.filter(error => this.expectedFailure(error))
    expect(this.httpErrors.filter(error => !this.expectedFailure(error)), 'No unexpected failed HTTP responses').toEqual([])
    const unexpectedConsole = this.consoleErrors.filter(error => !(
      /Failed to load resource.*503/.test(error.text)
      && expected.some(response => response.url === error.url)
    ))
    expect(unexpectedConsole, 'No console errors except the exact documented gallery.fail response').toEqual([])
    const state = await this.page.evaluate(() => {
      const guard = (window as unknown as { __GORAZANA_ACCEPTANCE__: { csp: string[]; styleMutations: string[] } }).__GORAZANA_ACCEPTANCE__
      return { ...guard, currentStyles: Array.from(document.querySelectorAll('style,[style]')).map(element => element.outerHTML.slice(0, 300)) }
    })
    expect(state.csp, 'No CSP violations in production').toEqual([])
    expect(state.currentStyles, 'No style elements or element style attributes').toEqual([])
    expect(state.styleMutations, 'No transient injected style elements or inline styles').toEqual([])
    const glyphProblems = await this.page.evaluate(async canonical => {
      const problems: { name: string; reason: string }[] = []
      const hashes = new Map<string, Promise<string>>()
      const resolvedURL = (value: string) => {
        value = value.trim()
        if (!value.startsWith('url(') || !value.endsWith(')')) return null
        let url = value.slice(4, -1).trim()
        if (url.startsWith('"') || url.startsWith("'")) {
          if (url.at(-1) !== url[0]) return null
          url = url.slice(1, -1)
        }
        try { return decodeURIComponent(url) } catch { return null }
      }
      const hash = (url: string) => {
        if (!hashes.has(url)) hashes.set(url, crypto.subtle.digest('SHA-256', new TextEncoder().encode(url))
          .then(buffer => Array.from(new Uint8Array(buffer), value => value.toString(16).padStart(2, '0')).join('')))
        return hashes.get(url)!
      }
      for (const element of document.querySelectorAll('[data-glyph]')) {
        const bounds = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        if (!element.getClientRects().length || bounds.width === 0 || bounds.height === 0 || style.visibility === 'hidden') continue
        const name = element.getAttribute('data-glyph') ?? ''
        const expected = canonical[name]
        const tokenURL = resolvedURL(style.getPropertyValue('--ui-glyph'))
        const maskURL = resolvedURL(style.maskImage)
        if (!expected) problems.push({ name, reason: 'The rendered role is absent from the canonical glyph catalog' })
        else if (!tokenURL || !maskURL || tokenURL !== maskURL) problems.push({ name, reason: 'The resolved canonical token must be the actual painted mask' })
        else if (await hash(tokenURL) !== expected) problems.push({ name, reason: 'The painted glyph asset differs from the canonical role asset' })
      }
      return problems
    }, canonicalGlyphHashes)
    expect(glyphProblems, 'Every rendered glyph must resolve to its canonical URL and actual mask').toEqual([])
    const shortLabels = await this.page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const context = canvas.getContext('2d')!
      const rgba = (color: string) => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        return Array.from(context.getImageData(0, 0, 1, 1).data)
      }
      return Array.from(document.querySelectorAll('.ui-toolbar-count, .ui-pager-link[aria-current]')).flatMap(element => {
        const bounds = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        if (!element.getClientRects().length || bounds.width === 0 || bounds.height === 0 || style.visibility === 'hidden') return []
        return [{ text: element.textContent?.trim(), className: element.className, foreground: rgba(style.color), background: rgba(style.backgroundColor), backgroundImage: style.backgroundImage }]
      })
    })
    const luminance = (rgba: number[]) => {
      const [r, g, b] = rgba.slice(0, 3).map(value => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    for (const label of shortLabels) {
      expect({ foregroundAlpha: label.foreground[3], backgroundAlpha: label.background[3], image: label.backgroundImage }, 'Numeric label contrast is measured on its actual opaque solid surface').toEqual({ foregroundAlpha: 255, backgroundAlpha: 255, image: 'none' })
      const values = [luminance(label.foreground), luminance(label.background)].sort((a, b) => b - a)
      const contrast = (values[0]! + 0.05) / (values[1]! + 0.05)
      expect(contrast, `Short numeric labels require 4.5:1 contrast: ${JSON.stringify(label)}`).toBeGreaterThanOrEqual(4.5)
    }
  }
}

export const test = base.extend<{ guard: BrowserGuard }>({
  guard: async ({ page }, use) => {
    const guard = new BrowserGuard(page)
    await guard.install()
    await use(guard)
  },
})
export { expect }

export function appearance(info: TestInfo) {
  return { theme: info.project.name.endsWith('dark') ? 'dark' : 'light', viewport: info.project.name.startsWith('phone') ? 'phone' : 'desktop' }
}

export async function openFixture(page: Page, info: TestInfo, fixture?: string, extra: Record<string, string> = {}) {
  const query = new URLSearchParams({ ...appearance(info), ...extra, ...(fixture ? { fixture } : {}) })
  const response = await page.goto(`/?${query}`, { waitUntil: 'load' })
  expect(response?.status(), 'Production document loaded').toBe(200)
  expect(parseCSP(response?.headers()['content-security-policy'] ?? ''), 'Exact Core production policy').toEqual(productionCSP)
  await expect(page.locator('body')).toHaveAttribute('data-gallery-ready', 'true')
  const theme = appearance(info).theme
  await expect(page.locator('html')).toHaveAttribute('data-ui-theme', fixture === 'public-layout' ? 'system' : theme)
  const colors = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement)
    return Object.fromEntries(['canvas', 'surface', 'ink'].map(name => [name, style.getPropertyValue(`--ui-${name}`).trim().toLowerCase()]))
  })
  expect(colors, 'Actual computed canonical colors follow the requested appearance, including the public layout system preference').toEqual(Object.fromEntries(['canvas', 'surface', 'ink'].map(name => [name, canonicalTokens.modes[theme]![name]!.toLowerCase()])))
  const runtime = await page.evaluate(() => (window as unknown as { __GORAZANA_GALLERY__: { entries: Entry[] } }).__GORAZANA_GALLERY__.entries.map(entry => ({
    id: entry.id, exports: entry.exports, interactions: (entry.interactions ?? []).map(interaction => ({ id: interaction.id, selector: interaction.selector, setup: interaction.setup ?? [] })),
  })))
  expect(runtime, 'Built gallery catalog must match the reviewed source ledger; rebuild before testing changed fixtures').toEqual(coverage.entries.map(entry => ({
    id: entry.id, exports: entry.exports, interactions: entry.interactions.map(interaction => ({ id: interaction.id, selector: interaction.selector, setup: interaction.setup ?? [] })),
  })))
  await page.evaluate(async () => { await document.fonts.ready })
}

export async function responsive(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth,
  }))
  expect(widths.viewport, 'Mobile content must not expand the actual layout viewport').toBe(page.viewportSize()!.width)
  expect(widths.document, `Document overflow: ${JSON.stringify(widths)}; table/canvas scrolling must stay inside its owned region`).toBeLessThanOrEqual(widths.viewport + 2)
  expect(widths.body, `Body overflow: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(widths.viewport + 2)
}

export async function audit(page: Page, info: TestInfo, state: string) {
  // Scan the observable settled state rather than a partially transparent fade.
  // Policy and mutation observers remain active throughout every transition.
  await page.evaluate(async () => {
    for (let pass = 0; pass < 2; pass++) {
      const animations = document.getAnimations().filter(animation =>
        animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime),
      )
      await Promise.all(animations.map(animation => animation.finished.catch(() => undefined)))
    }
  })
  const results = await new AxeBuilder({ page }).analyze()
  await info.attach(`axe-${state}`, { body: JSON.stringify({ url: page.url(), violations: results.violations, incomplete: results.incomplete, passes: results.passes.map(result => result.id) }, null, 2), contentType: 'application/json' })
  expect(results.violations.map(({ id, impact, description, nodes }) => ({ id, impact, description, nodes: nodes.map(node => ({ target: node.target, summary: node.failureSummary })) })), `Full axe scan for ${state}; no disabled rules or severity filter`).toEqual([])
}

export async function visibleInsideViewport(page: Page, selector: string) {
  const element = page.locator(selector).last()
  await expect(element).toBeVisible()
  const viewport = page.viewportSize()!
  // A details panel is visible before its native toggle/ResizeObserver geometry
  // callbacks settle. Retry the geometry, keeping the same one-pixel tolerance
  // and configured assertion timeout so persistent overflow still fails.
  await expect.poll(async () => {
    const bounds = await element.boundingBox()
    if (!bounds) return Number.NEGATIVE_INFINITY
    return Math.min(
      bounds.x,
      viewport.width - bounds.x - bounds.width,
      bounds.y,
      viewport.height - bounds.y - bounds.height,
    )
  }, { message: `${selector} has a visible box with every edge inside the viewport` }).toBeGreaterThanOrEqual(-1)
}

/** Each declared action has an observable contract, rather than a click-only gate. */
export async function interact(page: Page, interaction: Interaction) {
  for (const prerequisite of interaction.setup ?? []) await page.locator(prerequisite).click()
  if (!interaction.selector) throw new Error(`Missing interaction selector: ${interaction.id}`)
  const control = page.locator(interaction.selector)
  await expect(control).toHaveCount(1)
  await expect(control).toBeVisible()
  if (interaction.id === 'button-reveal') {
    await expect(page.locator('#button-reveal-value')).toHaveAttribute('type', 'password')
    await expect(control).toHaveAccessibleName('Show example secret')
  }
  await control.click()
  switch (interaction.id) {
    case 'button-save': await expect(page.getByRole('status')).toContainText('1 action completed.'); break
    case 'button-busy': await expect(page.getByRole('status')).toContainText('Save is pending.'); break
    case 'button-reveal':
      await expect(page.locator('#button-reveal-value')).toHaveAttribute('type', 'text')
      await expect(control).toHaveAccessibleName('Hide example secret')
      await expect(control).toHaveAttribute('aria-pressed', 'true')
      break
    case 'avatar-fallback':
      await expect(page.locator('[data-gallery-avatar="fallback"] img')).toHaveCount(0)
      await expect(page.locator('[data-gallery-avatar="fallback"]')).toContainText('IF')
      break
    case 'empty-create': await expect(page.getByText('The first team is ready', { exact: true })).toBeVisible(); break
    case 'skeleton-toggle': await expect(page.getByText('Member details are available.', { exact: true })).toBeVisible(); break
    case 'progress-advance': await expect(page.getByRole('progressbar')).toHaveAttribute('value', '60'); break
    case 'breadcrumbs-root':
      await expect(page.getByRole('navigation', { name: 'Breadcrumb', exact: true })).toHaveCount(1)
      await expect(page.getByRole('navigation', { name: 'Breadcrumb', exact: true }).locator('[aria-current="page"]')).toHaveText('Workspace')
      await expect(page.getByRole('navigation', { name: 'Breadcrumb', exact: true }).getByRole('link')).toHaveCount(0)
      break
    case 'panel-save': await expect(page.getByRole('status')).toContainText('Team saved in the example.'); break
    case 'panel-menu': await expect(page.getByRole('region', { name: 'Menu panel', exact: true })).toBeVisible(); break
    case 'form-save': await expect(page.getByRole('status')).toContainText('The profile form was submitted.'); break
    case 'records-reorder': await expect(page.getByRole('list', { name: 'Team member cards' }).getByRole('listitem').first()).toContainText('Elena Brooks'); break
    case 'tabs-current': await expect(page.getByRole('link', { name: /Activity/ })).toHaveAttribute('aria-current', 'page'); break
    case 'preview-action': await expect(page.getByRole('status')).toContainText('The preview action was selected.'); break
    case 'hierarchy-empty':
      await expect(page.getByRole('button', { name: 'Restore hierarchy', exact: true })).toBeVisible()
      await expect(page.locator('.ui-hierarchy-viewport .ui-hierarchy-card')).toHaveCount(0)
      break
    case 'fields-validate': await expect(page.getByRole('status')).toContainText('still needs correction'); break
    case 'search-busy': await expect(page.getByRole('button', { name: 'Finish search', exact: true })).toBeVisible(); break
    case 'picker-failure':
      await page.locator('#picker-members').fill('Nora')
      await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible()
      break
    case 'table-empty': await expect(page.getByText('No matching members', { exact: true })).toBeVisible(); break
    case 'table-menu': case 'row-menu-open': {
      await visibleInsideViewport(page, '[role="menu"]')
      const menuId = await page.getByRole('menu').getAttribute('id')
      expect(menuId, 'The controlled menu has a real document ID').toBeTruthy()
      await expect(control).toHaveAttribute('aria-controls', menuId!)
      break
    }
    case 'toolbar-filter': await expect(page.locator('#toolbar-team')).toBeVisible(); break
    case 'confirm-open': await expect(page.getByRole('dialog', { name: 'Archive the Operations team?' })).toBeVisible(); break
    case 'modal-open': await expect(page.getByRole('dialog', { name: 'Rename the team' })).toBeVisible(); break
    case 'drawer-open': await expect(page.getByRole('dialog', { name: 'Edit Nora Patel' })).toBeVisible(); break
    case 'drawer-nested': await expect(page.getByRole('dialog', { name: 'Choose a team' })).toBeVisible(); break
    case 'drawer-menu':
      await expect(page.locator('dialog.ui-drawer [role="menu"]')).toBeVisible()
      await visibleInsideViewport(page, 'dialog.ui-drawer [role="menu"]')
      await expect(control).toHaveAttribute('aria-controls', (await page.locator('dialog.ui-drawer [role="menu"]').getAttribute('id'))!)
      break
    case 'help-tip-open': await visibleInsideViewport(page, '.ui-helptip-panel:visible'); break
    case 'stepper-next': await expect(page.locator('[aria-current="step"]')).toContainText('Review'); break
    case 'wizard-next': await expect(page.getByRole('checkbox', { name: 'Require review before granting access' })).toBeVisible(); break
    case 'custom-errors': await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible(); break
    case 'toast-stack': await expect(page.locator('.ui-toast')).toHaveCount(5); break
    case 'provider-panel': case 'help-panel-open': await expect(page.getByRole('dialog', { name: 'Help', exact: true })).toBeVisible(); break
    case 'help-progress-fail': await expect(page.getByRole('alert')).toBeVisible(); break
    case 'welcome-open': await expect(page.locator('dialog.ui-welcome[open]')).toBeVisible(); break
    case 'coach-start': await expect(page.locator('.ui-help-popover')).toBeVisible(); break
    case 'workspace-inbox': case 'inbox-open':
      await expect(page.locator('.ui-ws-bell[open]')).toBeVisible()
      await expect(page.locator('.ui-ws-bell[open]')).toContainText('Your team invitation is ready')
      break
    case 'workspace-account': case 'account-open': await expect(page.locator('.ui-ws-user[open]')).toBeVisible(); break
    case 'tenant-open': await expect(page.locator('.ui-ws-tenant[open]')).toBeVisible(); break
    case 'palette-open': await expect(page.locator('dialog.ui-ws-palette[open]')).toBeVisible(); break
    case 'dock-fold':
      await expect(page.locator('[data-ws-dock]')).toHaveAttribute('data-collapsed', '')
      await expect(page.locator('#workspace-dock')).toBeHidden()
      break
    default: throw new Error(`No observable browser acceptance result for interaction ${interaction.id}`)
  }
}
