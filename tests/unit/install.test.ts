import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import manifestBase from '../../install/manifest.base.json'
import { materializeInstallManifest, parseUniqueJSON, validateInstallManifest } from '../../install/validation.mjs'
import { createRegistrySource, discoverReactSpecials, workspaceShim } from '../../install/vite.mjs'

const digest = '6f'.repeat(32)
const client = {
  kitId: 'gorazana.react',
  buildId: '0.3.0',
  contractDigest: digest,
  schemaVersions: [1, 2],
  types: manifestBase.plugins.map(plugin => ({ ref: plugin.typeRefs[0], family: 'page', optionsContract: digest })),
}

function fixtureManifest() {
  return materializeInstallManifest(client)
}

const temporaryRoots: string[] = []
afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true })
})

function createRoot() {
  const root = mkdtempSync(join(tmpdir(), 'gorazana-react-install-'))
  temporaryRoots.push(root)
  return root
}

function write(root: string, path: string, contents: string | object) {
  const output = join(root, path)
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, typeof contents === 'string' ? contents : JSON.stringify(contents))
}

function configureModule(root: string, path: string, page = 'admin/Board') {
  const plugin = fixtureManifest().plugins.find(plugin => plugin.id === 'react.workspace.task_board')!
  const binding = {
    plugin: plugin.id, version: plugin.version, type: plugin.typeRefs[0],
    contractDigest: digest, entry: plugin.entry,
  }
  write(root, path + '/module.json', { schema: 2, ui: { special: { react: [page] } } })
  write(root, path + '/ui/react/manifest.json', { schema: 1, kit: 'react', pages: { [page]: binding } })
  write(root, path + '/ui/react/' + page + '.tsx', workspaceShim(plugin.entry))
  return binding
}

describe('React install manifest', () => {
  it('pins the npm and Go contract with the seven shipped workspace types', () => {
    const manifest = fixtureManifest()
    expect(manifest.plugins).toHaveLength(7)
    expect(manifest.plugins.every(plugin => plugin.contractDigest === digest)).toBe(true)
    expect(validateInstallManifest(manifest, client)).toEqual(manifest)
    expect(manifest.schemaVersions).toEqual([1, 2])
    expect(manifest.go.package).toBe('github.com/gorazana/ui-react/contract')
    expect(manifest.inertiaComponent).toBe('kit/DescribedPage')
    expect(manifest.core).toBe('^0.9.0')
  })

  it('rejects unknown fields, unsupported majors, changed paths and mismatched contract identities', () => {
    const manifest = fixtureManifest()
    expect(() => validateInstallManifest({ ...manifest, extra: true }, client)).toThrow(/extra/)
    expect(() => validateInstallManifest({ ...manifest, schema: 2 }, client)).toThrow(/schema/)
    expect(() => validateInstallManifest({ ...manifest, clientManifest: '../wire.json' }, client)).toThrow(/clientManifest/)
    expect(() => validateInstallManifest({ ...manifest, kitId: 'gorazana.elsewhere' }, client)).toThrow(/kitId/)
    expect(() => validateInstallManifest({ ...manifest, schemaVersions: [2, 3] }, client)).toThrow(/schemaVersions/)
    expect(() => validateInstallManifest({ ...manifest, clientContractDigest: 'a'.repeat(64) }, client)).toThrow(/clientContractDigest/)
    expect(() => materializeInstallManifest({ ...client, buildId: '0.1.0' })).toThrow(/buildId/)
    expect(() => materializeInstallManifest({ ...client, types: client.types.slice(1) })).toThrow(/missing/)
    expect(() => materializeInstallManifest({ ...client, types: [...client.types, client.types[0]] })).toThrow(/duplicate/)
    const plugins = [{ ...manifest.plugins[0], dependencies: [{ id: 'react.workspace.other', version: 1 }] }, ...manifest.plugins.slice(1)]
    expect(() => validateInstallManifest({ ...manifest, plugins }, client)).toThrow(/dependencies/)
  })

  it('rejects duplicate JSON properties including escaped spellings', () => {
    expect(() => parseUniqueJSON('{"settings":{"id":1,"\\u0069d":2}}', 'test.json')).toThrow(/duplicate field.*id/)
    expect(parseUniqueJSON('{"settings":[{"id":1},{"id":2}],"id":3}', 'test.json')).toEqual({
      settings: [{ id: 1 }, { id: 2 }], id: 3,
    })
  })
})

describe('React special workspace discovery', () => {
  it('ignores inactive modules and gives ordinary described modules no special files', () => {
    const root = createRoot()
    write(root, 'modules/ordinary/module.json', { schema: 2, ui: { pages: true } })
    write(root, 'modules/inactive/ui/react/untrusted.jsx', 'arbitrary JSX')
    write(root, 'modules/examples/demo/ui/react/untrusted.jsx', 'arbitrary JSX')
    const manifest = fixtureManifest()
    expect(discoverReactSpecials({ root, activeModules: [{ path: 'modules/ordinary' }], manifest })).toEqual([])
    expect(() => discoverReactSpecials({ root, activeModules: [{ path: 'modules/examples/demo' }], manifest })).toThrow(/module path/)
  })

  it.each([
    { schema: 2 },
    { schema: 2, ui: {} },
    { schema: 2, ui: { pages: false } },
    { schema: 2, ui: { pages: true, special: {} } },
    { schema: 2, ui: { special: { react: [] } } },
    { schema: 2, ui: { special: { vue: ['Board'] } } },
  ])('allows schema-2 modules with no selected-kit specials: %j', metadata => {
    const root = createRoot()
    const path = 'modules/ordinary'
    write(root, path + '/module.json', metadata)
    expect(discoverReactSpecials({ root, activeModules: [{ path }], manifest: fixtureManifest() })).toEqual([])
  })

  it.each([
    [{ schema: 1, ui: { react: [] } }, /schema/],
    [{ ui: { special: { react: [] } } }, /schema/],
    [{ schema: 2, ui: { react: [] } }, /ui.react.*unknown/],
    [{ schema: 2, ui: { pages: 'true' } }, /ui.pages.*boolean/],
    [{ schema: 2, ui: { special: null } }, /ui.special.*object/],
    [{ schema: 2, ui: { special: { React: [] } } }, /kit/],
    [{ schema: 2, ui: { special: { react: 'Board' } } }, /special.react.*array/],
    [{ schema: 2, UI: { special: { react: [] } } }, /spelled ui/],
  ])('rejects replaced or malformed module UI metadata: %j', (metadata, message) => {
    const root = createRoot()
    const path = 'modules/ordinary'
    write(root, path + '/module.json', metadata)
    expect(() => discoverReactSpecials({ root, activeModules: [{ path }], manifest: fixtureManifest() })).toThrow(message)
  })

  it('sorts declared flat and grouped modules, emitting only finite trusted imports', () => {
    const root = createRoot()
    configureModule(root, 'modules/a_first', 'Board')
    configureModule(root, 'modules/group/z_last')
    const manifest = fixtureManifest()
    const activeModules = [{ path: 'modules/group/z_last' }, { path: 'modules/a_first' }]
    const bindings = discoverReactSpecials({ root, activeModules, manifest })
    expect(bindings.map(binding => binding.key)).toEqual(['modules/a_first/Board', 'modules/group/z_last/admin/Board'])
    const source = createRegistrySource(manifest, bindings)
    expect(source).toBe(createRegistrySource(manifest, [...bindings].reverse()))
    expect(source.match(/import\(/g)).toHaveLength(7)
    expect(source).toContain('import("@gorazana/ui-react/workspaces/task_board")')
    expect(source).not.toContain('Board.tsx')
    expect(source).not.toContain(root)
  })

  it.each([
    ['unknown plugin', { plugin: 'react.workspace.missing' }, /unknown plugin/],
    ['unsupported plugin version', { version: 2 }, /version/],
    ['incorrect TypeRef', { type: { id: 'react.workspace.cms', version: 1 } }, /type/],
    ['untrusted imports', { entry: '@someone/unknown' }, /entry/],
    ['incorrect digest', { contractDigest: '0'.repeat(64) }, /contractDigest/],
    ['unexpected field', { invalid: true }, /invalid/],
  ])('rejects %s before producing registry source', (_, change, message) => {
    const root = createRoot()
    const path = 'modules/example'
    const binding = configureModule(root, path, 'Board')
    write(root, path + '/ui/react/manifest.json', { schema: 1, kit: 'react', pages: { Board: { ...binding, ...change } } })
    expect(() => discoverReactSpecials({ root, activeModules: [{ path }], manifest: fixtureManifest() })).toThrow(message)
  })

  it('rejects unlisted files, arbitrary JSX/CSS, missing shims and traversal', () => {
    const root = createRoot()
    const path = 'modules/example'
    const discover = () => discoverReactSpecials({ root, activeModules: [{ path }], manifest: fixtureManifest() })
    configureModule(root, path, 'Board')
    write(root, path + '/ui/react/extra.css', 'body {}')
    expect(discover).toThrow(/undeclared.*extra.css/)
    rmSync(join(root, path, 'ui/react/extra.css'))
    write(root, path + '/ui/react/Board.tsx', 'export default () => <div />')
    expect(discover).toThrow(/literal kit re-export/)
    rmSync(join(root, path, 'ui/react/Board.tsx'))
    expect(discover).toThrow(/Board.tsx/)
    write(root, path + '/module.json', { schema: 2, ui: { special: { react: ['../escape'] } } })
    expect(discover).toThrow(/logical page name/)
  })

  it('uses a trusted original testbench root while refusing the link during normal discovery', () => {
    const root = createRoot()
    const external = createRoot()
    const path = 'modules/group/linked'
    configureModule(external, 'package', 'Board')
    mkdirSync(join(root, 'modules/group'), { recursive: true })
    const sourceRoot = join(external, 'package')
    symlinkSync(sourceRoot, join(root, path), 'junction')
    const manifest = fixtureManifest()

    expect(() => discoverReactSpecials({ root, activeModules: [{ path }], manifest })).toThrow(/symlink/)
    expect(discoverReactSpecials({ root, activeModules: [{ path, sourceRoot }], manifest })).toEqual([{
      key: path + '/Board', type: { id: 'react.workspace.task_board', version: 1 },
    }])
  })

  it('rejects undeclared binding keys and case collisions', () => {
    const root = createRoot()
    const path = 'modules/examples_like'
    const binding = configureModule(root, path, 'Board')
    const discover = () => discoverReactSpecials({ root, activeModules: [{ path }], manifest: fixtureManifest() })
    write(root, path + '/ui/react/manifest.json', { schema: 1, kit: 'react', pages: { Board: binding, Form: binding } })
    expect(discover).toThrow(/Form.*unknown/)
    write(root, path + '/module.json', { schema: 2, ui: { special: { react: ['Board', 'board'] } } })
    expect(discover).toThrow(/ignoring case/)
  })

  it('rejects symlink shims and unapproved module roots', () => {
    const root = createRoot()
    const path = 'modules/example'
    const shim = path + '/ui/react/Board.tsx'
    configureModule(root, path, 'Board')
    rmSync(join(root, shim))
    write(root, 'safe-file.tsx', workspaceShim('@gorazana/ui-react/workspaces/task_board'))
    symlinkSync(join(root, 'safe-file.tsx'), join(root, shim))
    expect(() => discoverReactSpecials({ root, activeModules: [{ path }], manifest: fixtureManifest() })).toThrow(/symlink/)
    expect(() => discoverReactSpecials({ root, activeModules: [{ path: 'modules/../outside' }], manifest: fixtureManifest() })).toThrow(/module path/)
  })
})
