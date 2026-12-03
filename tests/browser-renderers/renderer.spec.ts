import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Page, TestInfo, Response } from '@playwright/test'
import { expect, responsive, test } from '../browser/acceptance'
import AxeBuilder from '@axe-core/playwright'
// @ts-expect-error Build verification is a Node ESM script.
import { listBudget } from '../../scripts/verify-renderer-budget.mjs'

const fixtures = JSON.parse(readFileSync(new URL('../renderers/generated/fixtures.json', import.meta.url), 'utf8')) as Record<string, { schema: { page: { title: { key: string }; kind: string } } }>
const policy = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'"
const table = (page: Page) => page.locator('.ui-renderer-list').first().getByRole('table').first()
const search = (page: Page) => page.getByRole('searchbox', { name: 'Search records' }).first()
const rows = (page: Page) => table(page).locator('tbody tr')
async function open(page: Page, kind: string, url = '/?kind=' + kind) {
  const response = await page.goto(url)
  expect(response?.headers()['content-security-policy']).toBe(policy)
  await expect(page.getByRole('heading', { name: fixtures[kind]!.schema.page.title.key, exact: true, level: 1 }).first()).toBeVisible()
  const type = fixtures[kind]!.schema.page.kind
  if (type === 'special') await expect(page.locator('[data-workspace="' + kind + '"]')).toBeVisible()
  if (kind === 'form' || kind === 'settings') await expect(page.getByRole('textbox').first()).toBeVisible()
  if (kind === 'detail') await expect(table(page)).toBeVisible()
}
async function artifact(info: TestInfo, name: string, value: unknown) {
  const folder = resolve('test-results/renderers', info.project.name)
  await mkdir(folder, { recursive: true })
  const file = resolve(folder, name + '.json')
  await writeFile(file, JSON.stringify(value, null, 2))
  await info.attach(name, { path: file, contentType: 'application/json' })
}
async function audit(page: Page, info: TestInfo, name: string) {
  await page.evaluate(async () => {
    for (let i = 0; i < 2; i++) {
      const moving = document.getAnimations().filter(a => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))
      await Promise.all(moving.map(a => a.finished.catch(() => undefined)))
    }
  })
  // axe 4.14 leaves WCAG 2.2 AA rule target-size disabled by default.
  // Enable it while retaining the rest of the default rules and best practices.
  const result = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()
  const summary = { url: page.url(), engine: result.testEngine, violations: result.violations, incomplete: result.incomplete,
    passes: result.passes.map(r => r.id), inapplicable: result.inapplicable.map(r => r.id) }
  await artifact(info, 'axe-' + name, summary)
  const allRules = [...result.passes, ...result.incomplete, ...result.inapplicable, ...result.violations]
  expect(allRules.map(r => r.id)).toContain('target-size')
  expect(result.violations.map(r => ({ id: r.id, nodes: r.nodes.map(n => ({ target: n.target, reason: n.failureSummary })) }))).toEqual([])
}
async function exerciseWorkspace(page: Page) {
  const received = page.waitForResponse(response => response.url().includes('/api/action/refresh') && response.status() === 200)
  await page.getByRole('button', { name: 'Refresh', exact: true }).click()
  const snapshot = await (await received).json()
  expect(snapshot.controls.context.request).toBeGreaterThan(1)
  await expect(page.getByRole('region', { name: snapshot.data.workspace.title, exact: true })).toBeVisible()
  await page.getByRole('tab').last().click()
  await expect(page.getByRole('tabpanel').getByRole('table')).toBeVisible()
}

for (const [kind, fixture] of Object.entries(fixtures)) {
  test(kind + ' renders its generated fixture and meets axe/CSP gates', async ({ page, guard, context }, info) => {
    await open(page, kind)
    await expect(page.locator('html')).toHaveAttribute('data-ui-theme', info.project.name.endsWith('dark') ? 'dark' : 'light')
    await responsive(page)
    await guard.clean()
    const folder = resolve('test-results/renderers', info.project.name)
    await mkdir(folder, { recursive: true })
    await page.screenshot({ path: resolve(folder, kind + '.png'), animations: 'allow', caret: 'initial' })
    if (fixture.schema.page.kind === 'special') {
      await exerciseWorkspace(page)
      await responsive(page)
      await guard.clean()
    }
    // Run the same document and interactions in an independent real tab.
    // Audit instrumentation stays out of the production-only mutation log.
    // The production-only tab above remains observed throughout its lifetime.
    const accessible = await context.newPage()
    try {
      await open(accessible, kind)
      await audit(accessible, info, kind)
      if (fixture.schema.page.kind === 'special') {
        await exerciseWorkspace(accessible)
        await audit(accessible, info, kind + '-items')
      }
    } finally { await accessible.close() }
    await guard.clean()
  })
}

test('enforcement blocks deliberate inline script and style', async ({ page }) => {
  await open(page, 'list', '/list.html')
  const evidence = await page.evaluate(async () => {
    const events: string[] = []
    const handler = (e: SecurityPolicyViolationEvent) => { if (e.disposition === 'enforce' && e.blockedURI === 'inline') events.push(e.effectiveDirective) }
    document.addEventListener('securitypolicyviolation', handler)
    const script = document.createElement('script')
    script.textContent = 'document.documentElement.dataset.inlineProbe="executed"'
    document.body.append(script)
    const style = document.createElement('style')
    style.textContent = ':root { --renderer-inline-probe: applied }'
    document.head.append(style)
    await new Promise<void>(resolve => {
      const timeout = performance.now() + 1500
      const check = () => events.length >= 2 || performance.now() >= timeout ? resolve() : requestAnimationFrame(check)
      check()
    })
    const result = { script: document.documentElement.dataset.inlineProbe, style: getComputedStyle(document.documentElement).getPropertyValue('--renderer-inline-probe'), events }
    script.remove(); style.remove(); document.removeEventListener('securitypolicyviolation', handler)
    return result
  })
  expect(evidence.script).toBeUndefined()
  expect(evidence.style).toBe('')
  expect(evidence.events).toEqual(expect.arrayContaining(['script-src-elem', 'style-src-elem']))
})

test('list views, columns, bulk command, CSV and empty setup', async ({ page, guard }, info) => {
  await open(page, 'list')
  await search(page).fill('Person 0999999')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText('Person 0999999')
  await page.getByText('Columns', { exact: true }).click()
  await page.getByLabel('Balance', { exact: true }).uncheck()
  await expect(table(page).getByRole('columnheader', { name: 'Balance' })).toHaveCount(0)
  await page.getByText('Columns', { exact: true }).click()
  await page.getByText('Saved views', { exact: true }).click()
  await page.getByLabel('View name', { exact: true }).fill('End of directory')
  await page.getByRole('button', { name: 'Save view', exact: true }).click()
  await expect(page.getByLabel('View', { exact: true }).locator('option')).toContainText(['End of directory'])
  await page.reload()
  await page.getByText('Saved views', { exact: true }).click()
  await page.getByLabel('View', { exact: true }).selectOption({ label: 'End of directory' })
  await expect(rows(page)).toHaveCount(1)
  await page.getByText('Saved views', { exact: true }).click()
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  const download = await downloaded
  const exported = await readFile((await download.path())!, 'utf8')
  expect(exported.split('\r\n').filter(Boolean)).toHaveLength(2)
  expect(exported).toContain('Person 0999999')
  expect(exported.split('\r\n')[0]).not.toContain('amount')
  await search(page).fill('Person 099999')
  await expect(rows(page)).toHaveCount(10)
  await page.getByRole('checkbox', { name: 'Select record rec_999999' }).check()
  const selectedDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: /Export selected/i }).click()
  const selectedCSV = await readFile((await (await selectedDownload).path())!, 'utf8')
  expect(selectedCSV).toBe(exported)
  await page.getByRole('button', { name: 'Archive selected' }).click()
  const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'))
  await dialog.getByRole('button', { name: 'Archive selected' }).click()
  await expect(rows(page)).toHaveCount(9)
  await expect(table(page).getByText('Person 0999999')).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear filters' }).first().click()
  await expect(rows(page)).toHaveCount(25)
  await open(page, 'list', '/?kind=list&empty=1')
  await expect(page.getByText('No records', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Set up a record' }).click()
  await expect(page.getByRole('heading', { name: fixtures.wizard!.schema.page.title.key, level: 1 })).toBeVisible()
  await guard.clean()
  await artifact(info, 'csv-export', { bytes: Buffer.byteLength(exported), rows: 1, eligibleBeforeSelection: 10, selectedBytes: Buffer.byteLength(selectedCSV), header: exported.split('\r\n')[0] })
})

test('row drawer has its own record, validation, dirty guard and parent state', async ({ page, guard }, info) => {
  await open(page, 'list')
  await page.getByRole('button', { name: 'Actions for rec_02' }).click()
  await page.getByText('Edit record', { exact: true }).click()
  const drawer = page.getByRole('dialog').first()
  const name = drawer.getByRole('textbox', { name: /^Name\b/ }).first()
  await expect(name).toHaveValue('Jules Okoro')
  await name.fill('')
  await drawer.locator('input[type=password]').first().fill('synthetic-only')
  const received = page.waitForResponse(response => response.url().includes('/api/action/form.save'))
  await drawer.getByRole('button', { name: 'Save changes' }).click()
  const snapshot = await (await received).json()
  expect(snapshot.controls.context.instance).toMatch(/^drawer:/)
  expect(snapshot.data.input).not.toHaveProperty('password')
  expect(snapshot.fieldErrors[0].input.property).toBe('name')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(drawer.getByText('Enter a name.', { exact: true }).first()).toBeVisible()
  await guard.clean()
  await name.fill('Edited directory record')
  await page.keyboard.press('Escape')
  const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog').filter({ hasText: /Discard changes/ })).last()
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: /keep|cancel|stay/i }).click()
  await expect(name).toHaveValue('Edited directory record')
  await drawer.getByRole('button', { name: 'Save changes' }).click()
  await expect(name).not.toHaveAttribute('aria-invalid', 'true')
  await page.keyboard.press('Escape')
  await expect(drawer).toHaveCount(0)
  await expect(table(page).getByText('Jules Okoro')).toBeVisible()
  await guard.clean()
  await page.getByRole('button', { name: 'Actions for rec_02' }).click()
  await page.getByText('Edit record', { exact: true }).click()
  await name.fill('')
  await drawer.getByRole('button', { name: 'Save changes' }).click()
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await guard.clean()
  await audit(page, info, 'drawer-validation')
})

test('million database rows, bounded responses, initial JS and local painted feedback', async ({ page, guard }, info) => {
  const initialJS = new Set<string>()
  page.on('request', request => { if (request.resourceType() === 'script') initialJS.add(request.url()) })
  const initial = page.waitForResponse(r => r.url().includes('/api/document/list'))
  await open(page, 'list', '/list.html')
  await expect(rows(page)).toHaveCount(25)
  await page.waitForLoadState('networkidle')
  const budget = await listBudget([...initialJS])
  await artifact(info, 'list-initial-javascript', budget)
  expect(budget.gzipBytes).toBeLessThanOrEqual(180000)
  const entries: Array<Record<string, unknown>> = []
  async function capture(label: string, response: Response, initial = false) {
    const raw = await response.body()
    const json = JSON.parse(raw.toString())
    const snapshot = initial ? JSON.parse(json.response) : json
    const keys = snapshot.data.rows.map((r: { key: string }) => r.key)
    const header = response.headers()
    entries.push({ label, responseBytes: raw.length, keys, total: snapshot.data.state.pagination.total,
      page: snapshot.data.state.pagination.page, hasNext: Boolean(snapshot.data.state.pagination.nextCursor),
      explain: JSON.parse(header['x-fixture-sql-plan']!), rowCount: keys.length,
      domRows: await rows(page).count(), domElements: await page.locator('*').count() })
    expect(keys.length).toBeLessThanOrEqual(25)
    expect(keys).toEqual(snapshot.controls.records.map((r: { key: string }) => r.key))
    for (const row of snapshot.controls.records) {
      expect(row.actions.every((a: { target: { parameters: Array<{ name: string; value: string }> } }) => a.target.parameters.find(p => p.name === 'record')?.value === row.key)).toBeTruthy()
    }
    expect(raw.length).toBeLessThan(100000)
    expect(await page.locator('*').count()).toBeLessThan(2200)
    expect(Number(header['x-fixture-page-rows'])).toBe(keys.length)
    return { keys, snapshot }
  }
  const start = await capture('initial', await initial, true)
  expect(start.snapshot.data.state.pagination.total).toBe(1000000)
  await expect(page.getByRole('navigation', { name: 'Record pagination' })).toContainText('1,000,000')
  const samples: Array<{ kind: string; ms: number; dispatchDelayMs: number; firstFrameMs: number; stateVisible: boolean; serverReplies: number }> = []
  async function sample(kind: 'selection' | 'input', input: string | boolean) {
    await page.evaluate(({ kind, input }) => {
      const target = document.querySelector(kind === 'input' ? 'input[type=search]' : 'input[aria-label="Select record rec_01"]')!
      const countReplies = () => performance.getEntriesByType('resource').filter(x => x.name.includes('/api/query')).length
      const startQueries = countReplies()
      const captured = new Promise(resolve => {
        target.addEventListener(kind === 'input' ? 'input' : 'click', event => {
          const began = event.timeStamp
          const dispatchDelayMs = performance.now() - began
          requestAnimationFrame(() => {
            const firstFrameMs = performance.now() - began
            const element = target as HTMLInputElement
            const stateVisible = kind === 'input' ? element.value === input && !!document.querySelector('button.ui-search-field-clear')
              : element.checked === input && Boolean(document.querySelector('.ui-bulkbar:not([hidden])')) === input
            requestAnimationFrame(() => resolve({ kind, ms: performance.now() - began, dispatchDelayMs, firstFrameMs, stateVisible, serverReplies: countReplies() - startQueries }))
          })
        }, { once: true, capture: true })
      })
      Object.assign(window, { __rendererPaint: captured })
    }, { kind, input })
    if (kind === 'input') await search(page).fill(String(input))
    else await page.getByRole('checkbox', { name: 'Select record rec_01', exact: true }).click()
    samples.push(await page.evaluate(() => (window as unknown as { __rendererPaint: Promise<typeof samples[number]> }).__rendererPaint))
  }
  for (const selected of [true, false, true, false]) await sample('selection', selected)
  for (const input of ['P', 'Pe', 'Per', 'Pers']) await sample('input', input)
  await artifact(info, 'local-feedback', { method: 'trusted input/click event.timeStamp to second requestAnimationFrame; committed UI checked at first frame', samples, maxMs: 100 })
  for (const observation of samples) {
    expect(observation.stateVisible).toBe(true)
    expect(observation.serverReplies).toBe(0)
    expect.soft(observation.ms, 'Every local feedback sample must meet the 100 ms budget').toBeLessThanOrEqual(100)
  }
  const queryResponse = () => page.waitForResponse(r => new URL(r.url()).pathname === '/api/query')
  await expect(table(page).getByText('Ari Morgan')).toHaveCount(0)
  let pending = queryResponse()
  await search(page).fill('')
  await pending
  await expect(table(page).getByText('Ari Morgan')).toBeVisible()
  pending = queryResponse()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(table(page).getByText('Ari Morgan')).toHaveCount(0)
  const next = await capture('keyset-next', await pending)
  expect(next.keys.some((key: string) => start.keys.includes(key))).toBe(false)
  expect(next.snapshot.data.state.pagination.page).toBe(2)
  expect(entries[entries.length - 1]?.explain).toEqual(expect.arrayContaining([expect.stringMatching(/SEARCH records USING INDEX records_name/)]))
  pending = queryResponse()
  await page.getByRole('button', { name: 'Previous', exact: true }).click()
  await expect(table(page).getByText('Ari Morgan')).toBeVisible()
  expect((await capture('keyset-previous', await pending)).keys).toEqual(start.keys)
  pending = queryResponse()
  await table(page).getByRole('button', { name: /Name/i }).first().click()
  await expect(rows(page).first()).toContainText('Sam Reed')
  const sorted = await capture('sort-name-descending', await pending)
  expect(sorted.snapshot.data.state.sort[0].direction).toBe('desc')
  pending = queryResponse()
  await search(page).fill('Person 0999999')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText('Person 0999999')
  expect((await capture('far-record-search', await pending)).keys).toEqual(['rec_999999'])
  expect(entries[entries.length - 1]?.explain).toEqual(expect.arrayContaining([expect.stringMatching(/SEARCH records USING INDEX records_name/)]))
  pending = queryResponse()
  await page.getByLabel('Record status', { exact: true }).selectOption('pending')
  await pending.then(response => capture('far-record-with-filter', response))
  await expect(rows(page)).toContainText('Person 0999999')
  pending = queryResponse()
  await page.getByLabel('Record status', { exact: true }).selectOption('active')
  await expect(page.getByText('No matching records', { exact: true })).toBeVisible()
  expect((await capture('filtered-empty', await pending)).keys).toEqual([])
  const db = await (await page.request.get('/__renderer/health')).json()
  expect(db.records).toBe(1000000)
  await artifact(info, 'million-row', { database: db, browser: page.context().browser()?.version(), node: process.version, platform: process.platform, fixture: 'fixture.records.list', initialJS: budget, samples, entries })
  await guard.clean()
})

test('settings accepts complete validations and wizard checks steps before finish', async ({ page, guard }, info) => {
  await open(page, 'settings')
  const settingsName = page.getByRole('textbox', { name: /^Directory name/ })
  await settingsName.fill('')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(settingsName).toHaveAttribute('aria-invalid', 'true')
  await settingsName.fill('Sample directory')
  const saved = page.waitForResponse(r => r.url().includes('/api/action/settings.save') && r.status() === 200)
  await page.getByRole('button', { name: 'Save settings' }).click()
  expect((await (await saved).json()).fieldErrors).toEqual([])
  await page.reload()
  await expect(settingsName).toHaveValue('Sample directory')
  await open(page, 'wizard')
  const wizardName = page.getByRole('textbox', { name: /^Name/ })
  await wizardName.fill('')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(wizardName).toHaveAttribute('aria-invalid', 'true')
  await wizardName.fill('Wizard sample')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByLabel('Enable record')).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Wizard sample', { exact: true })).toBeVisible()
  const finish = page.waitForResponse(r => r.url().includes('/api/action/wizard.save') && r.status() === 200)
  await page.getByRole('button', { name: 'Finish setup' }).click()
  const completed = await (await finish).json()
  expect(completed.data.input.name).toBe('Wizard sample')
  expect(completed.fieldErrors).toEqual([])
  await guard.clean()
  await audit(page, info, 'wizard-review')
})
