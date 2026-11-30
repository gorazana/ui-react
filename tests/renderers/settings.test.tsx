import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import { SettingsRenderer } from '../../src/renderers/SettingsRenderer'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime, type RendererSession } from '../../src/renderers/runtime'
import type { ActionOutcome, RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const fixture = fixtures.settings
const registry = createReactRegistry()
const response = () => wire.decodeFixtureSettingsResponse(JSON.stringify(fixture.response))

function mount(execute: RendererHost['execute'] = async () => ({ kind: 'navigation' }),
  prepare?: (settings: wire.SettingsPage, data: wire.FixtureSettingsResponse) => void) {
  const schema = wire.decodePageSchema(JSON.stringify(fixture.schema))
  if (schema.page.kind !== 'settings') throw new Error('Expected settings fixture')
  const initial = response()
  prepare?.(schema.page.settings, initial)
  const runtime = new RendererRuntime(registry, {
    decodeSchema: wire.decodePageSchema, decodeResponse: wire.decodeFixtureSettingsResponse,
    loadSchema: async () => ({ raw: JSON.stringify(schema), pageID: schema.page.id }),
    resolveRoute: () => ({ url: '/directory/settings', method: 'post' }), execute,
  })
  const session = runtime.acceptDocument({ schema: JSON.stringify(schema), response: JSON.stringify(initial), pageID: schema.page.id })
  render(<ConfirmProvider><RendererProvider session={session}><SettingsRenderer /></RendererProvider></ConfirmProvider>)
  return session
}
function replace(session: RendererSession, update: (next: wire.FixtureSettingsResponse) => void) {
  const next = response()
  const transport = session.runtime.transport
  const ticket = transport.begin(session.instance)
  next.controls.context = { ...ticket.context }
  update(next)
  act(() => { expect(transport.accept(ticket, next)).toBe('accepted'); transport.finish(ticket) })
}
function tabbed(settings: wire.SettingsPage) {
  const content = settings.groups![0].content
  const section = content.sections![0]
  const [name, active] = section.fields!
  content.tabs = [
    { id: 'identity', label: { key: 'Identity' }, sections: [{ ...section, fields: [name] }] },
    { id: 'access', label: { key: 'Access' }, sections: [{ ...section, id: 'access-panel', fields: [active] }] },
  ]
  delete content.sections
}

describe('described settings', () => {
  it('keeps one draft across settings groups and tabs and sends it once while saving', async () => {
    let finish!: (outcome: ActionOutcome) => void
    const execute = vi.fn<RendererHost['execute']>(() => new Promise(resolve => { finish = resolve }))
    mount(execute, tabbed)
    const general = within(screen.getByRole('group', { name: 'General' }))
    const name = await general.findByLabelText('Directory name')
    expect(name).toBeRequired()
    fireEvent.change(name, { target: { value: 'Regional directory' } })
    fireEvent.click(general.getByRole('tab', { name: 'Access' }))
    fireEvent.click(general.getByRole('checkbox', { name: 'Accept new records' }))
    const localization = within(screen.getByRole('group', { name: 'Localization' }))
    fireEvent.change(localization.getByLabelText('Week starts on'), { target: { value: '7' } })
    fireEvent.click(general.getByRole('tab', { name: 'Identity' }))
    expect(name).toHaveValue('Regional directory')
    const save = screen.getByRole('button', { name: 'Save settings' })
    fireEvent.click(save)
    fireEvent.submit(screen.getByRole('form'))
    expect(execute).toHaveBeenCalledOnce()
    expect(save).toBeDisabled()
    expect(name).toBeDisabled()
    const { action, input } = execute.mock.calls[0][0]
    expect(action.id).toBe('fixture.records.settings.save')
    expect(input?.model).toBe('fixture.records.preferences')
    expect(Object.fromEntries(input!.values.map(item => [item.binding.property, item.value]))).toEqual({
      name: 'Regional directory', active: false, regional: { ...fixture.response.data.input.regional, week_start: '7' },
    })
    await act(async () => finish({ kind: 'navigation' }))
    expect(save).toBeEnabled()
  })

  it('shows binding errors in the owning tab and preserves edits in another group', async () => {
    const session = mount(undefined, tabbed)
    const name = await screen.findByLabelText('Directory name')
    fireEvent.change(screen.getByLabelText('Week starts on'), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('tab', { name: 'Access' }))
    replace(session, next => {
      next.fieldErrors = [{ input: { model: fixture.schema.page.settings.input, property: 'name' }, code: 'unique', message: 'Choose a unique directory name' }]
    })
    expect(name).toHaveFocus()
    expect(name).toHaveAccessibleDescription('Choose a unique directory name')
    expect(screen.getByLabelText('Week starts on')).toHaveValue('7')
  })

  it('revokes drafts and controls on replacement and renders an empty state', async () => {
    const execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'navigation' }))
    const session = mount(execute)
    fireEvent.change(await screen.findByLabelText('Directory name'), { target: { value: 'Discarded' } })
    replace(session, next => {
      next.controls.fields = next.controls.fields.filter(field => field.field === 'active')
      next.controls.fields[0].writable = false
      next.controls.page = []
    })
    expect(screen.queryByLabelText('Directory name')).toBeNull()
    expect(screen.getByRole('checkbox')).toBeDisabled()
    expect(screen.queryByRole('group', { name: 'Localization' })).toBeNull()
    fireEvent.submit(screen.getByRole('form'))
    expect(execute).not.toHaveBeenCalled()
    replace(session, next => { next.controls.fields = []; next.controls.page = [] })
    expect(screen.getByRole('status')).toHaveTextContent('No settings available')
    replace(session, () => {})
    expect(screen.getByLabelText('Directory name')).toHaveValue('People directory')
  })

  it('guards dirty settings and keeps the draft when the user cancels navigation', async () => {
    const session = mount()
    const name = await screen.findByLabelText('Directory name')
    fireEvent.change(name, { target: { value: 'Unpublished' } })
    let decision!: Promise<boolean>
    act(() => { decision = session.permitNavigation() })
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }))
    expect(await decision).toBe(false)
    expect(name).toHaveValue('Unpublished')
  })
})
