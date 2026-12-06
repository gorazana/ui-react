import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'

const check = spawnSync(process.execPath, ['node_modules/vite-node/vite-node.mjs', 'gallery/fixtures/write-coverage.ts', '--check'], { stdio: 'inherit' })
assert.equal(check.status, 0, 'The committed current gallery ledger must match the live catalog')
const expected = JSON.parse(await readFile('docs/phase2/rendering-exports.json', 'utf8'))
const original = JSON.parse(await readFile('docs/phase2/coverage.json', 'utf8'))
const coverage = JSON.parse(await readFile('docs/phase4/help-content-coverage.json', 'utf8'))
const manifest = JSON.parse(await readFile('docs/phase2/source-manifest.json', 'utf8'))
assert.equal(expected.counts.files, 211)
assert.equal(manifest.files.length, 211)
assert.equal(original.entries.length, 74)
const removedExports = new Set(['ChecklistCard', 'CoachMark', 'HelpFeedback', 'HelpProgressError',
  'HelpUnavailable', 'WelcomeChip', 'WelcomeDialog'])
const removedFiles = new Set(['src/components/Help/ChecklistCard.tsx', 'src/components/Help/CoachMark.test.tsx',
  'src/components/Help/CoachMark.tsx', 'src/components/Help/HelpContext.test.tsx',
  'src/components/Help/HelpFeedback.tsx', 'src/components/Help/WelcomeDialog.test.tsx',
  'src/components/Help/WelcomeDialog.tsx', 'src/components/Help/engine.test.ts',
  'src/components/Help/engine.ts'])
const sourceNames = expected.exports.map(item => item.name).filter(name => !removedExports.has(name)).sort()
const galleryNames = [...new Set(coverage.entries.flatMap(item => item.exports))].sort()
assert.equal(sourceNames.length, 100)
assert.equal(coverage.entries.length, 68)
assert.deepEqual(galleryNames, sourceNames, 'Every retained export must have a live gallery entry')
assert.equal(new Set(coverage.entries.map(item => item.id)).size, coverage.entries.length)
const sourcePaths = new Set(expected.files)
for (const entry of coverage.entries) {
  assert.ok(entry.fixture && entry.exports.length && entry.source.length, 'Incomplete fixture: ' + entry.id)
  for (const path of entry.source) assert.ok(sourcePaths.has(path), 'Unreviewed source: ' + path)
}
let removed = 0
for (const file of manifest.files) {
  assert.ok(sourcePaths.has(file.source))
  if (removedFiles.has(file.target)) {
    removed++
    await assert.rejects(access(file.target), undefined, 'Retired Help source returned: ' + file.target)
  } else await access(file.target)
}
assert.equal(removed, removedFiles.size, 'The reviewed removed-file set changed')
const kit = await import('../dist/index.js')
for (const name of sourceNames) assert.ok(name in kit, 'Public export missing: ' + name)
for (const name of removedExports) assert.ok(!(name in kit), 'Retired Help export reintroduced: ' + name)
assert.equal(kit.PageHeader, kit.DataHead, 'PageHeader remains an alias')
const css = await readFile('dist/ui-react.css', 'utf8')
assert.ok(!/\bbreakpoint\s*\(/.test(css), 'Canonical media tokens must compile to valid CSS')
assert.ok(css.includes('.ui-kit-geometry-sentinel'), 'External geometry owner must ship')
assert.ok(css.includes('.ui-helptip-panel') && css.includes('.ui-help-article'), 'Current Help content styles must ship')
console.log('PASS: ' + sourceNames.length + ' current exports, ' + coverage.entries.length +
  ' gallery fixtures, ' + removed + ' deleted Help files, Phase-2 archive retained')
