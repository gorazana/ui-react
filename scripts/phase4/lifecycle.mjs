import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { assertKitResolution } from './resolution.mjs'

const { values } = parseArgs({ options: { pm: { type: 'string' } } })
assert.ok(['npm', 'pnpm'].includes(values.pm), 'Use --pm npm or --pm pnpm')
const pm = values.pm
const kitRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const revisions = JSON.parse(readFileSync(join(kitRoot, 'scripts/phase4/revisions.json'), 'utf8'))
for (const name of ['core', 'kit', 'defender', 'tenancy']) assert.match(revisions[name].commit, /^[a-f0-9]{40}$/)
assert.ok(['pre-merge-rehearsal', 'merged-release-acceptance'].includes(revisions.scope))
if (revisions.scope === 'merged-release-acceptance') assert.match(revisions.core.release, /^v\d+\.\d+\.\d+$/)
const output = join(kitRoot, 'test-results/phase4', pm)
mkdirSync(output, { recursive: true })
const proofRoot = mkdtempSync(join(tmpdir(), `gorazana-phase4-${pm}-`))
const bin = join(proofRoot, 'bin')
mkdirSync(bin)
const env = { ...process.env, GOBIN: bin, GOWORK: 'off', GOTOOLCHAIN: 'local', GIT_TERMINAL_PROMPT: '0' }
const summary = { result: 'running', scope: revisions.scope, manager: pm, revisions, commands: [], checks: [] }
let sequence = 0

function run(label, command, args, cwd = proofRoot, extraEnv = {}) {
  const filename = `${String(++sequence).padStart(2, '0')}-${label}.log`
  const path = join(output, filename)
  const fd = openSync(path, 'w')
  const started = Date.now()
  console.log(`${pm}: ${label}`)
  let result
  try {
    result = spawnSync(command, args, { cwd, env: { ...env, ...extraEnv }, stdio: ['ignore', fd, fd] })
  } finally {
    closeSync(fd)
  }
  summary.commands.push({ label, command, args, log: filename, status: result.status, milliseconds: Date.now() - started })
  const text = readFileSync(path, 'utf8')
  if (result.error || result.status !== 0) {
    console.error(text.slice(-12000))
    throw result.error ?? new Error(`${label} failed with status ${result.status}`)
  }
  return text.trim()
}

function json(path) { return JSON.parse(readFileSync(path, 'utf8')) }
function digest(path) { return createHash('sha256').update(readFileSync(path)).digest('hex') }
function selectedModule(app, name, label) {
  const selected = JSON.parse(run(label, 'go', ['list', '-m', '-json', name], app))
  assert.equal(selected.Replace, undefined, `${name} must use its published module without a replacement`)
  return selected
}

function moduleOrigin(app, selected, commit, label) {
  const resolved = JSON.parse(run(label, 'go', ['mod', 'download', '-json', `${selected.Path}@${selected.Version}`], app))
  assert.equal(resolved.Origin?.Hash, commit, `${selected.Path} must resolve to its recorded immutable commit`)
  return { version: selected.Version, origin: resolved.Origin }
}

function snapshot(app) {
  const lock = json(join(app, 'gorazana.ui.lock.json'))
  const coreLock = json(join(app, 'modules.lock.json'))
  const ledger = join(app, '.gorazana/packages.json')
  const packages = existsSync(ledger) ? json(ledger).packages : {}
  const optional = ['.gorazana/packages.json', 'bootstrap/retired.go', pm === 'npm' ? 'pnpm-lock.yaml' : 'package-lock.json']
  const paths = ['gorazana.ui.lock.json', 'package.json', pm === 'npm' ? 'package-lock.json' : 'pnpm-lock.yaml',
    'go.mod', 'go.sum', 'tsconfig.json', 'tygo.yaml', 'modules.lock.json', 'bootstrap/modules.go', ...optional,
    ...Object.keys(lock.managedFiles), ...Object.keys(coreLock.publication?.files ?? {}),
    ...Object.entries(packages).flatMap(([key, record]) => [
      ...Object.keys(record.files).map(path => join('modules', record.group, key, path)),
      ...Object.keys(record.targetFiles ?? {}),
    ])]
  return Object.fromEntries([...new Set(paths)].sort().map(path => {
    assert.ok(!isAbsolute(path) && !relative(app, resolve(app, path)).startsWith('..'), `Unsafe managed path: ${path}`)
    if (optional.includes(path) && !existsSync(join(app, path))) return [path, null]
    return [path, digest(join(app, path))]
  }))
}

function checkIdentity(app, coreVersion, label) {
  const lock = json(join(app, 'gorazana.ui.lock.json'))
  assert.equal(lock.packageManager, pm)
  assert.equal(lock.npm.commit, revisions.kit.commit)
  assert.equal(lock.go.commit, revisions.kit.commit)
  assert.equal(lock.kit.buildId, revisions.kit.build)
  const core = selectedModule(app, 'github.com/gorazana/core', `${label}-core-module`)
  assert.equal(core.Version, coreVersion)
  const goravel = selectedModule(app, 'github.com/goravel/framework', `${label}-goravel-module`)
  assert.equal(goravel.Version, 'v1.18.0')
  const kit = selectedModule(app, 'github.com/gorazana/ui-react', `${label}-kit-module`)
  assert.equal(kit.Version, lock.go.version)
  const kitOrigin = moduleOrigin(app, kit, revisions.kit.commit, `${label}-kit-origin`)
  const pkg = json(join(app, 'package.json'))
  assert.ok(pkg.packageManager.startsWith(`${pm}@`))
  const kitReference = `git+https://github.com/gorazana/ui-react.git#${revisions.kit.commit}`
  assert.equal(pkg.dependencies['@gorazana/ui-react'], kitReference)
  const kitResolution = pm === 'npm'
    ? json(join(app, 'package-lock.json')).packages['node_modules/@gorazana/ui-react'].resolved
    : JSON.parse(run(`${label}-pnpm-resolution`, 'pnpm', ['list', '@gorazana/ui-react', '--depth', '0', '--json'], app))[0]
      .dependencies['@gorazana/ui-react'].resolved
  assertKitResolution(kitResolution, revisions.kit.commit)
  assert.equal(existsSync(join(app, pm === 'npm' ? 'pnpm-lock.yaml' : 'package-lock.json')), false)
  assert.match(json(join(app, 'node_modules/react/package.json')).version, /^19\./)
  assert.match(json(join(app, 'node_modules/@inertiajs/react/package.json')).version, /^3\./)
  assert.ok(existsSync(join(app, 'public/build/.vite/manifest.json')))
  return { lock, core: core.Version, goravel: goravel.Version, kit: kitOrigin, kitResolution, packageManager: pkg.packageManager }
}

function idempotency(cli, app, label) {
  const before = snapshot(app)
  run(`${label}-ui-use`, cli, ['ui', 'use', 'react', '--dir', app, '-n'])
  const after = snapshot(app)
  assert.deepEqual(after, before, `${label}: repeated UI selection changed dependencies or managed files`)
  summary.checks.push({ name: `${label} idempotency`, files: Object.keys(before).length, hashes: after })
}

try {
  summary.sourceCommit = run('acceptance-source', 'git', ['rev-parse', 'HEAD'], kitRoot)
  summary.tools = {
    go: run('go-version', 'go', ['version']), node: process.version,
    npm: run('npm-version', 'npm', ['--version']), pnpm: run('pnpm-version', 'pnpm', ['--version']),
  }
  assert.match(summary.tools.go, /^go version go1\.26\.11 /)
  assert.match(summary.tools.node, /^v22\./, 'Application acceptance requires Node 22')
  assert.equal(summary.tools.pnpm, '10.11.0')
  // Final acceptance selects the stable release name while anchoring its
  // origin to the recorded immutable commit. Rehearsals select a commit.
  const coreQuery = revisions.core.release ?? revisions.core.commit
  const core = JSON.parse(run('resolve-core', 'go', ['list', '-m', '-json', `github.com/gorazana/core@${coreQuery}`]))
  assert.equal(core.Origin?.Hash, revisions.core.commit, 'Core must resolve to the recorded immutable commit')
  if (revisions.core.release) {
    assert.equal(core.Version, revisions.core.release, 'Final acceptance must install the actual stable Core release')
  }
  run('install-cli', 'go', ['install', `github.com/gorazana/core/cmd/gorazana@${core.Version}`])
  const cli = join(bin, 'gorazana')
  summary.cli = run('cli-version', cli, ['--version'])

  const existing = join(proofRoot, 'existing')
  run('create-existing-app', cli, ['new', existing, '--pm', pm, '--skip-frontend', '-n'])
  run('select-existing-ui', cli, ['ui', 'use', 'react', '--dir', existing, '-n'])
  idempotency(cli, existing, 'existing-app')
  summary.existing = checkIdentity(existing, core.Version, 'existing')

  const app = join(proofRoot, 'described')
  run('create-ui-app', cli, ['new', app, '--pm', pm, '--storage', 'sqlite', '--profile', 'bare', '--ui', 'react', '-n'])
  idempotency(cli, app, 'new-app')
  // The described fixture's page permission is InstallationOnly. Core v0.9.0
  // enforces a permission's declared realm, and without a tenancy.tenants
  // provider every host enters tenant 1, so no account can hold it (ADR-23
  // R59.8.3, R63.1). Tenancy serves the installation realm the operator
  // signs in to; Defender then seeds that operator (R59.6, R63.1).
  run('add-tenancy', cli, ['add', `github.com/gorazana/tenancy@${revisions.tenancy.commit}`, '--dir', app, '-n'])
  run('add-defender', cli, ['add', `github.com/gorazana/defender@${revisions.defender.commit}`, '--dir', app, '-n'])
  run('add-described-fixture', cli, ['add', `github.com/gorazana/ui-react/fixtures/described-module@${revisions.kit.commit}`, '--dir', app, '-n'])
  assert.ok(readFileSync(join(app, 'ui/generated/registry.ts'), 'utf8').includes('described_fixture.records.list'))
  idempotency(cli, app, 'installed-fixture')
  summary.installed = checkIdentity(app, core.Version, 'installed')
  const defender = selectedModule(app, 'github.com/gorazana/defender', 'defender-module')
  summary.installed.defender = moduleOrigin(app, defender, revisions.defender.commit, 'defender-origin')
  const tenancy = selectedModule(app, 'github.com/gorazana/tenancy', 'tenancy-module')
  summary.installed.tenancy = moduleOrigin(app, tenancy, revisions.tenancy.commit, 'tenancy-origin')
  const fixture = selectedModule(app, 'github.com/gorazana/ui-react/fixtures/described-module', 'fixture-module')
  summary.installed.fixture = moduleOrigin(app, fixture, revisions.kit.commit, 'fixture-origin')
  run('browser-installed', process.execPath, [join(kitRoot, 'scripts/phase4/browser.mjs'), '--app', app,
    '--output', join(output, 'installed'), '--port', '4173', '--mode', 'installed'], kitRoot)
  summary.browser = json(join(output, 'installed/summary.json'))
  assert.equal(summary.browser.result, 'pass')

  run('remove-described-fixture', cli, ['remove', 'described_fixture', '--dir', app, '-n'])
  idempotency(cli, app, 'removed-fixture')
  // Removal retains data-history metadata, but the active module and imports
  // must be absent. A retired-name record is not an installed package.
  assert.equal(json(join(app, 'modules.lock.json')).modules.described_fixture, undefined)
  assert.equal(json(join(app, '.gorazana/packages.json')).packages.described_fixture, undefined)
  for (const path of ['bootstrap/modules.go', 'ui/generated/registry.ts', 'internal/uiassets/wire/wire_gen.go', 'go.mod']) {
    assert.ok(!readFileSync(join(app, path), 'utf8').includes('described_fixture') &&
      !readFileSync(join(app, path), 'utf8').includes('ui-react/fixtures/described-module'), `${path} still references the removed fixture`)
  }
  run('build-after-removal', cli, ['build', '--dir', app, '-n'])
  summary.removed = checkIdentity(app, core.Version, 'removed')
  const remainingDefender = selectedModule(app, 'github.com/gorazana/defender', 'remaining-defender-module')
  summary.removed.defender = moduleOrigin(app, remainingDefender, revisions.defender.commit, 'remaining-defender-origin')
  const remainingTenancy = selectedModule(app, 'github.com/gorazana/tenancy', 'remaining-tenancy-module')
  summary.removed.tenancy = moduleOrigin(app, remainingTenancy, revisions.tenancy.commit, 'remaining-tenancy-origin')
  run('browser-removed', process.execPath, [join(kitRoot, 'scripts/phase4/browser.mjs'), '--app', app,
    '--output', join(output, 'removed'), '--port', '4173', '--mode', 'removed'], kitRoot)
  summary.removalBrowser = json(join(output, 'removed/summary.json'))
  assert.equal(summary.removalBrowser.result, 'pass')
  summary.result = 'pass'
  console.log(`${pm}: ${revisions.scope} passed`)
} catch (error) {
  summary.result = 'fail'
  summary.error = error.stack ?? String(error)
  console.error(summary.error)
  process.exitCode = 1
} finally {
  writeFileSync(join(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
  rmSync(proofRoot, { recursive: true, force: true })
}
