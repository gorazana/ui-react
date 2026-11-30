import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { URL } from 'node:url'
import { materializeInstallManifest, parseUniqueJSON, requireMatch } from './validation.mjs'

function readJSON(relative) {
  return parseUniqueJSON(readFileSync(new URL('../' + relative, import.meta.url), 'utf8'), relative)
}

const pkg = readJSON('package.json')
const manifest = materializeInstallManifest(readJSON('dist/renderers/generated/manifest.json'))
requireMatch(pkg.name, manifest.package, 'package.json.name')
requireMatch(pkg.version, manifest.version, 'package.json.version')
requireMatch(pkg.engines?.node, manifest.node, 'package.json.engines.node')
requireMatch(pkg.peerDependencies, manifest.peerDependencies, 'package.json.peerDependencies')
requireMatch(pkg.repository?.url, manifest.source.repository, 'package.json.repository.url')
requireMatch(readJSON('src/brand/styles/source-origin.json'), manifest.tokens, 'canonical token provenance')

requireMatch(pkg.exports['./install.json'], './dist/install.json', 'package.json.exports./install.json')
requireMatch(pkg.exports['./client-manifest.json'], './' + manifest.clientManifest, 'package.json.exports./client-manifest.json')
requireMatch(pkg.exports['./install.schema.json'], './install/manifest.schema.json', 'package.json.exports./install.schema.json')
requireMatch(pkg.exports['./module-binding.schema.json'], './install/module-binding.schema.json', 'package.json.exports./module-binding.schema.json')
requireMatch(pkg.exports['./vite-client']?.types, './install/vite-client.d.ts', 'package.json.exports./vite-client.types')

const exports = [
  manifest.renderers, manifest.vite, manifest.stylesheet,
  manifest.package + '/client-manifest.json', manifest.package + '/install.schema.json',
  manifest.package + '/module-binding.schema.json', ...manifest.plugins.map(plugin => plugin.entry),
]
for (const specifier of exports) {
  const target = pkg.exports['.' + specifier.slice(pkg.name.length)]
  const script = typeof target === 'string' ? target : target?.import
  if (!script || !statSync(new URL('../' + script, import.meta.url)).isFile()) throw new Error('Missing package export ' + specifier)
}
for (const { source } of [...manifest.assets, ...manifest.templates]) {
  if (!statSync(new URL('../' + source, import.meta.url)).isFile()) throw new Error('Missing install asset ' + source)
}

writeFileSync(new URL('../dist/install.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n')
