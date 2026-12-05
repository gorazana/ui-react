import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { entries } from '../catalog'

// The approved Phase-2 source census is immutable historical evidence.
const retired = new Set(['help-checklist', 'help-feedback', 'help-progress-error',
  'help-unavailable', 'welcome-dialog', 'coach-mark'])
const original = JSON.parse(await readFile('docs/phase2/coverage.json', 'utf8'))
const survivors = original.entries.filter((entry: { id: string }) => !retired.has(entry.id))
const names = new Set(entries.flatMap(entry => entry.exports))
if (entries.length !== 68 || names.size !== 100 || survivors.length !== entries.length) {
  throw new Error('Content-only Help census drift; review the source inventory')
}
for (let index = 0; index < survivors.length; index++) {
  const previous = survivors[index], current = entries[index]
  assert.equal(current.id, previous.id)
  assert.deepEqual(current.source, previous.source)
  assert.deepEqual(current.exports, previous.exports)
}

const coverage = {
  schemaVersion: 1,
  source: { repository: 'gorazana/core', commit: '784c7511e1cb3638c576a001c7e727b19a134fb8' },
  counts: { entries: entries.length, renderingExports: 99, aliases: 1, namedExports: names.size },
  matrix: (['light', 'dark'] as const).flatMap(theme => [
    { theme, viewport: 'desktop', width: 1366, height: 900 },
    { theme, viewport: 'phone', width: 390, height: 844 },
  ]),
  interactionExecution: 'Each interaction starts in a fresh fixture document; activate setup selectors in order, then selector.',
  aliases: [{ name: 'PageHeader', implementation: 'DataHead', entry: 'page-header' }],
  entries: entries.map(({ render, ...entry }) => ({
    ...entry,
    fixture: render.name,
    fullPage: entry.fullPage ?? false,
    states: entry.states ?? [],
    interactions: entry.interactions ?? [],
  })),
}
const output = 'docs/phase4/help-content-coverage.json'
const serialized = JSON.stringify(coverage, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (await readFile(output, 'utf8') !== serialized) throw new Error('Step-5 Help coverage ledger differs from the live catalog')
  process.stdout.write('PASS: 68 live specimens, 100 exports; Phase-2 source ledger preserved.\n')
} else {
  await mkdir('docs/phase4', { recursive: true })
  await writeFile(output, serialized)
  process.stdout.write('Written: Step-5 live coverage; Phase-2 historical record unchanged.\n')
}
