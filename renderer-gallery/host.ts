import * as wire from '../src/renderers/generated/wire'
import { RendererRequestError } from '../src/renderers/runtime'
import type { RequestTicket } from '../src/lib/ui/transport'
import type { ListPresentation, RawDocument, RendererHost, RendererResponse, ResolvedEndpoint } from '../src/renderers/types'

const decoders: Record<string, (raw: string) => RendererResponse> = {
  branding: wire.decodeFixtureBrandingResponse, cms: wire.decodeFixtureCMSResponse, dashboard: wire.decodeFixtureDashboardResponse,
  detail: wire.decodeFixtureDetailResponse, document: wire.decodeFixtureDocumentResponse, form: wire.decodeFixtureFormResponse,
  list: wire.decodeFixtureListResponse, report: wire.decodeFixtureReportResponse, scheduling: wire.decodeFixtureSchedulingResponse,
  settings: wire.decodeFixtureSettingsResponse, task_board: wire.decodeFixtureTaskBoardResponse,
  timetable: wire.decodeFixtureTimetableResponse, wizard: wire.decodeFixtureWizardResponse,
}
export const kinds = Object.keys(decoders)
const prefix = 'fixture.records.'
function kindFrom(id: string) {
  const kind = id.slice(prefix.length)
  if (!id.startsWith(prefix) || !Object.prototype.hasOwnProperty.call(decoders, kind)) throw new Error('Unknown fixture page')
  return kind
}
let csrf = ''
let channel = ''
async function request(url: string, method = 'GET', ticket?: RequestTicket, data?: unknown, signal?: AbortSignal) {
  const response = await fetch(url, { method, credentials: 'same-origin', signal: ticket?.signal ?? signal,
    headers: { Accept: 'application/json', ...(ticket ? { 'X-Fixture-Page': channel } : {}), ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(method === 'GET' ? {} : { 'X-CSRF-Token': csrf }), ...ticket?.headers },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  if (!response.ok) throw new RendererRequestError(await response.text(), response.status)
  return response
}
export async function openDocument(kind: string, parameters: URLSearchParams, ticket?: RequestTicket): Promise<RawDocument> {
  const response = await request('/api/document/' + encodeURIComponent(kind) + '?' + parameters, 'GET', ticket)
  csrf = response.headers.get('X-Fixture-CSRF') ?? csrf
  channel = response.headers.get('X-Fixture-Page') ?? channel
  return response.json()
}
function state(data: wire.ListData): ListPresentation {
  const { pagination, savedViews, sort, visibleColumns } = data.state
  const limit = pagination.limit
  return {
    query: { search: data.query.search, filters: data.query.filters ?? [], sort: sort ?? [], columns: visibleColumns ?? [], page: pagination.page ?? 1, limit },
    pagination: { ...pagination, page: pagination.page ?? undefined, total: pagination.total ?? undefined },
    views: (savedViews ?? []).map(view => ({ id: view.id, name: view.name, query: { search: view.search, filters: view.filters ?? [],
      sort: view.sort ?? [], columns: view.columns ?? [], page: 1, limit } })),
  }
}
const methods: Record<string, ResolvedEndpoint['method']> = { export: 'post', archive: 'post', refresh: 'post', 'form.save': 'patch', 'settings.save': 'patch', 'wizard.save': 'post' }
export const host: RendererHost = {
  locale: 'en', timeZone: 'UTC', locales: ['en', 'fr'],
  decodeSchema: wire.decodePageSchema,
  decodeResponse: (raw, id) => decoders[kindFrom(id)]!(raw),
  async loadSchema(ref, signal) {
    return (await request('/api/schema/' + encodeURIComponent(ref.id) + '?version=' + ref.version, 'GET', undefined, undefined, signal)).json()
  },
  resolveRoute(target) {
    const key = target.name.slice(prefix.length)
    if (!target.name.startsWith(prefix)) throw new Error('Unknown fixture route')
    const params = new URLSearchParams((target.parameters ?? []).map(item => [item.name, item.value]))
    if (Object.prototype.hasOwnProperty.call(decoders, key)) {
      params.set('kind', key)
      return { method: 'get', url: '/?' + params }
    }
    if (!Object.prototype.hasOwnProperty.call(methods, key)) throw new Error('Unknown fixture action')
    return { method: methods[key]!, url: '/api/action/' + key + '?' + params }
  },
  list: {
    state: doc => state(doc.response.data as wire.ListData),
    query: async (query, _doc, ticket) => (await request('/api/query', 'POST', ticket, { query })).text(),
    saveView: async (view, _doc, ticket) => (await request('/api/view', 'POST', ticket, view)).text(),
    deleteView: async (id, _doc, ticket) => (await request('/api/view', 'DELETE', ticket, { id })).text(),
  },
  async execute({ action, endpoint, ticket, input, keys, namedSlot, recordKey, export: projection }) {
    if (endpoint.method === 'get') { window.location.assign(endpoint.url); return { kind: 'navigation' } }
    const response = await request(endpoint.url, endpoint.method.toUpperCase(), ticket, { action: action.id, input, keys, namedSlot, recordKey, export: projection })
    if (action.type.id === 'react.action.export') {
      // The browser streams this download directly to disk without buffering the dataset in JS.
      const { download } = await response.json() as { download: string }
      if (!/^\/api\/download\/[\da-f-]+$/.test(download)) throw new Error('Invalid export URL')
      const anchor = document.createElement('a')
      anchor.href = download; anchor.download = 'directory.csv'; anchor.click()
      return { kind: 'download' }
    }
    return { kind: 'response', raw: await response.text() }
  },
  openDrawer(action, _doc, ticket) {
    if (!action.destination) throw new Error('Missing fixture destination')
    return openDocument(kindFrom(action.destination.page), new URLSearchParams(action.target?.parameters?.map(item => [item.name, item.value])), ticket)
  },
  related: (list, _doc, ticket) => openDocument(kindFrom(list.page), new URLSearchParams({ related: list.id }), ticket),
  async upload(files, field, _doc, ticket) {
    const values = []
    for (const file of files) {
      const response = await fetch('/api/upload', { method: 'POST', credentials: 'same-origin', signal: ticket.signal,
        headers: { ...ticket.headers, 'X-Fixture-Page': channel, 'X-CSRF-Token': csrf, 'X-Fixture-File': encodeURIComponent(file.name), 'Content-Type': file.type || 'application/octet-stream' }, body: file })
      if (!response.ok) throw new RendererRequestError('Upload failed', response.status)
      values.push(wire.decodeFileValue(await response.text()))
    }
    return field.type.id === 'react.field.multifile' ? values : values[0] ?? null
  },
}
