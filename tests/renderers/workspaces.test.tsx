import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Component, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import { readModel } from '../../src/renderers/bindings'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime, type RendererSession } from '../../src/renderers/runtime'
import type { RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const workspaces = {
  branding: { load: () => import('../../src/workspaces/branding'), decode: wire.decodeFixtureBrandingResponse, tabs: ['Preview', 'Assets'] },
  cms: { load: () => import('../../src/workspaces/cms'), decode: wire.decodeFixtureCMSResponse, tabs: ['Preview', 'Pages'] },
  document: { load: () => import('../../src/workspaces/document'), decode: wire.decodeFixtureDocumentResponse, tabs: ['Preview', 'Outline'] },
  report: { load: () => import('../../src/workspaces/report'), decode: wire.decodeFixtureReportResponse, tabs: ['Preview', 'Sources'] },
  scheduling: { load: () => import('../../src/workspaces/scheduling'), decode: wire.decodeFixtureSchedulingResponse, tabs: ['Schedule', 'Blocks'] },
  task_board: { load: () => import('../../src/workspaces/task_board'), decode: wire.decodeFixtureTaskBoardResponse, tabs: ['Board', 'Tasks'] },
  timetable: { load: () => import('../../src/workspaces/timetable'), decode: wire.decodeFixtureTimetableResponse, tabs: ['Timetable', 'Sessions'] },
} as const

type Workspace = keyof typeof workspaces
type WorkspaceResponse = ReturnType<(typeof workspaces)[Workspace]['decode']>
const kinds = Object.keys(workspaces) as Workspace[]

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null }
  static getDerivedStateFromError(error: Error) { return { error: error.message } }
  render() { return this.state.error ? <p role="alert">{this.state.error}</p> : this.props.children }
}

function mount(kind: Workspace, {
  edit, editOptions, installedLoader = false, execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'navigation' })),
}: {
  edit?: (response: WorkspaceResponse) => void
  editOptions?: (options: wire.WorkspaceOptions) => unknown
  installedLoader?: boolean
  execute?: RendererHost['execute']
} = {}) {
  const fixture = fixtures[kind]
  const spec = workspaces[kind]
  const schema = wire.decodePageSchema(JSON.stringify(fixture.schema))
  if (schema.page.kind !== 'special') throw new Error('Expected special page fixture')
  const response = () => spec.decode(JSON.stringify(fixture.response))
  const initial = response()
  edit?.(initial)
  const type = schema.page.special.type
  const load = vi.fn(spec.load)
  const registry = createReactRegistry({ workspaceLoaders: installedLoader ? { [`${type.id}@${type.version}`]: load } : {} })
  const rawSchema = wire.encodePageSchema(schema)
  const host: RendererHost = {
    decodeSchema: wire.decodePageSchema, decodeResponse: spec.decode,
    loadSchema: async () => ({ raw: rawSchema, pageID: schema.page.id }),
    resolveRoute: route => ({ url: `/fixture/${route.name}`, method: 'get' }), execute,
  }
  const session = new RendererRuntime(registry, host).acceptDocument({
    schema: rawSchema, pageID: schema.page.id, response: JSON.stringify(initial),
  })
  const document = session.requireDocument()
  const data = readModel(document.schema, document.response.data, schema.page.special.data)
  const options = editOptions ? editOptions(schema.page.special.options as wire.WorkspaceOptions) : schema.page.special.options
  render(<Boundary><ConfirmProvider><RendererProvider session={session}>
    <SpecialPage session={session} type={type} options={options} data={data} label={schema.page.title.key} />
  </RendererProvider></ConfirmProvider></Boundary>, { onCaughtError: () => {} })
  return { session, response, load, execute }
}

function SpecialPage({ session, type, ...props }: { session: RendererSession; type: wire.TypeRef; options: unknown; data: unknown; label: string }) {
  return session.runtime.registry.render('page', type, props)
}

describe('described workspace plugins', () => {
  it.each(kinds)('renders the %s preview, filters items and inspects a selection', async kind => {
    const { load, execute } = mount(kind, { installedLoader: true })
    const fixture = fixtures[kind]
    const [preview, items] = workspaces[kind].tabs
    const [first, second] = fixture.response.data.workspace.items
    const previewPanel = await screen.findByRole('tabpanel', { name: preview })
    const inspector = screen.getByRole('region', { name: 'Selected item' })
    expect(load).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('tab', { name: preview })).toHaveAttribute('aria-selected', 'true')
    expect(previewPanel).toHaveTextContent(first.title)
    expect(inspector).toHaveTextContent(first.description)

    fireEvent.click(screen.getByRole('tab', { name: items }))
    const itemsPanel = within(screen.getByRole('tabpanel', { name: items }))
    fireEvent.click(itemsPanel.getByRole('button', { name: second.title }))
    expect(inspector).toHaveTextContent(second.description)
    const filter = screen.getByRole('combobox', { name: 'Status filter' })
    fireEvent.change(filter, { target: { value: first.status } })
    if (first.status === second.status) {
      expect(itemsPanel.getByRole('button', { name: second.title })).toBeVisible()
      expect(inspector).toHaveTextContent(second.description)
    } else {
      expect(itemsPanel.queryByRole('button', { name: second.title })).toBeNull()
      expect(inspector).toHaveTextContent(first.description)
    }
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    await waitFor(() => expect(execute).toHaveBeenCalledWith(expect.objectContaining({
      namedSlot: 'workspace.refresh', action: expect.objectContaining({ id: fixture.response.controls.named[0].action.id }),
    })))
    fireEvent.click(await screen.findByRole('link', { name: 'Open directory' }))
    await waitFor(() => expect(execute).toHaveBeenCalledWith(expect.objectContaining({
      namedSlot: 'workspace.primary', action: expect.objectContaining({ id: fixture.response.controls.named[1].action.id }),
    })))
  })

  it('loads the default registry and keeps one report preview column visible', async () => {
    const { load } = mount('report')
    const table = within(await screen.findByRole('tabpanel', { name: 'Preview' })).getByRole('table')
    const picker = screen.getByRole('group', { name: 'Report columns' })
    expect(load).not.toHaveBeenCalled()
    fireEvent.click(within(picker).getByRole('checkbox', { name: 'Description' }))
    fireEvent.click(within(picker).getByRole('checkbox', { name: 'Status' }))
    expect(within(table).getAllByRole('columnheader')).toHaveLength(1)
    expect(within(picker).getByRole('checkbox', { name: 'Title' })).toBeDisabled()
  })

  it('uses replacement named controls and hides commands whose slots were removed', async () => {
    const { session, response, execute } = mount('scheduling')
    expect(await screen.findByRole('button', { name: 'Refresh' })).toBeEnabled()
    const next = response()
    next.controls.named[0].action.enabled = false
    next.controls.named[0].action.reason = { key: 'Scheduling is locked' }
    next.controls.named.splice(1)
    const ticket = session.runtime.transport.begin(session.instance)
    next.controls.context = { ...ticket.context }
    act(() => { expect(session.runtime.transport.accept(ticket, next)).toBe('accepted') })
    expect(screen.queryByRole('link', { name: 'Open directory' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled()
    expect(screen.getByText('Scheduling is locked')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(execute).not.toHaveBeenCalled()
  })

  it('shows current items after a refresh removes the selected status', async () => {
    const execute = vi.fn<RendererHost['execute']>(async ({ ticket }) => {
      const next = wire.decodeFixtureTaskBoardResponse(JSON.stringify(fixtures.task_board.response))
      next.controls.context = { ...ticket.context }
      next.data.workspace.items = next.data.workspace.items!.filter(item => item.status !== 'todo')
      return { kind: 'response', raw: JSON.stringify(next) }
    })
    mount('task_board', { execute })
    const board = within(await screen.findByRole('tabpanel', { name: 'Board' }))
    const filter = screen.getByRole('combobox', { name: 'Status filter' })
    fireEvent.change(filter, { target: { value: 'todo' } })
    expect(board.queryByRole('button', { name: /Review launch copy/ })).toBeNull()
    expect(board.getByRole('button', { name: /Check mobile navigation/ })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(await board.findByRole('button', { name: /Review launch copy/ })).toBeVisible()
    expect(filter).toHaveValue('')
    expect(within(filter).queryByRole('option', { name: 'todo' })).toBeNull()
    expect(board.queryByRole('button', { name: /Check mobile navigation/ })).toBeNull()
  })

  it('shows the empty workspace when its Go slice is nil and has no commands without named controls', async () => {
    mount('cms', { edit(response) { response.data.workspace.items = null; response.controls.named = [] } })
    expect(await screen.findByText('No items to display')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Selected item' })).toHaveTextContent('Select an item to inspect it.')
    expect(screen.queryByRole('button', { name: 'Refresh' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Open directory' })).toBeNull()
  })

  it('rejects workspace item counts beyond the renderer bound', async () => {
    mount('branding', { edit(response) {
      const sample = response.data.workspace.items![0]
      response.data.workspace.items = Array.from({ length: 501 }, (_, index) => ({ ...sample, key: `item_${index}` }))
    } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Workspace requires bounded typed items')
    expect(screen.queryByRole('button', { name: 'Refresh' })).toBeNull()
  })

  it('rejects ambiguous item keys before exposing actions', async () => {
    mount('document', { edit(response) {
      response.data.workspace.items![1].key = response.data.workspace.items![0].key
    } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Duplicate workspace item keys')
    expect(screen.queryByRole('button', { name: 'Refresh' })).toBeNull()
  })

  it('rejects an unknown workspace option before loading the plugin', async () => {
    const { load } = mount('task_board', { installedLoader: true, editOptions: options => ({ ...options, template: 'untrusted' }) })
    expect(await screen.findByRole('alert')).toHaveTextContent(/template/)
    expect(load).not.toHaveBeenCalled()
  })
})
