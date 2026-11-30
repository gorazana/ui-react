import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const kit = fileURLToPath(new URL('../', import.meta.url))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const packageName = '@gorazana/ui-react'

function run(command, args, cwd = kit) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', windowsHide: true })
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? '')
    process.stderr.write(result.stderr ?? '')
    throw result.error ?? new Error(command + ' ' + args[0] + ' failed with exit ' + result.status)
  }
  return result.stdout.trim()
}

const revision = run('git', ['rev-parse', '--verify', '--end-of-options', (process.argv[2] ?? 'HEAD') + '^{commit}'])
assert.match(revision, /^[0-9a-f]{40}$/)
assert.equal(run('git', ['ls-tree', '-r', revision, '--', 'dist', 'node_modules']), '', 'The candidate must prepare from sources alone')
const candidate = JSON.parse(run('git', ['show', revision + ':package.json']))
assert.equal(candidate.name, packageName)
assert.ok(candidate.scripts?.prepare, 'The candidate needs a prepare lifecycle')

const scratch = await mkdtemp(join(tmpdir(), 'gorazana-git-install-'))
try {
  const remote = join(scratch, 'kit.git')
  const consumer = join(scratch, 'consumer')
  // --no-local forces a Git transport copy and avoids sharing worktree files or
  // object hardlinks. Each run uses a fresh URL and an exact Git object ID.
  run('git', ['clone', '--bare', '--no-local', kit, remote])
  run('git', ['cat-file', '-e', revision + '^{commit}'], remote)
  const dependencySource = 'git+' + pathToFileURL(remote).href + '#' + revision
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
  run(npm, ['install', '--no-audit', '--no-fund', '--foreground-scripts'], consumer)

  const lock = JSON.parse(await readFile(join(consumer, 'package-lock.json'), 'utf8'))
  assert.equal(lock.packages[''].dependencies[packageName], dependencySource)
  assert.match(lock.packages['node_modules/' + packageName]?.resolved ?? '', /^git\+file:/)
  assert.ok(lock.packages['node_modules/' + packageName].resolved.endsWith('#' + revision), 'npm lock must resolve the candidate commit')

  const installed = join(consumer, 'node_modules', packageName)
  const { readInstallManifest, workspaceShim } = await import(pathToFileURL(join(installed, 'install/vite.mjs')).href)
  const install = readInstallManifest()
  assert.equal(install.version, candidate.version)
  const board = install.plugins.find(plugin => plugin.id === 'react.workspace.task_board')
  assert.ok(board)
  const modulePath = 'modules/group/proof'
  const module = join(consumer, modulePath)
  await mkdir(join(module, 'ui/react/admin'), { recursive: true })
  await writeFile(join(module, 'module.json'), JSON.stringify({ ui: { react: ['admin/Board'] } }))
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
import { Button } from '@gorazana/ui-react'
import { createDescribedPage } from '@gorazana/ui-react/renderers'
import type { WorkspaceLoader } from 'virtual:gorazana/react-specials'

export function startReactKit({ workspaceLoaders, specialPages }: {
  workspaceLoaders: Readonly<Record<string, WorkspaceLoader | undefined>>
  specialPages: Readonly<Record<string, { readonly load: WorkspaceLoader } | undefined>>
}) {
  const board = specialPages['${modulePath}/admin/Board']
  if (!board) throw Error('The declared module workspace was not discovered')
  Object.assign(globalThis, { proof: { Button, createDescribedPage, workspaceLoaders, board } })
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
    scope: 'pristine local Git remote installed by npm and compiled by Vite',
    revision, node: process.version, npm: run(npm, ['--version']),
    package: packageName, version: install.version, contractDigest: install.clientContractDigest,
    entry, workspaceChunks: install.plugins.length,
  }, null, 2))
} finally {
  await rm(scratch, { recursive: true, force: true })
}
