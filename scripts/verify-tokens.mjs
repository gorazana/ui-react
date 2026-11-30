import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const origin = JSON.parse(await readFile(new URL('../src/brand/styles/source-origin.json', import.meta.url)))
const source = await readFile(new URL('../src/brand/styles/source/tokens.source.json', import.meta.url))
assert.equal(createHash('sha256').update(source).digest('hex'), origin.sha256, 'Canonical token snapshot drifted; update from the recorded Core source deliberately')
const data = JSON.parse(source)
const css = await readFile(new URL('../src/styles/kit.css', import.meta.url), 'utf8')
const theme = css.match(/@theme inline\s*\{([\s\S]*?)\}/)?.[1]
assert.ok(theme, 'Tailwind must map the canonical variables')
const known = new Set([...Object.keys(data.modes.light), ...Object.keys(data.aliases), ...Object.keys(data.scales), ...Object.keys(data.density.compact)].map(x => `--ui-${x}`))
for (const match of theme.matchAll(/var\((--ui-[\w-]+)\)/g)) assert.ok(known.has(match[1]), `Unknown canonical token ${match[1]}`)
assert.equal(theme.replace(/--[\w-]+:\s*var\(--ui-[\w-]+\);/g, '').trim(), '', 'Theme values must be canonical references')
console.log(`PASS: canonical ${origin.commit} token snapshot and Tailwind mappings`)
