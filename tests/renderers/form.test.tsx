import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import { RendererProvider } from '../../src/renderers/context'
import { RendererSession, RendererRuntime } from '../../src/renderers/runtime'
import { RendererRegistry } from '../../src/renderers/registry'
import * as wire from '../../src/renderers/generated/wire'
import manifest from '../../src/renderers/generated/manifest.json'
import { FormRenderer } from '../../src/renderers/FormRenderer'
import { FieldRenderer } from '../../src/renderers/fields'
import type { RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const fixture = fixtures.form
const response = () => wire.decodeFixtureFormResponse(JSON.stringify(fixture.response))
function mount(overrides: Partial<RendererHost> = {}, setup?: (schema: wire.PageSchema, data: wire.FixtureFormResponse) => void) {
  const schema = wire.decodePageSchema(JSON.stringify(fixture.schema))
  const initial = response()
  setup?.(schema, initial)
  const types = manifest.types.filter(type => schema.dependencies?.some(ref => ref.id === type.ref.id))
  const registry = new RendererRegistry({ ...manifest, types })
  for (const type of types) {
    if (type.family === 'action') registry.register('action', type.ref, type.optionsContract, wire.decodeCommandOptions)
    else registry.register('field', type.ref, type.optionsContract, JSON.parse, FieldRenderer)
  }
  const runtime = new RendererRuntime(registry.freeze(), {
    decodeSchema: wire.decodePageSchema,
    decodeResponse: wire.decodeFixtureFormResponse,
    loadSchema: async () => ({ raw: JSON.stringify(schema), pageID: schema.page.id }),
    resolveRoute: () => ({ url: '/records/save', method: 'post' }),
    async execute({ ticket }) {
      const next = response()
      next.controls.context = { ...ticket.context }
      return { kind: 'response', raw: JSON.stringify(next) }
    },
    ...overrides,
  })
  const session = runtime.acceptDocument({ schema: JSON.stringify(schema), pageID: schema.page.id, response: JSON.stringify(initial) })
  const view = render(<ConfirmProvider><RendererProvider session={session}><FormRenderer /></RendererProvider></ConfirmProvider>)
  return { ...view, session, runtime }
}
function replace(session: RendererSession, edit: (response: wire.FixtureFormResponse) => void) {
  const next = response()
  const transport = session.runtime.transport
  const ticket = transport.begin(session.instance)
  next.controls.context = { ...ticket.context }
  edit(next)
  act(() => { expect(transport.accept(ticket, next, session.schema.ref.id)).toBe('accepted'); transport.finish(ticket) })
}
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
const edit = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('described form', () => {
  it('renders the generated field families, edits typed values, and submits a single atomic command', async () => {
    let submitted: Parameters<RendererHost['execute']>[0] | undefined
    mount({ execute: async request => { submitted = request; return { kind: 'navigation' } } })
    expect(screen.getByLabelText('Name')).toHaveValue('Ari Morgan')
    expect(screen.getByLabelText('New password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('switch', { name: 'Enabled' })).toBeChecked()
    expect(screen.getByLabelText('Status').tagName).toBe('SELECT')
    expect(screen.getByRole('combobox', { name: 'Owner' })).toBeInTheDocument()
    expect(screen.getByLabelText('Join date')).toHaveAttribute('type', 'date')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Operations' }))
    edit('Assignments', '8')
    edit('Hourly rate', '42.80')
    edit('Balance', '130.20')
    fireEvent.click(screen.getByRole('tab', { name: 'Additional information' }))
    edit('Notes', 'Updated notes')
    edit('Service level', 'priority')
    edit('Week starts on', '7')
    expect(screen.getByLabelText('Identity document')).toHaveAttribute('accept', 'application/pdf')
    expect(screen.getByLabelText('Supporting images')).toHaveAttribute('multiple')
    save()
    await waitFor(() => expect(submitted).toBeDefined())
    const values = Object.fromEntries(submitted!.input!.values.map(item => [item.binding.property, item.value]))
    expect(values).toMatchObject({
      tags: ['support', 'operations'], count: 8, rate: '42.80', amount: { amount: '130.20', currency: 'USD' },
      notes: { text: 'Updated notes' }, custom: { answers: [{ key: 'contact', value: 'support@example.test' }, { key: 'level', value: 'priority' }] },
      regional: { week_start: '7' },
    })
    expect(values).not.toHaveProperty('password')
  })

  it('uses complete controls, forgets revoked secret drafts and applies replacement requiredness', () => {
    const { session } = mount()
    edit('New password', 'local secret')
    replace(session, next => {
      next.controls.fields = next.controls.fields.filter(item => item.field !== 'password')
      next.controls.fields.find(item => item.field === 'rate')!.required = true
    })
    expect(screen.queryByLabelText('New password')).toBeNull()
    expect(screen.getByLabelText('Hourly rate')).toBeRequired()
    replace(session, () => {})
    expect(screen.getByLabelText('New password')).toHaveValue('')
    expect(screen.getByLabelText('Hourly rate')).not.toBeRequired()
  })

  it('selects the containing tab and focuses the first visible binding error while preserving safe edits', async () => {
    const { session } = mount({}, (schema, next) => {
      if (schema.page.kind !== 'form') throw new Error('Expected a form')
      schema.page.form.content.tabs![1].sections![0].fields![0].id = 'explanation'
      next.controls.fields.find(access => access.field === 'notes')!.field = 'explanation'
    })
    edit('Name', 'Edited name')
    replace(session, next => {
      next.controls.fields.find(access => access.field === 'notes')!.field = 'explanation'
      next.fieldErrors = [{ input: { model: 'fixture.records.input', property: 'notes' }, code: 'invalid', message: 'Clarify these notes.' }]
    })
    await waitFor(() => expect(screen.getByLabelText('Notes')).toHaveFocus())
    expect(screen.getByLabelText('Notes')).toHaveAccessibleDescription('Clarify these notes.')
    expect(screen.getByRole('tab', { name: 'Additional information' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('tab', { name: 'Profile' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Edited name')
  })
  it('discards confidential input on validation without losing safe edits, and resets after acceptance', async () => {
    let calls = 0
    const { session } = mount({ execute: async ({ ticket }) => {
      const next = response()
      next.controls.context = { ...ticket.context }
      if (++calls === 1) next.fieldErrors = [{ input: { model: 'fixture.records.input', property: 'name' }, code: 'invalid', message: 'Use the full name.' }]
      else next.data.input.name = 'Accepted'
      return { kind: 'response', raw: JSON.stringify(next) }
    } })
    edit('Name', 'Revised')
    edit('New password', 'only in memory')
    save()
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus())
    expect(screen.getByLabelText('Name')).toHaveValue('Revised')
    expect(screen.getByLabelText('New password')).toHaveValue('')
    edit('New password', 'another secret')
    save()
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveValue('Accepted'))
    expect(screen.getByLabelText('New password')).toHaveValue('')
    expect(await session.permitNavigation()).toBe(true)
  })

  it('checks permission to leave and clears a discarded draft from the same session', async () => {
    const { session } = mount()
    edit('Name', 'Not saved')
    const unload = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
    expect(unload()).toBe(false)
    let decision!: Promise<boolean>
    act(() => { decision = session.permitNavigation() })
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(await decision).toBe(false)
    expect(screen.getByLabelText('Name')).toHaveValue('Not saved')
    act(() => { decision = session.permitNavigation() })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Discard changes' })); expect(await decision).toBe(true) })
    expect(screen.getByLabelText('Name')).toHaveValue('Ari Morgan')
    expect(unload()).toBe(true)
  })

  it('coalesces repeated submission and uses values from confirmed uploads only', async () => {
    let resolveUpload!: (value: unknown) => void
    let resolveSave!: () => void
    const upload = vi.fn<NonNullable<RendererHost['upload']>>(() => new Promise(resolve => { resolveUpload = resolve }))
    const execute = vi.fn<RendererHost['execute']>(async ({ ticket }) => {
      await new Promise<void>(resolve => { resolveSave = resolve })
      const next = response()
      next.controls.context = { ...ticket.context }
      return { kind: 'response', raw: JSON.stringify(next) }
    })
    mount({ execute, upload })
    fireEvent.click(screen.getByRole('tab', { name: 'Additional information' }))
    const chosen = new File(['bytes'], 'local.pdf', { type: 'application/pdf' })
    const field = screen.getByLabelText('Identity document')
    fireEvent.change(field, { target: { files: [chosen] } })
    expect(upload.mock.calls[0][0][0]).toBe(chosen)
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    fireEvent.submit(screen.getByRole('form', { name: 'Edit record' }))
    expect(execute).not.toHaveBeenCalled()
    const saved = { name: 'verified.pdf', key: 'server_key', size: 5, mediaType: 'application/pdf' }
    await act(async () => { resolveUpload(saved) })
    expect(screen.getByLabelText('Identity document')).toHaveAccessibleDescription(expect.stringContaining('verified.pdf'))
    fireEvent.submit(screen.getByRole('form', { name: 'Edit record' }))
    fireEvent.submit(screen.getByRole('form', { name: 'Edit record' }))
    expect(execute).toHaveBeenCalledTimes(1)
    expect(execute.mock.calls[0][0].input?.values.find(item => item.binding.property === 'attachment')?.value).toEqual(saved)
    await act(async () => { resolveSave() })
  })

  it('rejects malformed upload replies and ignores a reply after access is revoked', async () => {
    let resolveUpload!: (value: unknown) => void
    const upload = vi.fn<NonNullable<RendererHost['upload']>>(() => new Promise(resolve => { resolveUpload = resolve }))
    const { session } = mount({ upload })
    fireEvent.click(screen.getByRole('tab', { name: 'Additional information' }))
    const choose = () => fireEvent.change(screen.getByLabelText('Supporting images'), { target: { files: [new File(['one'], 'one.png')] } })
    choose()
    await act(async () => resolveUpload([{ name: 'one.png' }]))
    expect(screen.getByLabelText('Supporting images')).toHaveAccessibleDescription(expect.stringContaining('Upload failed'))
    choose()
    replace(session, next => { next.controls.fields = next.controls.fields.filter(item => item.field !== 'attachments') })
    expect(upload.mock.calls[1][3].signal.aborted).toBe(true)
    await act(async () => resolveUpload([{ name: 'private.png', size: 3, mediaType: 'image/png', key: 'verified' }]))
    replace(session, () => {})
    expect(screen.getByLabelText('Supporting images')).not.toHaveAccessibleDescription(expect.stringContaining('private.png'))
  })

  it('supports local panel keyboard navigation without changing the URL', () => {
    mount()
    const profile = screen.getByRole('tab', { name: 'Profile' })
    const additional = screen.getByRole('tab', { name: 'Additional information' })
    const location = window.location.href
    profile.focus()
    fireEvent.keyDown(profile, { key: 'ArrowRight' })
    expect(additional).toHaveFocus()
    expect(additional).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(additional, { key: 'Home' })
    expect(profile).toHaveFocus()
    expect(window.location.href).toBe(location)
  })

  it('lets the form initiate its own Inertia command while guarding other visits', async () => {
    const visit = () => document.dispatchEvent(new CustomEvent('inertia:before', {
      cancelable: true, detail: { visit: { url: new URL('/save', location.href), method: 'post' } },
    }))
    let allowed: boolean | undefined
    mount({ execute: async ({ ticket }) => {
      allowed = visit()
      const next = response()
      next.controls.context = { ...ticket.context }
      return { kind: 'response', raw: JSON.stringify(next) }
    } })
    edit('Name', 'Ready to save')
    save()
    await waitFor(() => expect(allowed).toBe(true))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('drops unsent secrets and responses when the host replaces the page scope', () => {
    const { runtime, rerender } = mount()
    edit('Name', 'Old scope')
    edit('New password', 'old secret')
    const next = response()
    next.controls.context.scope = 'other-tenant'
    act(() => {
      const session = runtime.acceptDocument({ schema: JSON.stringify(fixture.schema), response: JSON.stringify(next), pageID: fixture.schema.page.id })
      rerender(<ConfirmProvider><RendererProvider session={session}><FormRenderer /></RendererProvider></ConfirmProvider>)
    })
    expect(screen.getByLabelText('Name')).toHaveValue('Ari Morgan')
    expect(screen.getByLabelText('New password')).toHaveValue('')
  })

  it('uses the configured regional choices when automatic values are disallowed', () => {
    mount({ locale: 'en', locales: ['en', 'fr'] }, (schema, initial) => {
      if (schema.page.kind !== 'form') throw new Error('Expected a form')
      const region = schema.page.form.content.tabs![1].sections![0].fields!.find(field => field.id === 'regional')!
      if (!wire.isFieldReactFieldRegionalV1(region)) throw new Error('Expected regional options')
      region.options.automatic = false
      initial.controls.fields.find(access => access.field === 'regional')!.required = true
    })
    fireEvent.click(screen.getByRole('tab', { name: 'Additional information' }))
    const language = screen.getByLabelText('Language') as HTMLSelectElement
    expect(language).toBeRequired()
    expect(Array.from(language.options, item => item.value)).toEqual(['en', 'fr'])
  })

  it('shows output-only fields in declaration order without entering them into input', async () => {
    const execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'navigation' }))
    mount({ execute }, schema => {
      if (schema.page.kind !== 'form') throw new Error('Expected a form')
      const fields = schema.page.form.content.tabs![0].sections![0].fields!
      const status = fields.find(field => field.id === 'status')!
      delete status.input
      status.value = { model: 'fixture.records.row', property: 'status' }
    })
    const name = screen.getByLabelText('Name')
    const term = screen.getByText('Status', { selector: 'dt' })
    expect(term.nextElementSibling).toHaveTextContent('Active')
    expect(name.compareDocumentPosition(term) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    save()
    await waitFor(() => expect(execute).toHaveBeenCalledOnce())
    expect(execute.mock.calls[0][0].input!.values.some(item => item.binding.property === 'status')).toBe(false)
  })

  it('releases the form when the transport aborts an upload whose host ignores cancellation', async () => {
    const neverResolves = vi.fn<NonNullable<RendererHost['upload']>>(() => new Promise(() => {}))
    const { session } = mount({ upload: neverResolves })
    fireEvent.click(screen.getByRole('tab', { name: 'Additional information' }))
    fireEvent.change(screen.getByLabelText('Identity document'), { target: { files: [new File(['data'], 'pending.pdf')] } })
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    replace(session, () => {})
    expect(neverResolves.mock.calls[0][3].signal.aborted).toBe(true)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled())
    expect(screen.getByLabelText('Identity document')).toBeEnabled()
  })

})
