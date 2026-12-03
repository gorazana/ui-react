import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import type { RequestTicket } from '../../src/lib/ui/transport'
import { DetailRenderer } from '../../src/renderers/DetailRenderer'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime, type RendererSession } from '../../src/renderers/runtime'
import type { RawDocument, RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const detailFixture = fixtures.detail
const listFixture = fixtures.list
const detailResponse = () => wire.decodeFixtureDetailResponse(JSON.stringify(detailFixture.response))
const listResponse = () => wire.decodeFixtureListResponse(JSON.stringify(listFixture.response))
const registry = createReactRegistry()

function rawRelated(ticket: RequestTicket, name = 'Jules Okoro'): RawDocument {
  const next = listResponse()
  next.controls.context = { ...ticket.context }
  next.data.rows = [{ ...next.data.rows![1], name }]
  next.data.summary.total = 1
  next.data.state.pagination.total = 1
  next.controls.records = next.controls.records.filter(record => record.key === 'rec_02')
  return { schema: JSON.stringify(listFixture.schema), response: JSON.stringify(next), pageID: listFixture.schema.page.id }
}

function mount(options: Partial<RendererHost> = {}, editSchema?: (schema: wire.PageDetail) => void) {
  const schema = wire.decodePageSchema(JSON.stringify(detailFixture.schema))
  if (schema.page.kind !== 'detail') throw new Error('Expected detail fixture')
  editSchema?.(schema.page)
  const host: RendererHost = {
    decodeSchema: wire.decodePageSchema,
    decodeResponse: (raw, page) => page === listFixture.schema.page.id ? wire.decodeFixtureListResponse(raw) : wire.decodeFixtureDetailResponse(raw),
    loadSchema: async () => ({ raw: wire.encodePageSchema(schema), pageID: schema.page.id }),
    resolveRoute: target => ({ url: `/fixture/${target.name}`, method: 'get' }),
    execute: async () => ({ kind: 'navigation' }),
    list: {
      state(document) {
        const data = document.response.data as wire.ListData
        const { page, total, ...pagination } = data.state.pagination
        return {
          query: { search: data.query.search, filters: data.query.filters ?? [], sort: data.state.sort ?? [],
            limit: pagination.limit, page: page ?? 1, columns: data.state.visibleColumns ?? [] },
          pagination: { ...pagination, page: page ?? undefined, total: total ?? undefined },
          views: [],
        }
      },
      async query(query, _, ticket) { return rawRelated(ticket, query.search).response },
    },
    ...options,
  }
  const runtime = new RendererRuntime(registry, host)
  const load = (response = detailResponse()) => runtime.acceptDocument({
    schema: wire.encodePageSchema(schema), pageID: schema.page.id, response: JSON.stringify(response),
  })
  const tree = (session: RendererSession) => <ConfirmProvider><RendererProvider session={session}><DetailRenderer /></RendererProvider></ConfirmProvider>
  const session = load()
  const view = render(tree(session))
  return { ...view, runtime, session, load, tree }
}

describe('described detail', () => {
  it('renders the record heading, status, read-only fields, tabs and timeline', async () => {
    await act(async () => { mount({}, page => {
      const content = page.detail.content
      content.tabs = [{ id: 'history_tab', label: { key: 'History' }, sections: [content.sections!.pop()!] }]
    }) })
    const heading = screen.getByRole('heading', { name: 'Record details' })
    expect(heading.closest('.ui-record-hero')).toContainElement(screen.getByText('Active'))
    expect(screen.getByRole('link', { name: 'Edit record' })).toBeVisible()
    expect((await screen.findByText('Ari Morgan')).closest('dd')).toBeVisible()
    expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull()
    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Profile updated').closest('li')).toHaveTextContent('Contact information verified')
  })

  it('uses the related server response and preserves its independent list queries', async () => {
    const related = vi.fn<NonNullable<RendererHost['related']>>(async (_, __, ticket) => rawRelated(ticket))
    mount({ related })
    const region = screen.getByRole('region', { name: 'Related records' })
    expect(within(region).getByRole('status')).toHaveTextContent('Loading related records')
    expect(await within(region).findByRole('rowheader', { name: 'Jules Okoro' })).toBeVisible()
    expect(related.mock.calls[0][0]).toMatchObject({ id: 'directory', page: listFixture.schema.page.id })
    expect(related.mock.calls[0][1].response.data).toMatchObject({ record: { key: 'rec_01' } })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(within(region).getByRole('button', { name: 'Export CSV' })).toBeVisible()
    fireEvent.change(within(region).getByRole('searchbox', { name: 'Search records' }), { target: { value: 'Server result' } })
    fireEvent.submit(within(region).getByRole('search'))
    expect(await within(region).findByRole('rowheader', { name: 'Server result' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Record details' })).toBeVisible()
  })

  it('distinguishes an unavailable adapter from a failed request and allows retry', async () => {
    const unavailable = mount()
    expect(screen.getByRole('status')).toHaveTextContent('Related records are unavailable')
    expect(screen.queryByRole('table')).toBeNull()
    unavailable.unmount()

    const related = vi.fn<NonNullable<RendererHost['related']>>()
      .mockRejectedValueOnce(new Error('Unreachable'))
      .mockImplementationOnce(async (_, __, ticket) => rawRelated(ticket))
    mount({ related })
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load related records')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('rowheader', { name: 'Jules Okoro' })).toBeVisible()
  })

  it('cancels related reads when replaced and excludes stale related data and omitted controls', async () => {
    let previous!: { finish: (raw: RawDocument) => void; ticket: RequestTicket }
    const related = vi.fn<NonNullable<RendererHost['related']>>()
      .mockImplementationOnce((_, __, ticket) => new Promise(finish => { previous = { finish, ticket } }))
      .mockImplementationOnce(async (_, __, ticket) => rawRelated(ticket, 'Current related record'))
    const { session } = mount({ related })
    const next = detailResponse()
    const replacement = session.runtime.transport.begin(session.instance)
    next.controls.context = { ...replacement.context }
    next.controls.page = []
    next.controls.fields = []
    act(() => { expect(session.runtime.transport.accept(replacement, next)).toBe('accepted') })
    expect(previous.ticket.signal.aborted).toBe(true)
    expect(await screen.findByRole('rowheader', { name: 'Current related record' })).toBeVisible()
    await act(async () => previous.finish(rawRelated(previous.ticket, 'Previous related record')))
    expect(screen.queryByText('Previous related record')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Edit record' })).toBeNull()
    expect(screen.queryByText('ari@example.test')).toBeNull()
  })

  it('cancels a pending related read when the detail unmounts', async () => {
    let pending!: { finish: (raw: RawDocument) => void; ticket: RequestTicket }
    const { unmount, runtime } = mount({ related: (_, __, ticket) => new Promise(finish => { pending = { finish, ticket } }) })
    unmount()
    expect(pending.ticket.signal.aborted).toBe(true)
    await act(async () => pending.finish(rawRelated(pending.ticket)))
    expect(runtime.transport.snapshot(pending.ticket.context.instance)).toBeNull()
  })
})
