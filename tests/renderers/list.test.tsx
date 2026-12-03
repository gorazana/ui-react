import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Component, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import type { RequestTicket } from '../../src/lib/ui/transport'
import { ListRenderer } from '../../src/renderers/ListRenderer'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime } from '../../src/renderers/runtime'
import type { ListPresentation, ListQuery, RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const fixture = fixtures.list
const registry = createReactRegistry()
type Adapter = NonNullable<RendererHost['list']>
type ListResponse = ReturnType<typeof wire.decodeFixtureListResponse>
const response = () => wire.decodeFixtureListResponse(JSON.stringify(fixture.response))

function rawForTicket(query: ListQuery, ticket: RequestTicket, edit?: (next: ListResponse) => void): string {
  const next = response()
  next.controls.context = { ...ticket.context }
  next.data.query.search = query.search
  next.data.query.filters = query.filters
  next.data.state.sort = query.sort
  next.data.state.visibleColumns = query.columns
  next.data.state.pagination.page = query.page
  next.data.state.pagination.nextCursor = query.page === 1 ? 'cursor:2' : null
  edit?.(next)
  return JSON.stringify(next)
}

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null }
  static getDerivedStateFromError(error: Error) { return { error: error.message } }
  render() { return this.state.error ? <p role="alert">{this.state.error}</p> : this.props.children }
}

function mount({ adapter, embedded = false, edit, editList, paging }: {
  adapter?: Partial<Adapter>
  embedded?: boolean
  edit?: (next: ListResponse) => void
  editList?: (list: wire.ListPage) => void
  paging?: wire.PagingMode
} = {}) {
  const schema = wire.decodePageSchema(JSON.stringify(fixture.schema))
  if (schema.page.kind !== 'list') throw new Error('Expected list fixture')
  editList?.(schema.page.list)
  const initial = response()
  if (paging) {
    schema.page.list.paging = paging
    initial.data.state.pagination.mode = paging
  }
  if (paging !== 'page_number') initial.data.state.pagination.nextCursor = 'cursor:2'
  edit?.(initial)
  const rawSchema = wire.encodePageSchema(schema)
  const execute = vi.fn<RendererHost['execute']>(async ({ action }) => ({ kind: action.type.id === 'react.action.export' ? 'download' : 'navigation' }))
  const query = vi.fn<Adapter['query']>(async (query, _, ticket) => rawForTicket(query, ticket))
  const runtime = new RendererRuntime(registry, {
    decodeSchema: wire.decodePageSchema, decodeResponse: wire.decodeFixtureListResponse,
    loadSchema: async () => ({ raw: rawSchema, pageID: schema.page.id }),
    resolveRoute: target => ({ url: `/fixture/${target.name}`, method: 'post' }), execute,
    list: { state: listState, query, ...adapter },
  })
  const session = runtime.acceptDocument({ response: JSON.stringify(initial), schema: rawSchema, pageID: schema.page.id })
  render(<Boundary><ConfirmProvider><RendererProvider session={session}>
    <ListRenderer embedded={embedded} />
  </RendererProvider></ConfirmProvider></Boundary>, { onCaughtError: () => {} })
  return { execute, query, session }
}

function listState(document: Parameters<Adapter['state']>[0]): ListPresentation {
  const data = document.response.data as wire.ListData
  const { page, total, ...pagination } = data.state.pagination
  const base = { page: page ?? 1, limit: pagination.limit }
  return {
    query: { ...base, search: data.query.search, filters: data.query.filters ?? [], sort: data.state.sort ?? [], columns: data.state.visibleColumns ?? [] },
    pagination: { ...pagination, page: page ?? undefined, total: total ?? undefined },
    views: (data.state.savedViews ?? []).map(view => ({ id: view.id, name: view.name,
      query: { ...base, page: 1, search: view.search, filters: view.filters ?? [], sort: view.sort ?? [], columns: view.columns ?? [] } })),
  }
}

describe('described list boundary', () => {
  it('keeps the cursor and back stack on the last accepted page when a request fails', async () => {
    const query = vi.fn<Adapter['query']>()
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockImplementation(async (input, _, ticket) => rawForTicket(input, ticket))
    mount({ adapter: { query } })
    const next = screen.getByRole('button', { name: 'Next' })
    const previous = screen.getByRole('button', { name: 'Previous' })
    fireEvent.click(next)
    await waitFor(() => expect(next).toBeEnabled())
    expect(previous).toBeDisabled()
    fireEvent.click(next)
    await waitFor(() => expect(previous).toBeEnabled())
    expect(query.mock.calls[1][0]).toMatchObject({ page: 2, cursor: 'cursor:2' })
    fireEvent.click(previous)
    await waitFor(() => expect(next).toBeEnabled())
    expect(query.mock.calls[2][0]).toMatchObject({ page: 1, cursor: undefined })
    expect(previous).toBeDisabled()
  })

  it('allows choosing a filter operator before entering its value', async () => {
    const { query } = mount()
    const name = screen.getByRole('textbox', { name: 'Name contains' })
    const operator = within(name.closest('.ui-renderer-filter')!).getByRole('combobox', { name: 'Match' })
    fireEvent.change(operator, { target: { value: 'eq' } })
    expect(operator).toHaveValue('eq')
    expect(query).not.toHaveBeenCalled()
    fireEvent.change(name, { target: { value: 'Ari Morgan' } })
    await waitFor(() => expect(query).toHaveBeenCalledWith(expect.objectContaining({
      filters: [{ id: 'filter_name', operator: 'eq', value: 'Ari Morgan' }],
    }), expect.anything(), expect.anything()))
  })

  it.each([0, 1, 1.5])('rejects an invalid reported limit of %s for three rows', async limit => {
    mount({ adapter: { state(document) {
      const present = listState(document)
      return { ...present, pagination: { ...present.pagination, limit } }
    } } })
    expect(await screen.findByRole('alert')).toHaveTextContent('List response violates its server paging contract')
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('rejects a numbered list beyond its reported final page', async () => {
    mount({ paging: 'page_number', edit(next) { next.data.state.pagination.page = 2 } })
    expect(await screen.findByRole('alert')).toHaveTextContent('List response violates its server paging contract')
  })

  it('rejects a query naming a column outside the description', async () => {
    mount({ edit(next) { next.data.state.visibleColumns = ['unknown'] } })
    expect(await screen.findByRole('alert')).toHaveTextContent('List response violates its server paging contract')
  })

  it('retains view and column controls for a list without a search binding', () => {
    mount({ editList(list) { delete list.search } })
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.getByText('Columns', { exact: true })).toBeVisible()
    expect(screen.getByText('Saved views', { exact: true })).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Record status' })).toBeEnabled()
  })

  it('rejects a search term on a list without a search binding', async () => {
    mount({ editList(list) { delete list.search }, edit(next) { next.data.query.search = 'Unsupported' } })
    expect(await screen.findByRole('alert')).toHaveTextContent('List response violates its server paging contract')
  })

  it('shows a setup action on a populated list when its contract allows it', () => {
    mount({ edit(next) {
      const [action] = fixture.emptyResponse.controls.page
      next.controls.page.push(wire.decodeActionControl(JSON.stringify({ ...action, options: { emptyOnly: false } })))
    } })
    expect(screen.getByRole('link', { name: 'Set up a record' })).toBeVisible()
    expect(screen.getByRole('rowheader', { name: 'Ari Morgan' })).toBeVisible()
  })

  it('keeps export on an embedded list and supplies only displayed columns and selected row keys', async () => {
    const { execute } = mount({ embedded: true })
    fireEvent.click(screen.getByText('Columns', { exact: true }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }))
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    await waitFor(() => expect(execute).toHaveBeenCalledTimes(1))
    const columns = fixture.response.data.state.visibleColumns.filter(key => key !== 'email')
    expect(execute.mock.calls[0][0].export).toEqual({ columns })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select record rec_02' }))
    fireEvent.click(screen.getByRole('button', { name: 'Export selected' }))
    await waitFor(() => expect(execute).toHaveBeenCalledTimes(2))
    expect(execute.mock.calls[1][0]).toMatchObject({ export: { columns, keys: ['rec_02'] } })
    expect(execute.mock.calls[1][0].keys).toBeUndefined()
  })

  it.each(['selected record is removed', 'resolved target changes'])('discards an open bulk confirmation when the %s', async change => {
    const { execute, session } = mount()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select record rec_01' }))
    fireEvent.click(screen.getByRole('button', { name: 'Archive selected' }))
    const dialog = await screen.findByRole('dialog')
    const ticket = session.runtime.transport.begin(session.instance)
    const next = response()
    next.controls.context = { ...ticket.context }
    if (change === 'selected record is removed') {
      next.controls.records = next.controls.records.filter(row => row.key !== 'rec_01')
      next.data.rows = next.data.rows!.filter(row => row.key !== 'rec_01')
    } else {
      next.controls.bulk[0].target!.parameters = [{ name: 'batch', value: 'replacement' }]
    }
    act(() => { expect(session.runtime.transport.accept(ticket, next)).toBe('accepted') })
    await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Archive selected' })) })
    expect(execute).not.toHaveBeenCalled()
    expect(dialog).not.toBeVisible()
  })

  it('executes a confirmed bulk action with its original response and selection', async () => {
    const { execute } = mount()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select record rec_01' }))
    fireEvent.click(screen.getByRole('button', { name: 'Archive selected' }))
    expect(execute).not.toHaveBeenCalled()
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Archive selected' }))
    await waitFor(() => expect(execute).toHaveBeenCalledWith(expect.objectContaining({ keys: ['rec_01'] })))
  })

  it('deletes the currently selected saved view through the host adapter', async () => {
    const deleteView = vi.fn<NonNullable<Adapter['deleteView']>>(async (_, doc, ticket) => rawForTicket(listState(doc).query, ticket, next => { next.data.state.savedViews = [] }))
    mount({ adapter: { deleteView } })
    fireEvent.click(screen.getByText('Saved views', { exact: true }))
    const select = screen.getByRole('combobox', { name: 'View' })
    fireEvent.change(select, { target: { value: 'active_directory' } })
    const remove = await screen.findByRole('button', { name: 'Delete view' })
    await waitFor(() => expect(remove).toBeEnabled())
    fireEvent.click(remove)
    await waitFor(() => expect(deleteView).toHaveBeenCalledWith('active_directory', expect.anything(), expect.anything()))
    await waitFor(() => expect(within(select).queryByRole('option', { name: 'Active directory' })).toBeNull())
  })
})
