// Source/DOM diagnostic only: this does not run a generated application or
// evaluate browser CSS. Requires the project's ordinary jsdom dependency.
// Usage: node startup-theme-dom.mjs /path/to/core/resources/js/app.tsx [output.json]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, relative, resolve } from 'node:path'
import vm from 'node:vm'
import { JSDOM } from 'jsdom'

const [sourceArgument, outputArgument, ...extraArguments] = process.argv.slice(2)
if (!sourceArgument || extraArguments.length) {
  throw new Error('Usage: node startup-theme-dom.mjs <Core app.tsx path> [output.json]')
}
const sourcePath = resolve(sourceArgument)
const source = await readFile(sourcePath, 'utf8')
const selection = source.match(/const theme = sharedProps\.shell\?\.settings\?\.theme \?\? '[^']+';?\s+document\.documentElement\.dataset\.uiTheme = theme;?/)
assert.ok(selection, 'Could not locate the actual startup theme statements; do not substitute a copied implementation')

const sourceIdentity = { file: basename(sourcePath), sha256: createHash('sha256').update(source).digest('hex') }
try {
  const git = (...args) => execFileSync('git', ['-C', dirname(sourcePath), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd()
  const root = git('rev-parse', '--show-toplevel')
  sourceIdentity.file = relative(root, sourcePath).replaceAll('\\', '/')
  sourceIdentity.gitHEAD = git('rev-parse', 'HEAD')
  const committed = execFileSync('git', ['-C', root, 'show', `HEAD:${sourceIdentity.file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  sourceIdentity.matchesHEAD = committed === source
} catch {
  // A saved standalone source snapshot remains usable; SHA-256 identifies it.
}

const scenarios = [
  { name: 'missing-shell', props: { title: 'Described fixture records' }, expected: 'system', fixture: true },
  { name: 'null-shell', props: { title: 'Described fixture records', shell: null }, expected: 'system', fixture: true },
  ...['light', 'dark', 'system'].map(theme => ({ name: `explicit-${theme}`, props: { shell: { settings: { theme } } }, expected: theme, fixture: false })),
]
const results = []
for (const scenario of scenarios) {
  for (const preference of ['light', 'dark']) {
    const dom = new JSDOM('<!doctype html><html lang="en"><head></head><body class="ui-foundation ui-ws"><div id="app"></div></body></html>')
    let matchMediaCalls = 0
    dom.window.matchMedia = query => {
      matchMediaCalls += 1
      return { media: query, matches: query === `(prefers-color-scheme: ${preference})` }
    }
    vm.runInNewContext(selection[0], { document: dom.window.document, window: dom.window, sharedProps: scenario.props }, { timeout: 1000 })
    const selectedTheme = dom.window.document.documentElement.dataset.uiTheme
    results.push({
      scenario: scenario.name,
      simulatedDevicePreference: preference,
      expectedTheme: scenario.expected,
      selectedTheme,
      result: selectedTheme === scenario.expected ? 'pass' : 'fail',
      matchMediaCalls,
      fixtureThemeAttributeAllowed: scenario.fixture ? ['system', preference].includes(selectedTheme) : null,
    })
    dom.window.close()
  }
}
const failed = results.filter(result => result.result === 'fail').length
const report = {
  scope: 'Unmodified startup statements extracted from the supplied Core app.tsx file and evaluated in JSDOM with simulated device preferences. No generated application, browser CSS, geometry, screenshot, or full acceptance result is claimed.',
  source: sourceIdentity,
  executedStatements: selection[0],
  result: failed ? 'fail' : 'pass',
  checks: { total: results.length, passed: results.length - failed, failed },
  results,
}
const serialized = JSON.stringify(report, null, 2) + '\n'
if (outputArgument) await writeFile(resolve(outputArgument), serialized)
console.log(serialized.trimEnd())
if (failed) process.exitCode = 1
