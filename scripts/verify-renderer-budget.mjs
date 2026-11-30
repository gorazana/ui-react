import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../', import.meta.url)))
export async function listBudget(initialRequests) {
  const built = join(root, 'renderer-dist')
  const manifest = JSON.parse(await readFile(join(built, '.vite/manifest.json'), 'utf8'))
  const entry = Object.keys(manifest).find(key => manifest[key].isEntry && manifest[key].src === 'list.html')
  if (!entry) throw new Error('Missing real list production entry')
  const files = new Set()
  function visit(key) {
    const chunk = manifest[key]
    if (!chunk) throw new Error('Missing manifest import ' + key)
    if (files.has(chunk.file)) return
    files.add(chunk.file)
    for (const dep of chunk.imports ?? []) visit(dep)
  }
  visit(entry)
  const eager = [...files]
  for (const request of initialRequests ?? []) {
    const pathname = new URL(request, 'http://127.0.0.1').pathname
    if (!/^\/assets\/[\w.-]+\.js$/.test(pathname)) throw new Error('Unexpected initial script ' + pathname)
    files.add(pathname.slice(1))
  }
  const chunks = await Promise.all([...files].sort().map(async file => {
    const raw = await readFile(join(built, file))
    return { file, bytes: raw.length, gzipBytes: gzipSync(raw).length, eager: eager.includes(file), requested: initialRequests?.some(url => new URL(url, 'http://127.0.0.1').pathname === '/' + file) }
  }))
  return { source: relative(root, built), manifestEntry: entry, networkVerified: Array.isArray(initialRequests), chunks,
    gzipBytes: chunks.reduce((sum, c) => sum + c.gzipBytes, 0), limit: 180000 }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await listBudget()
  const output = join(root, 'test-results/renderers/budget-static.json')
  await mkdir(dirname(output), { recursive: true }); await writeFile(output, JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report))
  if (report.gzipBytes > report.limit) process.exitCode = 1
}
