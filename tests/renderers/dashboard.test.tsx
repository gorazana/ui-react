import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import { DashboardRenderer } from '../../src/renderers/DashboardRenderer'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime } from '../../src/renderers/runtime'
import fixtures from './generated/fixtures.json'

const fixture = fixtures.dashboard
const registry = createReactRegistry()
const response = () => wire.decodeFixtureDashboardResponse(JSON.stringify(fixture.response))

function mount(edit?: (page: wire.PageDashboard, initial: wire.FixtureDashboardResponse) => void) {
  const schema = wire.decodePageSchema(JSON.stringify(fixture.schema))
  if (schema.page.kind !== 'dashboard') throw new Error('Expected dashboard fixture')
  const initial = response()
  edit?.(schema.page, initial)
  const runtime = new RendererRuntime(registry, {
    decodeSchema: wire.decodePageSchema,
    decodeResponse: wire.decodeFixtureDashboardResponse,
    loadSchema: async () => ({ raw: JSON.stringify(schema), pageID: schema.page.id }),
    resolveRoute: () => ({ url: '/fixture/records', method: 'get' }),
    execute: async () => ({ kind: 'navigation' }),
  })
  const session = runtime.acceptDocument({ schema: JSON.stringify(schema), pageID: schema.page.id, response: JSON.stringify(initial) })
  render(<ConfirmProvider><RendererProvider session={session}><DashboardRenderer /></RendererProvider></ConfirmProvider>)
  return session
}

describe('described dashboard', () => {
  it('renders localized stats, the chart with a data table, and the bounded record widgets', () => {
    mount()
    expect(screen.getByRole('heading', { name: 'Directory overview', level: 1 })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Browse records' })).toHaveAttribute('href', '/fixture/records')
    expect(within(screen.getByRole('list', { name: 'Records' })).getByText('24')).toBeVisible()
    expect(screen.getByText('Active')).toHaveAttribute('data-tone', 'success')
    const chart = within(screen.getByRole('region', { name: 'Activity volume' }))
    expect(chart.getByRole('img', { name: /Activity volume/ })).toBeVisible()
    const legend = chart.getByRole('list', { name: 'Categories in chart order' })
    expect(within(legend).getAllByRole('listitem').map(item => item.textContent)).toEqual([
      'Profile updated', 'Assignment added', 'Record created',
    ])
    fireEvent.click(chart.getByText('View chart data'))
    const table = within(chart.getByRole('table', { name: 'Activity volume' }))
    expect(within(table.getByRole('row', { name: 'Profile updated 8' })).getByRole('cell', { name: '8' })).toBeVisible()
    const updates = within(screen.getByRole('region', { name: 'Latest updates' }))
    expect(updates.getAllByRole('listitem')).toHaveLength(3)
    expect(updates.getByText('Contact information verified')).toBeVisible()
    const timeline = within(screen.getByRole('region', { name: 'Recent activity' }))
    expect(timeline.getByText('Profile updated').closest('li')?.querySelector('time')).toHaveAttribute('datetime', '2026-11-28T16:00:00Z')
  })

  it('displays the complete safe integer value in the accessible chart table', () => {
    mount((_page, initial) => { initial.data.events![0].count = Number.MAX_SAFE_INTEGER })
    const chart = within(screen.getByRole('region', { name: 'Activity volume' }))
    fireEvent.click(chart.getByText('View chart data'))
    expect(chart.getByRole('cell', { name: '9,007,199,254,740,991' })).toBeVisible()
  })

  it('rejects a string source that violates the chart integer binding', () => {
    expect(() => mount(page => {
      for (const widget of page.dashboard.widgets ?? []) {
        if (wire.isWidgetReactWidgetChartV1(widget)) widget.options.value.property = 'description'
      }
    })).toThrow('Chart values must be safe integers')
  })

  it('renders a dashboard empty state when the description contains no widgets', () => {
    mount((page, initial) => { page.dashboard.widgets = null; initial.controls.page = [] })
    expect(screen.getByRole('status')).toHaveTextContent('No dashboard widgets')
    expect(screen.queryByRole('link', { name: 'Browse records' })).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('renders empty collections and replaces values and actions from the next response', () => {
    const session = mount()
    const ticket = session.runtime.transport.begin(session.instance)
    const next = response()
    next.controls.context = { ...ticket.context }
    next.controls.page = []
    next.data.events = null
    next.data.summary = { total: 0, status: 'pending' }
    act(() => { expect(session.runtime.transport.accept(ticket, next)).toBe('accepted') })
    expect(within(screen.getByRole('list', { name: 'Records' })).getByText('0')).toBeVisible()
    expect(screen.getByText('Pending')).toHaveAttribute('data-tone', 'warning')
    expect(screen.getByText('No chart data yet')).toBeVisible()
    expect(screen.getByText('No records yet')).toBeVisible()
    expect(screen.getByText('No activity yet')).toBeVisible()
    expect(screen.queryByText('Profile updated')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Browse records' })).toBeNull()
  })

  it.each([
    ['list', 'List widget exceeds its declared row bound'],
    ['chart', 'Chart exceeds its declared point bound'],
  ] as const)('rejects an over-limit %s rather than silently hiding part of the response', (type, message) => {
    expect(() => mount(page => {
      for (const widget of page.dashboard.widgets ?? []) {
        if (type === 'list' && wire.isWidgetReactWidgetListV1(widget)) widget.options.maxRows = 2
        if (type === 'chart' && wire.isWidgetReactWidgetChartV1(widget)) widget.options.maxPoints = 2
      }
    })).toThrow(message)
  })
})
