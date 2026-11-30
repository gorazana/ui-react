import http from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const built = path.join(root, 'gallery-dist')
const fixtures = JSON.parse(await readFile(path.join(root, 'gallery/fixtures/api-responses.json'), 'utf8'))
const policy = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'"
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.map': 'application/json' }
const people = [
  { id: 'nora', name: 'Nora Patel', email: 'nora@example.test', team: 'Operations', status: 'active', seats: 12 },
  { id: 'ravi', name: 'Ravi Chen', email: 'ravi@example.test', team: 'Design', status: 'pending', seats: 8 },
  { id: 'elena', name: 'Elena Brooks', email: 'elena@example.test', team: 'Operations', status: 'active', seats: 24 },
  { id: 'sam', name: 'Sam Morgan', email: 'sam@example.test', team: 'Support', status: 'suspended', seats: 4 },
]

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(body))
}

async function body(request) {
  let data = ''
  for await (const chunk of request) {
    data += chunk
    if (data.length > 1024 * 64) throw new Error('Request body exceeds gallery limit')
  }
  if (!data) return {}
  return request.headers['content-type']?.includes('application/json') ? JSON.parse(data) : Object.fromEntries(new URLSearchParams(data))
}

async function file(response, directory, requested) {
  const resolved = path.resolve(directory, requested)
  if (resolved !== directory && !resolved.startsWith(directory + path.sep)) return json(response, 400, { error: 'Invalid asset path' })
  try {
    if (!(await stat(resolved)).isFile()) return json(response, 404, { error: 'Asset not found' })
    response.writeHead(200, { 'Content-Type': types[path.extname(resolved)] ?? 'application/octet-stream' })
    response.end(await readFile(resolved))
  } catch (error) {
    if (error.code === 'ENOENT') return json(response, 404, { error: 'Asset not found' })
    throw error
  }
}

const server = http.createServer(async (request, response) => {
  response.setHeader('Content-Security-Policy', policy)
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Referrer-Policy', 'same-origin')
  response.setHeader('Cache-Control', 'no-store')
  try {
    const url = new URL(request.url, 'http://127.0.0.1')
    if (url.pathname === '/__gallery/health') return json(response, 200, { ok: true, production: true })
    if (url.pathname === '/__gallery/records') {
      const query = (url.searchParams.get('q') ?? '').toLowerCase()
      return json(response, 200, { people: people.filter(person => `${person.name} ${person.team}`.toLowerCase().includes(query)) })
    }
    if (url.pathname === '/__gallery/unavailable') return json(response, 503, { error: 'Synthetic lookup failure. Retry is available.' })
    if (request.method === 'GET' && Object.hasOwn(fixtures.get, url.pathname)) return json(response, 200, fixtures.get[url.pathname])
    if (request.method === 'POST' && Object.hasOwn(fixtures.postExamples, url.pathname)) {
      const input = await body(request)
      const example = fixtures.postExamples[url.pathname]
      if (input.key === example.failure.whenKey) return json(response, example.failure.status, example.failure.body)
      return json(response, example.success.status, { progress: { ...input, updatedAt: '2026-11-30T00:00:00Z' } })
    }
    if (url.pathname === '/locale' && request.method === 'POST') {
      const input = await body(request)
      const back = new URL(request.headers.referer ?? '/', 'http://127.0.0.1')
      back.searchParams.set('locale', input.locale === 'fr' ? 'fr' : 'en')
      response.writeHead(303, { Location: '/' + back.search })
      return response.end()
    }
    if (url.pathname.startsWith('/brand/')) return file(response, path.join(root, 'src/brand'), decodeURIComponent(url.pathname.slice('/brand/'.length)))
    if (url.pathname.startsWith('/assets/')) return file(response, built, decodeURIComponent(url.pathname.slice(1)))
    if (url.pathname.endsWith('.csv')) {
      response.writeHead(200, { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="gallery-records.csv"' })
      return response.end('name,team\nNora Patel,Operations\n')
    }
    if (url.pathname.startsWith('/api/')) return json(response, 404, { error: 'No synthetic fixture for this route' })
    // The gallery never performs a business mutation. Synthetic action links
    // return to the specimen as a full document, keeping Inertia error overlays out.
    if (request.headers['x-inertia']) {
      const back = new URL(request.headers.referer ?? '/', 'http://127.0.0.1')
      response.writeHead(409, { 'X-Inertia-Location': back.pathname + back.search })
      return response.end()
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(303, { Location: '/' })
      return response.end()
    }
    return file(response, built, 'index.html')
  } catch (error) {
    if (!response.headersSent) json(response, 400, { error: error.message })
    else response.end()
  }
})
const port = Number(process.env.GALLERY_PORT ?? 4173)
server.listen(port, '127.0.0.1', () => console.log(`Production gallery: http://127.0.0.1:${port}`))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)))
