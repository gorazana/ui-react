import http from 'node:http'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const fixturesPath = path.join(root, 'tests/renderers/generated/fixtures.json')
const fixtures = JSON.parse(await readFile(fixturesPath, 'utf8'))
const policy = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'"
const prefix = 'fixture.records.'
const allowedColumns = fixtures.list.schema.page.list.columns.map(c => c.id)
const startingQuery = { search: '', filters: [], sort: fixtures.list.schema.page.list.defaultSort, columns: allowedColumns, limit: fixtures.list.schema.page.list.pageSize, page: 1 }
const dbDir = path.join(root, 'node_modules/.cache/gorazana-renderer-proof')
await mkdir(dbDir, { recursive: true })
const worker = spawn('python3', ['-u', path.join(root, 'scripts/renderer-data.py'), path.join(dbDir, 'directory-v1.sqlite'), fixturesPath], { stdio: ['pipe', 'pipe', 'inherit'] })
const pending = []
let ready
const started = new Promise((resolve, reject) => { ready = { resolve, reject } })
worker.once('error', error => ready.reject(error))
worker.on('exit', code => {
  const error = new Error('SQLite worker exited with code ' + code)
  ready.reject(error)
  for (const item of pending.splice(0)) item.reject(error)
})
createInterface({ input: worker.stdout }).on('line', line => {
  const result = JSON.parse(line)
  if (result.ready) ready.resolve(result)
  else {
    const item = pending.shift()
    if (result.error) item.reject(new Error(result.error))
    else item.resolve(result.data)
  }
})
const database = await started
const sql = request => new Promise((resolve, reject) => {
  pending.push({ resolve, reject })
  worker.stdin.write(JSON.stringify(request) + '\n')
})
const sessions = new Map()
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' }
function send(response, value, status = 200, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers })
  response.end(JSON.stringify(value))
}
function sessionFor(request, response) {
  const id = request.headers.cookie?.match(/(?:^|; )renderer_fixture=([a-f0-9-]+)/)?.[1]
  if (sessions.has(id)) return sessions.get(id)
  const key = randomUUID()
  const session = { csrf: randomUUID(), scope: 'fixture.' + key, pages: new Map(), views: structuredClone(fixtures.list.response.data.state.savedViews), exports: new Map(), archived: new Set(), inputs: new Map() }
  sessions.set(key, session)
  response.setHeader('Set-Cookie', 'renderer_fixture=' + key + '; HttpOnly; Path=/; SameSite=Strict')
  return session
}
function contextFor(request, session, initial = false) {
  const instance = request.headers['x-gorazana-ui-instance']
  if (!instance && initial) return { scope: session.scope, instance: 'page.' + randomUUID(), generation: 1, request: 1 }
  const generation = Number(request.headers['x-gorazana-ui-generation'])
  const sequence = Number(request.headers['x-gorazana-ui-request'])
  if (!instance || !/^[\w.:-]{1,160}$/.test(instance) || !Number.isSafeInteger(generation) || generation < 1 || !Number.isSafeInteger(sequence) || sequence < 1) throw new Error('Invalid request ticket')
  return { scope: session.scope, instance, generation, request: sequence }
}
async function readBody(request, limit = 1_048_576) {
  let length = 0
  const chunks = []
  for await (const chunk of request) {
    length += chunk.length
    if (length > limit) throw new Error('Fixture body exceeds byte limit')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
function queryValues(raw) {
  const { search, filters, sort, columns, limit, page, cursor } = raw
  if (typeof search !== 'string' || search.length > 200 || !Array.isArray(filters) || filters.length > 4 ||
    !Array.isArray(sort) || sort.length !== 1 || !Array.isArray(columns) || columns.some(c => !allowedColumns.includes(c)) ||
    !Number.isInteger(limit) || limit < 1 || limit > startingQuery.limit || !Number.isInteger(page) || page < 1 ||
    (cursor != null && (typeof cursor !== 'string' || cursor.length > 512))) throw new Error('Invalid fixture list query')
  return { search, filters, sort, columns, limit, page, cursor }
}
function updateTargets(actions, key) {
  for (const action of actions) for (const p of action.target?.parameters ?? []) if (p.name === 'record') p.value = key
}
async function listSnapshot(instance, context, session, response) {
  const q = instance.query
  const result = await sql({ query: q, empty: instance.empty, excluded: [...session.archived] })
  const snapshot = structuredClone(instance.empty ? fixtures.list.emptyResponse : fixtures.list.response)
  snapshot.controls.records = result.rows.map(row => {
    const actions = structuredClone(fixtures.list.response.controls.records[0].actions)
    updateTargets(actions, row.key)
    return { key: row.key, actions }
  })
  snapshot.data.rows = result.rows
  snapshot.data.query.search = q.search
  snapshot.data.query.filters = q.filters
  for (const filter of q.filters) {
    const field = fixtures.list.schema.page.list.filters.find(f => f.id === filter.id).parameter.property
    snapshot.data.query[field] = field === 'active' ? filter.value === 'true' : filter.value
  }
  snapshot.data.summary.total = result.total
  snapshot.data.state = { pagination: { mode: 'cursor', limit: q.limit, page: q.page, total: result.total, nextCursor: result.cursor },
    sort: q.sort, visibleColumns: q.columns, savedViews: session.views }
  response.setHeader('X-Fixture-SQL-Plan', JSON.stringify(result.plan))
  response.setHeader('X-Fixture-Page-Rows', String(result.rows.length))
  return acceptSnapshot(instance, snapshot, context)
}
function acceptSnapshot(instance, snapshot, context) {
  snapshot.controls.context = context
  snapshot.controls.revision = 'fixture-' + context.generation + '-' + context.request
  const last = instance.snapshot?.controls.context
  if (!last || context.generation > last.generation || (context.generation === last.generation && context.request >= last.request)) instance.snapshot = snapshot
  return snapshot
}
function allActions(snapshot) {
  const c = snapshot.controls
  return [...c.page, ...c.bulk, ...c.named.map(n => n.action), ...c.records.flatMap(r => r.actions)]
}
function listFields(value, result = []) {
  if (value && typeof value === 'object') {
    if (value.type?.id?.startsWith('react.field.') && value.input) result.push(value)
    else for (const child of Object.values(value)) listFields(child, result)
  }
  return result
}
async function serveFile(response, base, relative) {
  const target = path.resolve(base, relative)
  if (!target.startsWith(base + path.sep)) return send(response, { error: 'Invalid path' }, 400)
  try {
    const content = await readFile(target)
    response.writeHead(200, { 'Content-Type': types[path.extname(target)] ?? 'application/octet-stream' })
    response.end(content)
  } catch { send(response, { error: 'File not found' }, 404) }
}
function csvValue(value) {
  if (value && typeof value === 'object') value = value.amount + ' ' + value.currency
  return '"' + String(value ?? '').replaceAll('"', '""') + '"'
}
const server = http.createServer(async (request, response) => {
  response.setHeader('Content-Security-Policy', policy)
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Cache-Control', 'no-store')
  try {
    const url = new URL(request.url, 'http://127.0.0.1')
    const p = url.pathname
    if (p === '/__renderer/health') return send(response, database)
    if (p === '/favicon.ico') { response.writeHead(204); return response.end() }
    if (p === '/' || p === '/list.html' || p.startsWith('/assets/')) return serveFile(response, path.join(root, 'renderer-dist'), p === '/' ? 'index.html' : decodeURIComponent(p.slice(1)))
    if (p.startsWith('/brand/')) return serveFile(response, path.join(root, 'src/brand'), decodeURIComponent(p.slice(7)))
    const session = sessionFor(request, response)
    if (request.method !== 'GET' && request.headers['x-csrf-token'] !== session.csrf) return send(response, { error: 'CSRF verification failed' }, 403)
    if (p.startsWith('/api/schema/')) {
      const fixture = Object.values(fixtures).find(f => f.schema.ref.id === p.slice(12) && String(f.schema.ref.version) === url.searchParams.get('version'))
      if (!fixture) return send(response, { error: 'Unknown fixture schema' }, 404)
      return send(response, { raw: JSON.stringify(fixture.schema), pageID: fixture.schema.page.id })
    }
    if (p.startsWith('/api/document/')) {
      const kind = p.slice(14)
      if (!Object.hasOwn(fixtures, kind)) return send(response, { error: 'Unknown fixture page' }, 404)
      const fixture = fixtures[kind]
      const context = contextFor(request, session, true)
      const instance = { kind, query: structuredClone(startingQuery), empty: url.searchParams.get('empty') === '1', key: url.searchParams.get('record') ?? fixture.response.data.record?.key }
      if (url.searchParams.has('related')) instance.query.limit = 3
      const ticketed = Boolean(request.headers['x-gorazana-ui-instance'])
      const channel = ticketed ? request.headers['x-fixture-page'] : randomUUID()
      if (!ticketed) session.pages.set(channel, new Map())
      const instances = session.pages.get(channel)
      if (!instances) throw new Error('Unknown fixture page')
      instances.set(context.instance, instance)
      response.setHeader('X-Fixture-Page', channel)
      let snapshot = structuredClone(fixture.response)
      if (kind === 'list') snapshot = await listSnapshot(instance, context, session, response)
      else {
        if (snapshot.data.record && instance.key) {
          snapshot.data.record = await sql({ record: instance.key })
          if (snapshot.data.input) Object.assign(snapshot.data.input, Object.fromEntries(Object.entries(snapshot.data.record).filter(([key]) => Object.hasOwn(snapshot.data.input, key))))
          updateTargets(snapshot.controls.page, instance.key)
        }
        const saved = session.inputs.get(kind + ':' + (instance.key ?? ''))
        if (saved && snapshot.data.input) Object.assign(snapshot.data.input, saved)
        acceptSnapshot(instance, snapshot, context)
      }
      response.setHeader('X-Fixture-CSRF', session.csrf)
      return send(response, { pageID: fixture.schema.page.id, schema: JSON.stringify(fixture.schema), response: JSON.stringify(snapshot) })
    }
    if (p.startsWith('/api/download/') && request.method === 'GET') {
      const id = p.slice(14), spec = session.exports.get(id)
      if (!spec) return send(response, { error: 'Unknown export' }, 404)
      session.exports.delete(id)
      response.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="directory.csv"' })
      response.write(spec.columns.map(csvValue).join(',') + '\r\n')
      let cursor
      do {
        const page = await sql({ export: true, query: { ...spec.query, limit: 1000, cursor }, keys: spec.keys, excluded: spec.excluded, empty: spec.empty })
        if (response.destroyed) return
        const batch = page.rows.map(row => spec.columns.map(col => csvValue(row[col])).join(',') + '\r\n').join('')
        if (!response.write(batch)) await new Promise(resolve => {
          const finish = () => { response.off('drain', finish); response.off('close', finish); resolve() }
          response.once('drain', finish); response.once('close', finish)
        })
        cursor = page.cursor
      } while (cursor && !response.destroyed)
      return response.end()
    }
    const context = contextFor(request, session)
    const instance = session.pages.get(request.headers['x-fixture-page'])?.get(context.instance)
    if (!instance) return send(response, { error: 'Unknown fixture instance' }, 400)
    if (p === '/api/upload' && request.method === 'POST') {
      const buffer = await readBody(request, 5_242_880)
      return send(response, { key: 'upload_' + randomUUID(), name: decodeURIComponent(request.headers['x-fixture-file'] ?? 'file'), mediaType: request.headers['content-type'], size: buffer.length })
    }
    const body = JSON.parse((await readBody(request)).toString() || '{}')
    if ((p === '/api/query' || p === '/api/view') && instance.kind === 'list') {
      if (p === '/api/view' && request.method === 'DELETE') session.views = session.views.filter(v => v.id !== body.id)
      else {
        const query = queryValues(body.query)
        if (p === '/api/view') {
          if (!body.name?.trim() || body.name.length > 80) throw new Error('Invalid view name')
          session.views.push({ id: 'view_' + randomUUID(), name: body.name.trim(), search: query.search, filters: query.filters, sort: query.sort, columns: query.columns })
        }
        instance.query = query
      }
      return send(response, await listSnapshot(instance, context, session, response))
    }
    if (p.startsWith('/api/action/')) {
      const route = prefix + p.slice(12)
      const snapshot = structuredClone(instance.snapshot)
      const action = allActions(snapshot).find(a => a.id === body.action && a.target?.name === route && a.enabled)
      const methods = { 'form.save': 'PATCH', 'settings.save': 'PATCH', 'wizard.save': 'POST', export: 'POST', archive: 'POST', refresh: 'POST' }
      if (!action || request.method !== methods[p.slice(12)] || action.target.parameters?.some(param => url.searchParams.get(param.name) !== param.value)) return send(response, { error: 'Action unavailable' }, 403)
      if (action.type.id === 'react.action.export' || route === prefix + 'archive') {
        const keys = action.type.id === 'react.action.export' ? body.export?.keys : body.keys
        if (keys && (!Array.isArray(keys) || keys.length > (action.maxIds ?? 50) || new Set(keys).size !== keys.length || keys.some(k => !snapshot.controls.records.some(r => r.key === k)))) throw new Error('Invalid selected records')
        if (route === prefix + 'archive') {
          if (!keys?.length) throw new Error('A selection is required')
          for (const key of keys) session.archived.add(key)
          return send(response, await listSnapshot(instance, context, session, response))
        }
        const columns = body.export?.columns ?? instance.query.columns
        if (!Array.isArray(columns) || !columns.length || columns.some(c => !allowedColumns.includes(c)) || new Set(columns).size !== columns.length) throw new Error('Invalid export projection')
        const id = randomUUID()
        session.exports.set(id, { query: instance.query, columns, keys, empty: instance.empty, excluded: [...session.archived] })
        return send(response, { download: '/api/download/' + id })
      }
      snapshot.fieldErrors = []
      if (snapshot.data.input) {
        const fields = listFields(fixtures[instance.kind].schema.page)
        for (const { binding, value } of body.input?.values ?? []) {
          const field = fields.find(f => f.input.model === binding.model && f.input.property === binding.property)
          if (!field || !snapshot.controls.fields.some(f => f.field === field.id && f.visible && f.writable)) throw new Error('Unavailable input binding')
          if (field.type.id !== 'react.field.secret') snapshot.data.input[binding.property] = value
        }
        if (!snapshot.data.input.name?.trim()) {
          const field = fields.find(f => f.input.property === 'name')
          snapshot.fieldErrors = [{ input: field.input, code: 'required', message: 'Enter a name.' }]
        } else {
          if (snapshot.data.record) snapshot.data.record.name = snapshot.data.input.name
          session.inputs.set(instance.kind + ':' + (instance.key ?? ''), structuredClone(snapshot.data.input))
        }
      } else if (snapshot.data.workspace) {
        if (!snapshot.controls.named.some(n => n.slot === body.namedSlot && n.action.id === body.action)) throw new Error('Named command unavailable')
        snapshot.data.workspace.title = fixtures[instance.kind].response.data.workspace.title + ' · refresh ' + context.request
      }
      return send(response, acceptSnapshot(instance, snapshot, context))
    }
    send(response, { error: 'Unknown fixture request' }, 404)
  } catch (error) {
    if (!response.headersSent) send(response, { error: error.message }, 400)
    else response.destroy()
  }
})
const port = Number(process.env.RENDERER_PORT ?? 4174)
server.listen(port, '127.0.0.1', () => console.log('Production renderer fixture listening on port', port, database))
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { worker.kill(); server.close(); process.exit(0) })
