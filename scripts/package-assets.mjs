import { cp, mkdir } from 'node:fs/promises'
for (const directory of ['icons', 'identity']) {
  const target = new URL(`../dist/brand/${directory}`, import.meta.url)
  await mkdir(target, { recursive: true })
  await cp(new URL(`../src/brand/${directory}`, import.meta.url), target, { recursive: true })
}
await cp(new URL('../src/lang', import.meta.url), new URL('../dist/locales', import.meta.url), { recursive: true })
console.log('Packaged canonical brand assets and locale catalogues')
