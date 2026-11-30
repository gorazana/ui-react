import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { entries } from '../catalog'

const names = new Set(entries.flatMap(entry => entry.exports))
if (entries.length !== 74 || names.size !== 107) {
  throw new Error(`Coverage census changed: ${entries.length} entries and ${names.size} exports; reconcile the reviewed source inventory.`)
}

const coverage = {
  schemaVersion: 1,
  source: { repository: 'gorazana/core', commit: '784c7511e1cb3638c576a001c7e727b19a134fb8' },
  counts: { entries: entries.length, renderingExports: 106, aliases: 1, namedExports: names.size },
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

const serialized = JSON.stringify(coverage, null, 2) + '\n'
if (process.argv.includes('--check')) {
  const committed = await readFile('docs/phase2/coverage.json', 'utf8')
  if (committed !== serialized) throw new Error('The committed coverage ledger differs from the live gallery catalog. Regenerate it with vite-node gallery/fixtures/write-coverage.ts.')
  process.stdout.write(`Coverage matches: ${entries.length} fixtures, ${names.size} original exports and aliases.\n`)
} else {
  await mkdir('docs/phase2', { recursive: true })
  await writeFile('docs/phase2/coverage.json', serialized)
  process.stdout.write(`Coverage written: ${entries.length} fixtures, ${names.size} original exports and aliases.\n`)
}
