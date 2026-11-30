import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'

const checked = spawnSync(process.execPath, ['node_modules/vite-node/vite-node.mjs', 'gallery/fixtures/write-coverage.ts', '--check'], { stdio: 'inherit' })
assert.equal(checked.status, 0, 'The committed gallery ledger must match the live catalog')
const expected = JSON.parse(await readFile('docs/phase2/rendering-exports.json', 'utf8'))
const coverage = JSON.parse(await readFile('docs/phase2/coverage.json', 'utf8'))
const manifest = JSON.parse(await readFile('docs/phase2/source-manifest.json', 'utf8'))
assert.equal(expected.counts.files, 211)
assert.equal(manifest.files.length, expected.counts.files)
assert.equal(coverage.entries.length, 74)
const sourceNames = expected.exports.map(item => item.name).sort()
const galleryNames = [...new Set(coverage.entries.flatMap(item => item.exports))].sort()
assert.deepEqual(galleryNames, sourceNames, 'Every reviewed source rendering export/alias needs a real gallery mapping')
assert.equal(new Set(coverage.entries.map(entry => entry.id)).size, coverage.entries.length)
const sourcePaths = new Set(expected.files)
for (const entry of coverage.entries) {
  assert.ok(entry.fixture && entry.exports.length && entry.source.length, `Incomplete fixture ${entry.id}`)
  for (const source of entry.source) assert.ok(sourcePaths.has(source), `Unreviewed source ${source}`)
}
for (const item of manifest.files) {
  assert.ok(sourcePaths.has(item.source))
  await access(item.target)
}
const kit = await import('../dist/index.js')
for (const name of sourceNames) assert.ok(name in kit, `Public kit export missing: ${name}`)
assert.equal(kit.PageHeader, kit.DataHead, 'PageHeader remains an alias')
const css = await readFile('dist/ui-react.css', 'utf8')
assert.ok(!/\bbreakpoint\s*\(/.test(css), 'Canonical media tokens must compile to valid CSS')
assert.ok(css.includes('.ui-kit-geometry-sentinel'), 'External geometry owner must ship in the package')
assert.ok(css.includes('.ui-helptip-panel') && css.includes('.ui-help-coach-geometry'), 'Help geometry selectors must survive compilation')
console.log(`PASS: ${sourceNames.length} named exports, ${coverage.entries.length} gallery fixtures, ${manifest.files.length} source mappings and compiled CSS`)
