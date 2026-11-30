import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createDescribedPage, createReactRegistry, RendererRequestError, RendererRuntime, RendererSurface } from '../../src/renderers'
import * as wire from '../../src/renderers/generated/wire'
import type { RawDocument, RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const registry = createReactRegistry()
const contract = {
  dashboard: wire.decodeFixtureDashboardResponse,
  detail: wire.decodeFixtureDetailResponse,
  form: wire.decodeFixtureFormResponse,
  settings: wire.decodeFixtureSettingsResponse,
  scheduling: wire.decodeFixtureSchedulingResponse,
}
type Kind = keyof typeof contract
const kinds = Object.keys(contract) as Kind[]
const schema = (kind: Kind) => ({ raw: JSON.stringify(fixtures[kind].schema), pageID: fixtures[kind].schema.page.id })
function documentFor(kind: Kind): RawDocument {
  return { pageID: fixtures[kind].schema.page.id, schema: JSON.stringify(fixtures[kind].schema), response: JSON.stringify(fixtures[kind].response) }
}
function host(overrides: Partial<RendererHost> = {}): RendererHost {
  return {
    decodeSchema: wire.decodePageSchema,
    decodeResponse(raw, pageID) {
      const kind = kinds.find(item => fixtures[item].schema.page.id === pageID)
      if (!kind) throw new Error('Unexpected fixture page')
      return contract[kind](raw)
    },
    async loadSchema(ref) {
      const kind = kinds.find(item => fixtures[item].schema.ref.id === ref.id)
      if (!kind) throw new Error('Unexpected fixture reference')
      return schema(kind)
    },
    resolveRoute: () => ({ url: '/directory', method: 'get' }),
    execute: async () => ({ kind: 'navigation' }),
    ...overrides,
  }
}

describe('public renderer surface and Inertia bootstrap', () => {
  it('hides the previous document immediately, ignores late schema loads and cancels them on unmount', async () => {
    const pending: { signal: AbortSignal; release: (value: ReturnType<typeof schema>) => void }[] = []
    const Page = createDescribedPage({ registry, host: host({ loadSchema: (_ref, signal) =>
      new Promise(release => pending.push({ signal, release })) }) })
    const view = render(<Page ui={fixtures.settings.response} />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
    await act(async () => pending[0].release(schema('settings')))
    expect(await screen.findByRole('heading', { name: 'Directory settings' })).toBeVisible()
    view.rerender(<Page ui={fixtures.dashboard.response} />)
    expect(screen.queryByRole('heading', { name: 'Directory settings' })).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
    view.rerender(<Page ui={JSON.stringify(fixtures.scheduling.response)} />)
    expect(pending[1].signal.aborted).toBe(true)
    await act(async () => { pending[2].release(schema('scheduling')); pending[1].release(schema('dashboard')) })
    expect(await screen.findByRole('heading', { name: fixtures.scheduling.schema.page.title.key, level: 1 })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Directory overview' })).toBeNull()
    view.rerender(<Page ui={fixtures.form.response} />)
    view.unmount()
    expect(pending[3].signal.aborted).toBe(true)
    await act(async () => pending[3].release(schema('form')))
  })

  it('fails closed on an invalid concrete response and recovers on the next authorized navigation', async () => {
    const Page = createDescribedPage({ registry, host: host() })
    const view = render(<Page ui={{ ...fixtures.settings.response, data: { input: { name: 'Private value' } } }} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('This page could not be loaded')
    expect(screen.queryByText('Private value')).toBeNull()
    view.rerender(<Page ui={fixtures.dashboard.response} />)
    expect(await screen.findByRole('heading', { name: 'Directory overview' })).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps the parent mounted, runs the child dirty guard and restores opener focus when its drawer closes', async () => {
    const layout = vi.fn<NonNullable<RendererHost['layout']>>((kind, children) => <main aria-label={kind}>{children}</main>)
    const openDrawer = vi.fn<NonNullable<RendererHost['openDrawer']>>(async (_action, _document, ticket) => {
      const child = documentFor('form')
      const data = wire.decodeFixtureFormResponse(child.response)
      data.controls.context = { ...ticket.context }
      child.response = JSON.stringify(data)
      return child
    })
    const runtime = new RendererRuntime(registry, host({ openDrawer, layout }))
    const session = runtime.acceptDocument(documentFor('detail'))
    render(<RendererSurface session={session} />)
    const parent = await screen.findByRole('heading', { name: fixtures.detail.schema.page.title.key, level: 1 })
    const opener = screen.getByRole('link', { name: 'Edit record' })
    opener.focus()
    fireEvent.click(opener)
    const dialog = await screen.findByRole('dialog', { name: 'Edit record' })
    const child = within(dialog)
    const name = await child.findByLabelText('Name')
    expect(openDrawer).toHaveBeenCalledOnce()
    expect(child.queryByRole('main')).toBeNull()
    expect(parent).toBeInTheDocument()
    expect(runtime.drawers()[0].instance).not.toBe(session.instance)
    fireEvent.change(name, { target: { value: 'Pending drawer draft' } })
    fireEvent.click(child.getByRole('link', { name: 'Close' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Keep editing' }))
    expect(child.getByLabelText('Name')).toHaveValue('Pending drawer draft')
    fireEvent.click(child.getByRole('link', { name: 'Close' }))
    const confirmation = await screen.findByRole('dialog', { name: 'Discard changes?' })
    fireEvent.click(within(confirmation).getByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit record' })).toBeNull())
    expect(parent).toBeInTheDocument()
    expect(opener).toHaveFocus()
    expect(runtime.drawers()).toHaveLength(0)
  })

  it('shows recoverable request errors and removes data and actions on an authorization failure', async () => {
    const execute = vi.fn<RendererHost['execute']>()
      .mockRejectedValueOnce(new RendererRequestError('Save temporarily unavailable', 503))
      .mockRejectedValueOnce(new RendererRequestError('Revoked', 403))
    const runtime = new RendererRuntime(registry, host({ execute }))
    const session = runtime.acceptDocument(documentFor('settings'))
    render(<RendererSurface session={session} withLayout={false} />)
    const name = await screen.findByLabelText('Directory name')
    fireEvent.change(name, { target: { value: 'Local draft' } })
    const save = screen.getByRole('button', { name: 'Save settings' })
    fireEvent.click(save)
    expect(await screen.findByRole('alert')).toHaveTextContent('Save temporarily unavailable')
    expect(name).toHaveValue('Local draft')
    fireEvent.click(save)
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('This page is no longer available'))
    expect(screen.queryByRole('button', { name: 'Save settings' })).toBeNull()
    expect(screen.queryByLabelText('Directory name')).toBeNull()
  })

  it('isolates a rendering error and retries on a complete replacement response', async () => {
    const data = wire.decodeFixtureDashboardResponse(JSON.stringify(fixtures.dashboard.response))
    const first = data.data.events?.[0]
    if (!first) throw new Error('Expected a fixture event')
    data.data.events = Array.from({ length: 51 }, () => first)
    const runtime = new RendererRuntime(registry, host())
    const session = runtime.acceptDocument({ ...documentFor('dashboard'), response: JSON.stringify(data) })
    render(<RendererSurface session={session} />, { onCaughtError: () => {} })
    expect(await screen.findByRole('alert')).toHaveTextContent('This page could not be displayed')
    const restored = wire.decodeFixtureDashboardResponse(JSON.stringify(fixtures.dashboard.response))
    const ticket = runtime.transport.begin(session.instance)
    restored.controls.context = { ...ticket.context }
    act(() => { expect(runtime.transport.accept(ticket, restored)).toBe('accepted'); runtime.transport.finish(ticket) })
    expect(await screen.findByRole('heading', { name: 'Directory overview' })).toBeVisible()
    act(() => runtime.invalidate())
    expect(screen.getByRole('alert')).toHaveTextContent('This page is no longer available')
    expect(screen.queryByRole('heading', { name: 'Directory overview' })).toBeNull()
  })
})
