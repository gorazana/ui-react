import { copyFile, cp, mkdir, readdir, rm } from 'node:fs/promises'
for (const directory of ['icons', 'identity']) {
  const target = new URL(`../dist/brand/${directory}`, import.meta.url)
  await mkdir(target, { recursive: true })
  await cp(new URL(`../src/brand/${directory}`, import.meta.url), target, { recursive: true })
}
// The Go embed source belongs to the Go module. Publishing it inside a scoped
// npm package makes a consumer's go mod tidy discover an invalid import path.
const sourceLocales = new URL('../src/lang/', import.meta.url)
const packagedLocales = new URL('../dist/locales/', import.meta.url)
await rm(packagedLocales, { recursive: true, force: true })
await mkdir(packagedLocales, { recursive: true })
for (const entry of await readdir(sourceLocales, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.json')) {
    await copyFile(new URL(entry.name, sourceLocales), new URL(entry.name, packagedLocales))
  }
}
await mkdir(new URL('../dist/renderers/generated/', import.meta.url), { recursive: true })
await cp(new URL('../src/renderers/generated/manifest.json', import.meta.url), new URL('../dist/renderers/generated/manifest.json', import.meta.url))
console.log('Packaged canonical brand assets, locales and the Core client manifest')
