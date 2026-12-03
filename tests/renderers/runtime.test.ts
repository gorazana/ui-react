import { createElement, type ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import type { RequestTicket } from '../../src/lib/ui/transport'
import { pageFields } from '../../src/renderers/content-model'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import { useFormState } from '../../src/renderers/form-state'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime } from '../../src/renderers/runtime'
import type { ListQuery, RawDocument, RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const decoders = {
  list: wire.decodeFixtureListResponse,
  form: wire.decodeFixtureFormResponse,
  detail: wire.decodeFixtureDetailResponse,
  scheduling: wire.decodeFixtureSchedulingResponse,
}
type Page = keyof typeof decoders

function rawDocument(page: Page, response: unknown = fixtures[page].response): RawDocument {
  const schema = fixtures[page].schema
  return { pageID: schema.page.id, schema: JSON.stringify(schema), response: JSON.stringify(response) }
}

function rawForTicket(page: Page, ticket: RequestTicket) {
  const next = decoders[page](JSON.stringify(fixtures[page].response))
  next.controls.context = { ...ticket.context }
  return rawDocument(page, next)
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { resolve, promise }
}

const registry = createReactRegistry()
function setup(overrides: Partial<RendererHost> = {}) {
  const execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'navigation' }))
  const runtime = new RendererRuntime(registry, {
    decodeSchema: wire.decodePageSchema,
    decodeResponse(raw, id) {
      const page = (Object.keys(decoders) as Page[]).find(key => fixtures[key].schema.page.id === id)
      if (!page) throw new Error('Fixture page has no response decoder')
      return decoders[page](raw)
    },
    loadSchema: async ref => {
      const fixture = Object.values(fixtures).find(example => example.schema.ref.id === ref.id)
      if (!fixture) throw new Error('Unknown fixture reference')
      return { raw: JSON.stringify(fixture.schema), pageID: fixture.schema.page.id }
    },
    resolveRoute: route => ({ url: '/fixture/' + route.name, method: 'post' }),
    execute,
    ...overrides,
  })
  return { runtime, execute }
}

const listQuery: ListQuery = { search: '', filters: [], sort: [], page: 1, limit: 25, columns: [] }
function listAdapter(query: NonNullable<RendererHost['list']>['query']): NonNullable<RendererHost['list']> {
  return { state: () => ({ query: listQuery, pagination: { mode: 'cursor', limit: 25 }, views: [] }), query }
}

describe('renderer navigation and request correlation', () => {
  it('retains accepted initial correlation in the next request and acknowledges its history scope', async () => {
    const query = vi.fn<NonNullable<RendererHost['list']>['query']>(async (_, __, ticket) => rawForTicket('list', ticket).response)
    const { runtime } = setup({ list: listAdapter(query) })
    const initial = wire.decodeFixtureListResponse(rawDocument('list').response)
    const scope = 's1.' + 'a'.repeat(64)
    initial.controls.context = { scope, instance: 'directory', generation: 34, request: 91 }
    const session = await runtime.acceptNavigation(JSON.stringify(initial))
    expect(session.requireDocument().response.controls.context).toEqual(initial.controls.context)
    expect(runtime.history.navigationHeaders()).toEqual({ 'X-Gorazana-UI-History-Scope': scope })
    expect(await session.query(listQuery)).toBe(true)
    const ticket = query.mock.calls[0][2]
    expect(ticket.context).toEqual({ ...initial.controls.context, request: 92 })
    expect(ticket.headers).toEqual({
      'X-Gorazana-UI-Instance': 'directory', 'X-Gorazana-UI-Generation': '34', 'X-Gorazana-UI-Request': '92',
    })
  })

  it('rejects a nonnumeric schema version before giving the reference to the host', async () => {
    const loadSchema = vi.fn<RendererHost['loadSchema']>(async () => ({
      raw: JSON.stringify(fixtures.form.schema), pageID: fixtures.form.schema.page.id,
    }))
    const { runtime } = setup({ loadSchema })
    const initial = fixtures.form.response
    const raw = JSON.stringify({ ...initial, schemaRef: { ...initial.schemaRef, version: '2' } })
    await expect(runtime.acceptNavigation(raw)).rejects.toThrow()
    expect(loadSchema).not.toHaveBeenCalled()
  })

  it('cancels a superseded query without blanking the page, then ignores its late response', async () => {
    const slow = deferred<string>()
    const fast = deferred<string>()
    const query = vi.fn<NonNullable<RendererHost['list']>['query']>()
      .mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise)
    const { runtime } = setup({ list: listAdapter(query) })
    const session = runtime.acceptDocument(rawDocument('list'))
    const initial = session.requireDocument()
    const first = session.query({ ...listQuery, search: 'old' })
    const second = session.query({ ...listQuery, search: 'current' })
    const [older, newer] = query.mock.calls.map(call => call[2])
    expect(older.signal.aborted).toBe(true)
    expect(newer.signal.aborted).toBe(false)
    expect(session.requireDocument()).toBe(initial)
    fast.resolve(rawForTicket('list', newer).response)
    expect(await second).toBe(true)
    const accepted = session.requireDocument()
    slow.resolve(rawForTicket('list', older).response)
    expect(await first).toBe(false)
    expect(session.requireDocument()).toBe(accepted)
    expect(session.getSnapshot()).toMatchObject({ pending: [], error: null })
  })

  it('preserves the command lock when a query issued before the command completes first', async () => {
    const reading = deferred<string>()
    const command = deferred<{ kind: 'response'; raw: string }>()
    const query = vi.fn<NonNullable<RendererHost['list']>['query']>(() => reading.promise)
    const execute = vi.fn<RendererHost['execute']>(() => command.promise)
    const { runtime } = setup({ list: listAdapter(query), execute })
    const session = runtime.acceptDocument(rawDocument('list'))
    const controls = session.requireDocument().response.controls
    const archive = controls.bulk[0]
    const selection = { keys: [controls.records[0].key] }
    const read = session.query(listQuery)
    const first = session.execute(archive, selection)
    reading.resolve(rawForTicket('list', query.mock.calls[0][2]).response)
    expect(await read).toBe(true)
    const duplicate = session.execute(archive, selection)
    const ticket = execute.mock.calls[0][0].ticket
    command.resolve({ kind: 'response', raw: rawForTicket('list', ticket).response })
    expect(await first).toMatchObject({ kind: 'response' })
    await duplicate
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it('prevents a delayed schema load from replacing a newer authoritative document', async () => {
    const loading = deferred<{ raw: string; pageID: string }>()
    const loadSchema = vi.fn<RendererHost['loadSchema']>(() => loading.promise)
    const { runtime } = setup({ loadSchema })
    const initial = wire.decodeFixtureFormResponse(rawDocument('form').response)
    initial.controls.context.scope = 'operator.before-switch'
    const old = rawDocument('form', initial)
    const early = runtime.acceptNavigation(old.response)
    const outcome = early.then(() => 'accepted', error => error.name)
    const latest = runtime.acceptDocument(rawDocument('detail'))
    loading.resolve({ raw: old.schema, pageID: old.pageID })
    expect(await outcome).toBe('AbortError')
    expect(loadSchema.mock.calls[0][1].aborted).toBe(true)
    expect(latest.requireDocument().schema.page.id).toBe(fixtures.detail.schema.page.id)
  })

  it.each(['id', 'version'] as const)('invalidates a live response with a different schema %s', async key => {
    const { runtime } = setup({ execute: async ({ ticket }) => {
      const next = wire.decodeFixtureFormResponse(rawForTicket('form', ticket).response)
      if (key === 'id') next.schemaRef.id = fixtures.detail.schema.ref.id
      else next.schemaRef.version = 1
      const raw = JSON.stringify(next)
      expect(wire.decodeFixtureFormResponse(raw).schemaRef).toEqual(next.schemaRef)
      return { kind: 'response', raw }
    } })
    const page = runtime.acceptDocument(rawDocument('form'))
    const save = page.requireDocument().response.controls.page[0]
    expect(await page.execute(save)).toBeNull()
    expect(page.getSnapshot().document).toBeNull()
    expect(runtime.transport.snapshot(page.instance)).toBeNull()
    expect(page.currentAction(save)).toBeUndefined()
    expect(page.getSnapshot().error).toMatch(/reload/i)
  })

  it('rejects mismatched response correlation while retaining the last accepted page', async () => {
    const { runtime } = setup({ list: listAdapter(async (_, __, ticket) => {
      const next = wire.decodeFixtureListResponse(rawForTicket('list', ticket).response)
      next.controls.context.scope = 'another.operator'
      return JSON.stringify(next)
    }) })
    const page = runtime.acceptDocument(rawDocument('list'))
    const initial = page.requireDocument()
    expect(await page.query(listQuery)).toBe(false)
    expect(page.requireDocument()).toBe(initial)
    expect(page.getSnapshot().error).toMatch(/context mismatch/i)
  })
})

describe('renderer control replacement and scope changes', () => {
  it('revokes saved page, row, and bulk controls in the same list replacement', async () => {
    const openDrawer = vi.fn<NonNullable<RendererHost['openDrawer']>>()
    const { runtime, execute } = setup({ openDrawer, list: listAdapter(async (_, __, ticket) => {
      const next = wire.decodeFixtureListResponse(JSON.stringify(fixtures.list.emptyResponse))
      next.controls.context = { ...ticket.context }
      next.controls.page = []
      next.controls.bulk = []
      return JSON.stringify(next)
    }) })
    const page = runtime.acceptDocument(rawDocument('list'))
    const controls = page.requireDocument().response.controls
    const row = controls.records[0]
    const intents = [
      [controls.page[0], {}], [row.actions[0], { recordKey: row.key }], [controls.bulk[0], { keys: [row.key] }],
    ] as const
    for (const [action, invocation] of intents) expect(page.currentAction(action, invocation)).toBeDefined()
    expect(await page.query(listQuery)).toBe(true)
    expect(page.requireDocument().response.data).toEqual(fixtures.list.emptyResponse.data)
    for (const [action, invocation] of intents) {
      expect(page.currentAction(action, invocation)).toBeUndefined()
      expect(await page.execute(action, invocation)).toBeNull()
    }
    expect(openDrawer).not.toHaveBeenCalled()
    expect(execute).not.toHaveBeenCalled()
  })

  it('rechecks a destination action after an asynchronous unsaved-changes guard', async () => {
    const decision = deferred<boolean>()
    const guard = vi.fn(() => decision.promise)
    const openDrawer = vi.fn<NonNullable<RendererHost['openDrawer']>>()
    const { runtime } = setup({ openDrawer, list: listAdapter(async (_, __, ticket) => {
      const next = wire.decodeFixtureListResponse(rawForTicket('list', ticket).response)
      next.controls.records = []
      return JSON.stringify(next)
    }) })
    const page = runtime.acceptDocument(rawDocument('list'))
    const row = page.requireDocument().response.controls.records[0]
    page.setGuard(guard)
    const opening = page.execute(row.actions[0], { recordKey: row.key })
    expect(guard).toHaveBeenCalledOnce()
    expect(await page.query(listQuery)).toBe(true)
    decision.resolve(true)
    expect(await opening).toBeNull()
    expect(openDrawer).not.toHaveBeenCalled()
  })

  it('discards an approved destination when the authoritative response replaces its resolved target', async () => {
    const decision = deferred<boolean>()
    const openDrawer = vi.fn<NonNullable<RendererHost['openDrawer']>>(async (_, __, ticket) => rawForTicket('detail', ticket))
    const { runtime } = setup({ openDrawer, list: listAdapter(async (_, __, ticket) => {
      const next = wire.decodeFixtureListResponse(rawForTicket('list', ticket).response)
      next.controls.records[0].actions[0].target!.parameters = [{ name: 'record', value: 'rec_02' }]
      return JSON.stringify(next)
    }) })
    const page = runtime.acceptDocument(rawDocument('list'))
    const row = page.requireDocument().response.controls.records[0]
    page.setGuard(() => decision.promise)
    const open = page.execute(row.actions[0], { recordKey: row.key })
    expect(await page.query(listQuery)).toBe(true)
    decision.resolve(true)
    expect(await open).toBeNull()
    expect(openDrawer).not.toHaveBeenCalled()
  })

  it('revokes named actions on the next workspace response', async () => {
    const execute = vi.fn<RendererHost['execute']>(async ({ ticket }) => {
      const next = wire.decodeFixtureSchedulingResponse(rawForTicket('scheduling', ticket).response)
      next.controls.named = []
      return { kind: 'response', raw: JSON.stringify(next) }
    })
    const { runtime } = setup({ execute })
    const page = runtime.acceptDocument(rawDocument('scheduling'))
    const named = page.requireDocument().response.controls.named[0]
    expect(await page.execute(named.action, { namedSlot: named.slot })).toMatchObject({ kind: 'response' })
    expect(await page.execute(named.action, { namedSlot: named.slot })).toBeNull()
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it('matches a named control to its exact slot and record key', async () => {
    const { runtime, execute } = setup()
    const initial = wire.decodeFixtureSchedulingResponse(rawDocument('scheduling').response)
    const named = initial.controls.named[0]
    named.key = 'rec_01'
    const session = runtime.acceptDocument(rawDocument('scheduling', initial))
    expect(session.currentAction(named.action, { namedSlot: named.slot, recordKey: named.key })).toEqual(named.action)
    expect(session.currentAction(named.action, { namedSlot: named.slot, recordKey: 'rec_02' })).toBeUndefined()
    expect(await session.execute(named.action, { namedSlot: named.slot })).toBeNull()
    expect(execute).not.toHaveBeenCalled()
  })

  it('drops a secret draft on scope transition and refuses submission through stale form callbacks', async () => {
    const { runtime, execute } = setup()
    let session = runtime.acceptDocument(rawDocument('form'))
    const fields = pageFields(session.schema)
    const secret = fields.find(field => field.id === 'password')!
    const action = session.requireDocument().response.controls.page[0]
    const wrapper = ({ children }: { children: ReactNode }) => createElement(ConfirmProvider, {
      children: createElement(RendererProvider, { session, children }),
    })
    const form = renderHook(() => useFormState(secret.input!.model, fields, true), { wrapper })
    act(() => form.result.current.setValue(secret, 'unsent test value'))
    expect(form.result.current.getValue(secret)).toBe('unsent test value')
    const previous = form.result.current
    const next = wire.decodeFixtureFormResponse(rawDocument('form').response)
    next.controls.context.scope = 'replacement.operator'
    act(() => {
      session = runtime.acceptDocument(rawDocument('form', next))
      form.rerender()
    })
    expect(form.result.current.getValue(secret)).toBeUndefined()
    expect(await previous.submit(action)).toBe(false)
    await act(async () => { await form.result.current.submit(action) })
    expect(execute).toHaveBeenCalledTimes(1)
    expect(execute.mock.calls[0][0].input?.values.map(value => value.binding.property)).not.toContain('password')
  })
})

describe('renderer child sessions', () => {
  it('closes the drawer and cancels its outstanding work without changing the parent', async () => {
    const saving = deferred<{ kind: 'response'; raw: string }>()
    const execute = vi.fn<RendererHost['execute']>(() => saving.promise)
    const { runtime } = setup({ execute, openDrawer: async (_, __, ticket) => rawForTicket('form', ticket) })
    const parent = runtime.acceptDocument(rawDocument('list'))
    const original = parent.requireDocument()
    const row = original.response.controls.records[0]
    await parent.execute(row.actions.find(action => action.destination?.page === fixtures.form.schema.page.id)!, { recordKey: row.key })
    const [child] = runtime.drawers()
    expect(child.instance).not.toBe(parent.instance)
    const work = child.execute(child.requireDocument().response.controls.page[0])
    const ticket = execute.mock.calls[0][0].ticket
    expect(await runtime.closeDrawer(child.instance)).toBe(true)
    expect(ticket.signal.aborted).toBe(true)
    saving.resolve({ kind: 'response', raw: rawForTicket('form', ticket).response })
    expect(await work).toBeNull()
    expect(child.getSnapshot().document).toBeNull()
    expect(runtime.drawers()).toEqual([])
    expect(parent.requireDocument()).toBe(original)
  })

  it.each(['parent replaced', 'row controls revoked'])('discards a pending drawer when %s', async change => {
    const opening = deferred<RawDocument>()
    const openDrawer = vi.fn<NonNullable<RendererHost['openDrawer']>>(() => opening.promise)
    const { runtime } = setup({ openDrawer, list: listAdapter(async (_, __, ticket) => {
      const next = wire.decodeFixtureListResponse(JSON.stringify(fixtures.list.emptyResponse))
      next.controls.context = { ...ticket.context }
      return JSON.stringify(next)
    }) })
    const parent = runtime.acceptDocument(rawDocument('list'))
    const row = parent.requireDocument().response.controls.records[0]
    const open = parent.execute(row.actions[0], { recordKey: row.key })
    await vi.waitFor(() => expect(openDrawer).toHaveBeenCalledOnce())
    const ticket = openDrawer.mock.calls[0][2]
    if (change === 'parent replaced') runtime.acceptDocument(rawDocument('list'))
    else expect(await parent.query(listQuery)).toBe(true)
    opening.resolve(rawForTicket('detail', ticket))
    expect(await open).toBeNull()
    expect(runtime.drawers()).toHaveLength(0)
    expect(runtime.transport.snapshot(ticket.context.instance)).toBeNull()
  })

  it('ignores late related-list results after cancellation, including a host that ignores its signal', async () => {
    const loading = deferred<RawDocument>()
    const related = vi.fn<NonNullable<RendererHost['related']>>(() => loading.promise)
    const { runtime } = setup({ related })
    const parent = runtime.acceptDocument(rawDocument('detail'))
    const original = parent.requireDocument()
    const relation = fixtures.detail.schema.page.detail.related[0]
    const stop = new AbortController()
    const read = runtime.loadRelated(parent, relation, stop.signal)
    const ticket = related.mock.calls[0][2]
    stop.abort()
    expect(ticket.signal.aborted).toBe(true)
    loading.resolve(rawForTicket('list', ticket))
    await expect(read).rejects.toMatchObject({ name: 'AbortError' })
    expect(runtime.transport.snapshot(ticket.context.instance)).toBeNull()
    expect(parent.requireDocument()).toBe(original)
  })
})

describe('renderer contracts', () => {
  it('rejects unknown action options before publishing a replacement', async () => {
    const { runtime } = setup({ list: listAdapter(async (_, __, ticket) => {
      const next = wire.decodeFixtureListResponse(rawForTicket('list', ticket).response)
      const page = next.controls.page[0]
      return JSON.stringify({ ...next, controls: { ...next.controls, page: [{ ...page, options: { ...page.options, unknown: true } }] } })
    }) })
    const session = runtime.acceptDocument(rawDocument('list'))
    const original = session.requireDocument()
    expect(await session.query(listQuery)).toBe(false)
    expect(session.getSnapshot().error).toBeTruthy()
    expect(session.requireDocument()).toBe(original)
  })

  it('rejects an installed renderer whose options contract differs from the manifest', () => {
    const selected = registry.manifest.types.find(type => type.ref.id === 'react.action.export')!
    expect(() => createReactRegistry({ manifest: {
      ...registry.manifest, types: [{ ...selected, optionsContract: 'different-contract' }],
    } })).toThrow(/unselected renderer contract/i)
  })
})

describe('list exports and saved views', () => {
  it('uses the current page export with a validated visible projection and selection', async () => {
    const execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'download' }))
    const { runtime } = setup({ execute })
    const page = runtime.acceptDocument(rawDocument('list'))
    const document = page.requireDocument()
    if (document.schema.page.kind !== 'list') throw Error('Expected list')
    const action = document.response.controls.page.find(action => action.type.id === 'react.action.export')!
    const columns = [document.schema.page.list.columns![0].id]
    const keys = [document.response.controls.records[0].key]
    expect(await page.execute(action, { export: { columns, keys } })).toEqual({ kind: 'download' })
    expect(execute.mock.calls[0][0]).toMatchObject({ export: { columns, keys } })
    expect(execute.mock.calls[0][0].keys).toBeUndefined()
    await expect(page.execute(action, { export: { columns: ['unlisted'] } })).rejects.toThrow('Invalid export columns')
    await expect(page.execute(action, { export: { columns, keys: ['not-current'] } })).rejects.toThrow('Invalid export selection')
    await expect(page.execute(action, { export: { columns: [...columns, ...columns] } })).rejects.toThrow('Invalid export columns')
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it('deletes only a current saved view through a correlated replacement', async () => {
    const deleteView = vi.fn<NonNullable<NonNullable<RendererHost['list']>['deleteView']>>(async (_, __, ticket) => rawForTicket('list', ticket).response)
    const adapter = listAdapter(async (_, __, ticket) => rawForTicket('list', ticket).response)
    adapter.state = () => ({ query: listQuery, pagination: { mode: 'cursor', limit: 25 }, views: [{ id: 'mine', name: 'Mine', query: listQuery }] })
    adapter.deleteView = deleteView
    const { runtime } = setup({ list: adapter })
    const page = runtime.acceptDocument(rawDocument('list'))
    await expect(page.deleteView('missing')).rejects.toThrow('Saved view is unavailable')
    expect(deleteView).not.toHaveBeenCalled()
    expect(await page.deleteView('mine')).toBe(true)
    expect(deleteView.mock.calls[0][0]).toBe('mine')
    expect(page.getSnapshot()).toMatchObject({ pending: [], error: null })
  })
})
