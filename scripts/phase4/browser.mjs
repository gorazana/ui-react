import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { basename, isAbsolute, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const usage = 'node scripts/phase4/browser.mjs --app ABS_APP --output ABS_EVIDENCE --port PORT --mode installed|removed'
const args = process.argv.slice(2)
const options = {}
for (let index = 0; index < args.length; index += 2) {
  const key = args[index]?.replace(/^--/, '')
  assert.ok(args[index]?.startsWith('--') && ['app', 'output', 'port', 'mode'].includes(key) &&
    args[index + 1] && !Object.hasOwn(options, key), usage)
  options[key] = args[index + 1]
}
assert.ok(isAbsolute(options.app ?? '') && isAbsolute(options.output ?? ''), usage)
assert.ok(['installed', 'removed'].includes(options.mode), usage)
assert.match(options.port ?? '', /^\d+$/, usage)
const port = Number(options.port)
assert.ok(port > 0 && port <= 65535, usage)
const { app, output, mode } = options
const origin = `http://127.0.0.1:${port}`
const listPath = '/described_fixture/records'
const pageID = 'described_fixture.records.list'
const schemaPath = `/__gorazana/ui/schema/${pageID}`
const password = 'Browser-fixture-only-731!'
const productionCSP = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'"
const rows = {
  flora: { key: 'flora', name: 'Flora Lane', category: 'Operations' },
  idris: { key: 'idris', name: 'Idris Reed', category: 'Support' },
  sasha: { key: 'sasha', name: 'Sasha Chen', category: 'Operations' },
}
const summary = { schema: 1, mode, result: 'running', startedAt: new Date().toISOString(), scenarios: [] }
const abort = new AbortController()
let server, serverDone, serverStatus, serverError, serverLog, serverDirectory, browser

const redact = value => String(value).replaceAll(password, '[synthetic password omitted]')
const errorText = error => redact(error?.stack ?? error).slice(0, 12000)
const json = (name, value) => writeFile(join(output, name), JSON.stringify(value, null, 2) + '\n')
const readJSON = async path => JSON.parse(await readFile(path, 'utf8'))
const digest = value => createHash('sha256').update(value).digest('hex')
function command(name, args) {
  const result = spawnSync(name, args, { cwd: app, encoding: 'utf8', windowsHide: true, timeout: 30_000 })
  if (result.status !== 0) throw result.error ?? new Error(`${name} ${args[0]} failed: ${redact(result.stderr)}`)
  return result.stdout.trim()
}
function urlLabel(value) {
  const url = new URL(value, origin)
  return url.origin === origin ? url.pathname + url.search : url.origin + url.pathname
}
async function identities() {
  const [ui, modules, pkg, react, inertia, embedded, installed] = await Promise.all([
    readJSON(join(app, 'gorazana.ui.lock.json')), readJSON(join(app, 'modules.lock.json')),
    readJSON(join(app, 'package.json')), readJSON(join(app, 'node_modules/react/package.json')),
    readJSON(join(app, 'node_modules/@inertiajs/react/package.json')),
    readFile(join(app, 'internal/uiassets/client-manifest.json')),
    readFile(join(app, 'node_modules/@gorazana/ui-react/dist/renderers/generated/manifest.json')),
  ])
  const mod = JSON.parse(command('go', ['mod', 'edit', '-json']))
  const required = Object.fromEntries((mod.Require ?? []).map(item => [item.Path, item.Version]))
  const selected = key => {
    const entry = modules.modules?.[key]
    return entry && { version: entry.version, group: entry.group, ref: entry.source?.ref, commit: entry.source?.commit }
  }
  const result = {
    appModule: mod.Module.Path, node: process.version, go: command('go', ['env', 'GOVERSION']),
    packageManager: pkg.packageManager, uiPackageManager: ui.packageManager,
    core: { version: required['github.com/gorazana/core'], publication: modules.publication?.version,
      ref: modules.source?.ref, commit: modules.source?.commit },
    goravel: required['github.com/goravel/framework'], react: react.version, inertia: inertia.version,
    kit: { identity: ui.kit, npmCommit: ui.npm?.commit, goCommit: ui.go?.commit, goVersion: ui.go?.version },
    defender: { ...selected('access'), goVersion: required['github.com/gorazana/defender'] },
    fixture: { ...selected('described_fixture'), goVersion: required['github.com/gorazana/ui-react/fixtures/described-module'] },
    replacedModules: (mod.Replace ?? []).map(item => item.Old.Path),
    embeddedManifestSHA256: digest(embedded), installedManifestSHA256: digest(installed),
  }
  summary.identities = result
  assert.equal(result.go, 'go1.26.11', 'The server must run the pinned Go toolchain on PATH')
  assert.equal(result.goravel, 'v1.18.0')
  assert.match(result.react, /^19\./)
  assert.match(result.inertia, /^3\./)
  assert.match(result.kit.npmCommit ?? '', /^[a-f0-9]{40}$/)
  assert.equal(result.kit.npmCommit, result.kit.goCommit)
  assert.equal(result.embeddedManifestSHA256, result.installedManifestSHA256, 'Startup must embed the installed shipped manifest')
  return mod.Module.Path
}

async function startServer(modulePath) {
  // Refuse an occupied port so a pre-existing application cannot satisfy readiness.
  await new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(port, '127.0.0.1', () => probe.close(resolve))
  })
  serverDirectory = await mkdtemp(join(app, '.phase4-browser-'))
  const template = await readFile(new URL('./server_test.go.tmpl', import.meta.url), 'utf8')
  assert.equal(template.split('__BOOTSTRAP_IMPORT__').length, 2)
  const source = template.replace('__BOOTSTRAP_IMPORT__', JSON.stringify(`${modulePath}/bootstrap`))
  await writeFile(join(serverDirectory, 'server_test.go'), source)
  await writeFile(join(output, 'server-fixture.go'), source)
  // The generated browser package list (ADR-23 R59.6) is used as written by
  // gorazana add/remove; the fixture shares its package name.
  const packages = await readFile(join(app, 'tests/browser/packages_test.go'), 'utf8')
  assert.ok(packages.startsWith('// Code generated by gorazana; DO NOT EDIT.\n\npackage browser_test\n'),
    'tests/browser/packages_test.go must be the generated browser package list')
  await writeFile(join(serverDirectory, 'packages_test.go'), packages)
  await writeFile(join(output, 'server-packages.go'), packages)
  serverLog = createWriteStream(join(output, 'server.log'))
  serverLog.on('error', error => {
    serverError = error
    abort.abort(error)
    void browser?.close().catch(() => {})
  })
  await new Promise((resolve, reject) => {
    serverLog.once('open', resolve)
    serverLog.once('error', reject)
  })
  const argv = ['test', `./${basename(serverDirectory)}`, '-run', '^TestPhase4BrowserServer$', '-count=1', '-timeout=0']
  summary.server = { command: ['go', ...argv], port, bootstrap: `${modulePath}/bootstrap` }
  server = spawn('go', argv, {
    cwd: app, detached: process.platform !== 'win32', windowsHide: true,
    env: { ...process.env, GOWORK: 'off', GOTOOLCHAIN: 'local', APP_ENV: 'testing',
      APP_KEY: '0123456789abcdef0123456789abcdef', STARTER_E2E_SERVER: '1',
      STARTER_E2E_PORT: String(port), GORAZANA_PHASE4_MODE: mode },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  server.stdout.pipe(serverLog, { end: false })
  server.stderr.pipe(serverLog, { end: false })
  server.once('error', error => { serverError = error })
  serverDone = new Promise(resolve => server.once('close', (code, signal) => {
    serverStatus = { code, signal }
    resolve()
  }))
  const deadline = Date.now() + 300_000
  while (Date.now() < deadline) {
    abort.signal.throwIfAborted()
    if (serverError || serverStatus) throw serverError ?? new Error(`Browser server exited before readiness: ${JSON.stringify(serverStatus)}; see server.log`)
    try {
      const response = await fetch(`${origin}/login`, { redirect: 'manual', signal: AbortSignal.timeout(1500) })
      await response.body?.cancel()
      if (response.status === 200) return
    } catch { /* Compilation and database setup precede the listener. */ }
    await delay(250, undefined, { signal: abort.signal })
  }
  throw new Error('Browser server did not serve /login within five minutes; see server.log')
}
async function stopServer() {
  if (!server?.pid) return
  const signal = name => {
    try {
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { windowsHide: true })
      else process.kill(-server.pid, name)
    } catch (error) { if (error.code !== 'ESRCH') throw error }
  }
  signal('SIGTERM')
  await Promise.race([serverDone, delay(5000)])
  // Kill the group even if the go parent has exited but a descendant remains.
  signal('SIGKILL')
  await Promise.race([serverDone, delay(5000)])
  summary.server.exit = serverStatus ?? { error: 'process close was not observed' }
}

async function guard(page, report) {
  report.problems = { page: [], console: [], http: [], csp: [] }
  const expected = new Map()
  page.on('pageerror', error => report.problems.page.push(errorText(error)))
  page.on('console', message => {
    if (message.type() !== 'error') return
    const url = message.location().url
    if (message.text().startsWith('Failed to load resource') && expected.has(url)) return
    report.problems.console.push({ text: redact(message.text()), url: url && urlLabel(url) })
  })
  page.on('response', response => {
    if (response.status() >= 400 && expected.get(response.url()) !== response.status()) {
      report.problems.http.push({ url: urlLabel(response.url()), status: response.status() })
    }
  })
  await page.addInitScript(() => {
    window.__phase4CSP = []
    document.addEventListener('securitypolicyviolation', event => {
      window.__phase4CSP.push({ directive: event.effectiveDirective, blocked: event.blockedURI, disposition: event.disposition })
      // Console evidence survives a document navigation, including login.
      console.error('Phase 4 CSP violation:', event.effectiveDirective, event.blockedURI, event.disposition)
    })
  })
  return {
    allow(path, status) { expected.set(new URL(path, origin).href, status) },
    async check() {
      report.problems.csp = await page.evaluate(() => window.__phase4CSP ?? [])
      assert.deepEqual(report.problems, { page: [], console: [], http: [], csp: [] }, 'No browser, HTTP or CSP errors')
    },
  }
}
function checkCSP(response) {
  assert.ok(response, 'A real HTTP response is required')
  assert.equal(response.headers()['content-security-policy'], productionCSP, 'Exact Core production CSP')
}
function checkData(body, keys, search, page, total) {
  assert.deepEqual(body.data.rows, keys.map(key => rows[key]))
  assert.deepEqual(body.data.query, { search })
  assert.deepEqual(body.data.state.pagination, { mode: 'page_number', limit: 2, page, total })
  assert.deepEqual(body.data.state.sort, [])
  assert.deepEqual(body.data.state.visibleColumns, ['name', 'category'])
  assert.deepEqual(body.fieldErrors, [])
  assert.ok(body.schemaRef && body.controls)
}
async function visibleRows(page, keys) {
  const table = page.locator(`table[data-table="${pageID}"]`)
  if (!keys.length) {
    await expect(table).toBeHidden()
    await expect(page.getByText('No matching records', { exact: true })).toBeVisible()
    return
  }
  await expect(table).toBeVisible()
  for (const [key, row] of Object.entries(rows)) {
    const cell = table.getByText(row.name, { exact: true })
    if (keys.includes(key)) await expect(cell).toBeVisible()
    else await expect(cell).toHaveCount(0)
  }
}
async function capture(page, report, name, theme, viewport) {
  await expect(page.locator('.ui-described-page')).toHaveAttribute('aria-busy', 'false')
  await page.evaluate(async () => {
    await document.fonts.ready
    for (let pass = 0; pass < 2; pass++) {
      await Promise.all(document.getAnimations().filter(animation => animation.playState === 'running' &&
        Number.isFinite(animation.effect?.getComputedTiming().endTime)).map(animation => animation.finished.catch(() => {})))
    }
  })
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(theme)
  const appearance = await page.evaluate(() => ({
    title: document.title,
    titleElements: document.head.querySelectorAll('title').length,
    theme: document.documentElement.dataset.uiTheme,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
    prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
    viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth,
  }))
  assert.ok(['system', theme].includes(appearance.theme))
  assert.equal(appearance.prefersDark, theme === 'dark')
  assert.equal(appearance.viewport, viewport.width)
  assert.ok(appearance.document <= viewport.width + 2 && appearance.body <= viewport.width + 2, 'No document overflow')
  const prefix = `${report.name}-${name}`
  await page.screenshot({ path: join(output, `${prefix}.png`), fullPage: true, animations: 'disabled' })
  const axe = await new AxeBuilder({ page }).analyze()
  // Keep actionable rule/selector evidence without serializing form HTML,
  // which can contain a hidden session CSRF token in the workspace shell.
  const findings = items => items.map(item => ({ id: item.id, impact: item.impact,
    description: item.description, help: item.help, helpUrl: item.helpUrl,
    nodes: item.nodes.map(node => ({ target: node.target, failureSummary: node.failureSummary })) }))
  await json(`${prefix}-axe.json`, { violations: findings(axe.violations), incomplete: findings(axe.incomplete), passes: axe.passes.map(item => item.id) })
  report.states.push({ name, appearance, screenshot: `${prefix}.png`, axe: `${prefix}-axe.json`, violations: axe.violations.length })
  await expect(page).toHaveTitle(report.initial.title)
  await expect(page.locator('head > title')).toHaveCount(1)
  assert.deepEqual(axe.violations.map(item => ({ id: item.id, impact: item.impact, nodes: item.nodes.map(node => node.target) })), [], 'Full axe scan')
}
async function query(page, report, search, number, keys, total, action) {
  const [response] = await Promise.all([
    page.waitForResponse(response => {
      const url = new URL(response.url())
      return url.origin === origin && url.pathname === listPath && url.searchParams.get('format') === 'data' &&
        url.searchParams.get('q') === search && url.searchParams.get('page') === String(number)
    }, { timeout: 30_000 }), action(),
  ])
  assert.equal(response.request().method(), 'GET')
  assert.equal(response.status(), 200)
  assert.match(response.headers()['content-type'] ?? '', /^application\/json/)
  assert.equal(response.headers()['cache-control'], 'no-store')
  const body = await response.json()
  report.requests.push({ url: urlLabel(response.url()), status: response.status(), schemaRef: body.schemaRef, data: body.data })
  checkData(body, keys, search, number, total)
  assert.deepEqual(body.schemaRef, report.schemaRef)
  await visibleRows(page, keys)
}
async function installed(page, context, report, theme, viewport) {
  const schemaResponse = page.waitForResponse(response => new URL(response.url()).pathname === schemaPath, { timeout: 30_000 })
  const [documentResponse, schema] = await Promise.all([page.goto(listPath), schemaResponse])
  assert.equal(documentResponse.status(), 200)
  checkCSP(documentResponse)
  await expect(page.getByRole('heading', { name: 'Described fixture records', exact: true })).toBeVisible()
  const initial = await page.locator('script[data-page="app"]').evaluate(element => {
    const page = JSON.parse(element.textContent)
    return { component: page.component, title: page.props.title,
      ui: typeof page.props.ui === 'string' ? JSON.parse(page.props.ui) : page.props.ui }
  })
  assert.equal(initial.component, 'kit/DescribedPage')
  assert.equal(typeof initial.title, 'string')
  assert.ok(initial.title.trim(), 'The actual server response must supply a nonempty page title')
  checkData(initial.ui, ['flora', 'idris'], '', 1, 3)
  assert.equal(schema.status(), 200)
  const description = await schema.json()
  assert.deepEqual(description.ref, initial.ui.schemaRef)
  assert.equal(description.page.id, pageID)
  report.component = initial.component
  report.schemaRef = description.ref
  report.schema = { url: urlLabel(schema.url()), status: schema.status(), page: description.page.id }
  report.initial = { title: initial.title, schemaRef: initial.ui.schemaRef, data: initial.ui.data }
  report.csp = documentResponse.headers()['content-security-policy']
  await visibleRows(page, ['flora', 'idris'])
  await capture(page, report, 'initial', theme, viewport)
  // Numbered page buttons are hidden on phones; Next is visible at both sizes.
  await query(page, report, '', 2, ['sasha'], 3,
    () => page.getByRole('navigation', { name: 'Record pagination', exact: true })
      .getByRole('button', { name: 'Next', exact: true }).click())
  await capture(page, report, 'page-2', theme, viewport)
  const search = page.getByLabel('Search records', { exact: true })
  await query(page, report, 'Operations', 1, ['flora', 'sasha'], 2, async () => {
    await search.fill('Operations')
    await search.press('Enter')
  })
  await capture(page, report, 'search', theme, viewport)
  await query(page, report, 'No fixture matches this', 1, [], 0, async () => {
    await search.fill('No fixture matches this')
    await search.press('Enter')
  })
  await capture(page, report, 'empty', theme, viewport)
  await query(page, report, '', 1, ['flora', 'idris'], 3, () => search.fill(''))
  // Same-origin API requests share the real browser session and face the same Gate.
  const api = await context.request.get(`${listPath}?format=data`)
  assert.equal(api.status(), 200)
  checkData(await api.json(), ['flora', 'idris'], '', 1, 3)
  report.authorizedAPIStatus = api.status()
}
async function removed(page, context, report, watcher) {
  watcher.allow(listPath, 404)
  const response = await page.goto(listPath)
  assert.equal(response.status(), 404)
  checkCSP(response)
  const [data, schema] = await Promise.all([
    context.request.get(`${listPath}?format=data`), context.request.get(`${schemaPath}?version=2`),
  ])
  assert.equal(data.status(), 404)
  // Core Registry.Page returns ui.ErrNotFound; uihttp maps it to this 404.
  assert.equal(schema.status(), 404)
  assert.deepEqual(await schema.json(), { message: 'UI page not found.' })
  report.removed = { page: response.status(), data: data.status(), schema: schema.status() }
  report.csp = response.headers()['content-security-policy']
  await page.screenshot({ path: join(output, `${report.name}-removed.png`), fullPage: true })
}

async function run() {
  await mkdir(output, { recursive: true })
  try {
    const modulePath = await identities()
    await json('summary.json', summary)
    await startServer(modulePath)
    browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined })
    abort.signal.throwIfAborted()
    const loginContext = await browser.newContext({ baseURL: origin, viewport: { width: 1366, height: 900 } })
    loginContext.setDefaultTimeout(30_000)
    const loginPage = await loginContext.newPage()
    summary.login = { result: 'running' }
    const loginGuard = await guard(loginPage, summary.login)
    if (mode === 'installed') {
      summary.anonymous = []
      for (const path of [listPath, `${listPath}?format=data`, `${schemaPath}?version=2`]) {
        const response = await loginContext.request.get(path)
        summary.anonymous.push({ path, status: response.status() })
        assert.equal(response.status(), 403, 'Anonymous UI reads must remain denied')
      }
    }
    const loginDocument = await loginPage.goto('/login')
    assert.equal(loginDocument.status(), 200)
    checkCSP(loginDocument)
    await loginPage.getByLabel('Email address', { exact: true }).fill('browser@example.test')
    await loginPage.getByLabel('Password', { exact: true }).fill(password)
    const [answer] = await Promise.all([
      loginPage.waitForResponse(response => response.request().method() === 'POST' && new URL(response.url()).pathname === '/login'),
      loginPage.getByRole('button', { name: 'Sign in', exact: true }).click(),
    ])
    assert.ok(answer.status() >= 200 && answer.status() < 400, 'Ordinary login form succeeds')
    await loginPage.waitForURL(`${origin}/dashboard`)
    await expect(loginPage.locator('main').first()).toBeVisible()
    await loginGuard.check()
    summary.login = { ...summary.login, result: 'pass', method: 'POST /login', status: answer.status(), destination: '/dashboard' }
    // Never persist session cookies, local storage, CSRF props, or login traces.
    const storageState = await loginContext.storageState()
    await loginContext.close()
    for (const [size, viewport] of [['desktop', { width: 1366, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
      for (const theme of ['light', 'dark']) {
        abort.signal.throwIfAborted()
        const report = { name: `${size}-${theme}`, result: 'running', states: [], requests: [] }
        summary.scenarios.push(report)
        const context = await browser.newContext({ baseURL: origin, storageState, viewport, colorScheme: theme })
        context.setDefaultTimeout(30_000)
        const page = await context.newPage()
        const watcher = await guard(page, report)
        try {
          if (mode === 'installed') await installed(page, context, report, theme, viewport)
          else await removed(page, context, report, watcher)
          await watcher.check()
          report.result = 'pass'
        } catch (error) {
          report.result = 'fail'
          report.error = errorText(error)
          await watcher.check().catch(() => {})
          await page.screenshot({ path: join(output, `${report.name}-failed.png`), fullPage: true }).catch(() => {})
          throw error
        } finally {
          await context.close()
          await json('summary.json', summary)
        }
      }
    }
    assert.ok(!serverError && !serverStatus, 'The real application server must remain running through acceptance')
    summary.result = 'pass'
  } catch (error) {
    summary.result = 'fail'
    summary.error = errorText(error)
    process.exitCode = 1
    console.error(summary.error)
  } finally {
    await browser?.close().catch(() => {})
    await stopServer().catch(error => { summary.cleanupError = errorText(error); summary.result = 'fail'; process.exitCode = 1 })
    if (serverLog && !serverLog.destroyed) await new Promise(resolve => serverLog.end(resolve))
    if (serverDirectory) await rm(serverDirectory, { recursive: true, force: true })
    summary.finishedAt = new Date().toISOString()
    await json('summary.json', summary)
    console.log(`Phase 4 ${mode} browser acceptance: ${summary.result}; evidence: ${output}`)
  }
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  abort.abort(new Error(`Interrupted by ${signal}`))
  void browser?.close().catch(() => {})
})
await run()
