import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const kit = fileURLToPath(new URL('../', import.meta.url))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const packageName = '@gorazana/ui-react'

function run(command, args, cwd = kit, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', windowsHide: true })
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? '')
    process.stderr.write(result.stderr ?? '')
    throw result.error ?? new Error(command + ' ' + args[0] + ' failed with exit ' + result.status)
  }
  return result.stdout.trim()
}

const args = process.argv.slice(2)
const fromRemote = args.includes('--remote')
const revisions = args.filter(arg => arg !== '--remote')
assert.ok(revisions.length <= 1 && !revisions.some(arg => arg.startsWith('-')), 'Usage: verify-git-install.mjs [revision] [--remote]')
const revision = run('git', ['rev-parse', '--verify', '--end-of-options', (revisions[0] ?? 'HEAD') + '^{commit}'])
assert.match(revision, /^[0-9a-f]{40}$/)
assert.equal(run('git', ['ls-tree', '-r', revision, '--', 'dist', 'node_modules']), '', 'The candidate must prepare from sources alone')
const candidate = JSON.parse(run('git', ['show', revision + ':package.json']))
assert.equal(candidate.name, packageName)
assert.ok(candidate.scripts?.prepare, 'The candidate needs a prepare lifecycle')

const scratch = await mkdtemp(join(tmpdir(), 'gorazana-git-install-'))
try {
  const checkout = join(scratch, 'kit.git')
  const consumer = join(scratch, 'consumer')
  let source
  if (fromRemote) {
    source = new URL(candidate.repository.url)
    assert.ok(source.protocol === 'https:' && !source.username && !source.password && !source.search && !source.hash,
      'The published package must declare a plain HTTPS Git repository URL')
    run('git', ['init', '--bare', checkout])
    run('git', ['fetch', '--depth=1', '--no-tags', source.href, revision], checkout)
    assert.equal(run('git', ['rev-parse', 'FETCH_HEAD'], checkout), revision)
  } else {
    // A transport copy avoids sharing files and object hardlinks with the
    // candidate worktree. This mode also works with cached npm dependencies.
    run('git', ['clone', '--bare', '--no-local', kit, checkout])
    run('git', ['cat-file', '-e', revision + '^{commit}'], checkout)
    source = pathToFileURL(checkout)
  }
  const dependencySource = 'git+' + source.href + '#' + revision
  await mkdir(consumer)
  await writeFile(join(consumer, 'package.json'), JSON.stringify({
    private: true,
    type: 'module',
    dependencies: {
      [packageName]: dependencySource,
      ...Object.fromEntries(Object.keys(candidate.peerDependencies).map(name => [name, candidate.devDependencies[name]])),
    },
    devDependencies: Object.fromEntries(['@types/react', '@types/react-dom', 'typescript', 'vite'].map(name => [name, candidate.devDependencies[name]])),
  }, null, 2) + '\n')
  // A fresh cache in remote mode forces npm to acquire and prepare the
  // published source. Normal Git configuration owns authentication.
  const cache = fromRemote ? ['--cache', join(scratch, 'npm-cache')] : []
  run(npm, ['install', '--no-audit', '--no-fund', '--foreground-scripts', ...cache], consumer)

  // Go scans the application's installed npm tree during tidy/build. Prepared
  // frontend assets must not introduce Go packages under scoped node_modules.
  const goEnv = { ...process.env, GOWORK: 'off', GOTOOLCHAIN: 'local' }
  const goVersion = run('go', ['env', 'GOVERSION'], consumer, goEnv)
  assert.equal(goVersion, 'go1.26.11', 'Git installation verification requires Go 1.26.11')
  const goModule = 'example.com/gorazana-kit-consumer'
  await writeFile(join(consumer, 'go.mod'), `module ${goModule}\n\ngo 1.26.11\n`)
  await writeFile(join(consumer, 'main.go'), 'package main\n\nfunc main() {}\n')
  run('go', ['mod', 'tidy'], consumer, goEnv)
  run('go', ['build', './...'], consumer, goEnv)

  const lock = JSON.parse(await readFile(join(consumer, 'package-lock.json'), 'utf8'))
  assert.equal(lock.packages[''].dependencies[packageName], dependencySource)
  const resolved = new URL(lock.packages['node_modules/' + packageName].resolved)
  assert.ok(fromRemote ? ['git+https:', 'git+ssh:'].includes(resolved.protocol) : resolved.protocol === 'git+file:')
  assert.equal(resolved.hostname, source.hostname, 'npm must lock the selected Git host')
  assert.equal(resolved.pathname, source.pathname, 'npm must lock the selected Git repository')
  assert.equal(resolved.hash, '#' + revision, 'npm must resolve the candidate commit')

  const installed = join(consumer, 'node_modules', packageName)
  const { readInstallManifest, workspaceShim } = await import(pathToFileURL(join(installed, 'install/vite.mjs')).href)
  const install = readInstallManifest()
  assert.equal(install.version, candidate.version)
  const board = install.plugins.find(plugin => plugin.id === 'react.workspace.task_board')
  assert.ok(board)
  const modulePath = 'modules/group/proof'
  const module = join(consumer, modulePath)
  await mkdir(join(module, 'ui/react/admin'), { recursive: true })
  await writeFile(join(module, 'module.json'), JSON.stringify({ schema: 2, ui: { special: { react: ['admin/Board'] } } }))
  await writeFile(join(module, 'ui/react/manifest.json'), JSON.stringify({
    schema: 1, kit: 'react', pages: {
      'admin/Board': {
        plugin: board.id, version: board.version, type: board.typeRefs[0],
        entry: board.entry, contractDigest: board.contractDigest,
      },
    },
  }))
  await writeFile(join(module, 'ui/react/admin/Board.tsx'), workspaceShim(board.entry))

  const entry = 'core/resources/js/app.tsx'
  await mkdir(join(consumer, 'core/resources/js'), { recursive: true })
  await copyFile(join(installed, 'install/templates/app.tsx'), join(consumer, entry))
  await mkdir(join(consumer, 'ui/generated'), { recursive: true })
  await writeFile(join(consumer, 'ui/generated/application.ts'), `
import { createElement } from 'react'
import { Button } from '@gorazana/ui-react'
import { createDescribedPage, createReactRegistry, RendererSurface, type RendererHost, type RendererSession } from '@gorazana/ui-react/renderers'
import type * as Specials from 'virtual:gorazana/react-specials'

export function startReactKit({ workspaceLoaders, specialPages }: {
  workspaceLoaders: typeof Specials.workspaceLoaders
  specialPages: typeof Specials.specialPages
}) {
  const board = specialPages['${modulePath}/admin/Board']
  if (!board) throw Error('The declared module workspace was not discovered')
  const registry = createReactRegistry({ workspaceLoaders })
  const describedPage = (host: RendererHost) => createDescribedPage({ registry, host })
  const renderSession = (session: RendererSession) => createElement(RendererSurface, { session, withLayout: false })
  Object.assign(globalThis, { proof: { Button, describedPage, renderSession, board } })
}
`)
  await writeFile(join(consumer, 'ui/generated/vite-env.d.ts'), '/// <reference types="@gorazana/ui-react/vite-client" />\n')
  await writeFile(join(consumer, 'vite.config.mjs'), `
import { reactKit } from '@gorazana/ui-react/vite'
export default {
  plugins: [reactKit({ activeModules: [{ path: '${modulePath}' }] })],
  publicDir: false,
  build: { manifest: true, rollupOptions: { input: '${entry}' } },
}
`)
  await writeFile(join(consumer, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: 'ES2020', lib: ['ES2020', 'DOM', 'DOM.Iterable'],
      module: 'ESNext', moduleResolution: 'Bundler',
      jsx: 'react-jsx', strict: true, noEmit: true,
    },
    include: ['core/resources/js/app.tsx', 'ui/generated'],
  }))

  run(process.execPath, ['node_modules/typescript/bin/tsc'], consumer)
  run(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], consumer)
  const assets = JSON.parse(await readFile(join(consumer, 'dist/.vite/manifest.json'), 'utf8'))
  assert.equal(assets[entry]?.isEntry, true, 'The Core entry must survive Vite production compilation')
  assert.ok(assets[entry]?.css?.length > 0, 'The Core entry must load compiled kit CSS')
  const dynamic = Object.entries(assets).filter(([, asset]) => asset.isDynamicEntry)
  for (const plugin of install.plugins) {
    const specifier = './' + plugin.entry.slice(packageName.length + 1)
    const target = candidate.exports[specifier]
    const filename = (typeof target === 'string' ? target : target.import).replace(/^\.\//, '')
    assert.ok(dynamic.some(([key]) => key.endsWith('/' + filename)), 'Missing lazy production chunk for ' + plugin.id)
  }

  console.log(JSON.stringify({
    result: 'pass',
    scope: fromRemote ? 'published Git remote fetched and installed by npm with a fresh cache, then compiled by Vite and Go'
      : 'pristine local Git remote installed by npm and compiled by Vite and Go',
    ...(fromRemote ? { repository: source.href } : {}),
    revision, node: process.version, npm: run(npm, ['--version']), go: goVersion,
    goConsumer: { module: goModule, commands: ['go mod tidy', 'go build ./...'] },
    package: packageName, version: install.version, contractDigest: install.clientContractDigest,
    entry, workspaceChunks: install.plugins.length,
    checks: ['Git prepare from source', 'Go 1.26.11 toolchain', 'installed npm tree passes Go tidy and build',
      'exact revision in npm lock', 'installed manifest',
      'strict public registry and virtual loader composition', 'Core app entry and CSS', 'lazy workspace chunks'],
  }, null, 2))
} finally {
  await rm(scratch, { recursive: true, force: true })
}
