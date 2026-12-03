import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../../src/components/ConfirmDialog'
import { WizardRenderer } from '../../src/renderers/WizardRenderer'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime, type RendererSession } from '../../src/renderers/runtime'
import type { ActionOutcome, RendererHost } from '../../src/renderers/types'
import fixtures from './generated/fixtures.json'

const fixture = fixtures.wizard
const registry = createReactRegistry()
const response = () => wire.decodeFixtureWizardResponse(JSON.stringify(fixture.response))

function mount(execute: RendererHost['execute'] = async () => ({ kind: 'navigation' }),
  prepare?: (schema: wire.PageSchema & { page: wire.PageWizard }, initial: wire.FixtureWizardResponse) => void) {
  const schema = wire.decodePageSchema(JSON.stringify(fixture.schema))
  if (schema.page.kind !== 'wizard') throw new Error('Expected wizard fixture')
  const initial = response()
  prepare?.({ ...schema, page: schema.page }, initial)
  const runtime = new RendererRuntime(registry, {
    decodeSchema: wire.decodePageSchema, decodeResponse: wire.decodeFixtureWizardResponse,
    loadSchema: async () => ({ raw: JSON.stringify(schema), pageID: schema.page.id }),
    resolveRoute: () => ({ url: '/directory/setup', method: 'post' }), execute,
  })
  const session = runtime.acceptDocument({ schema: JSON.stringify(schema), response: JSON.stringify(initial), pageID: schema.page.id })
  render(<ConfirmProvider><RendererProvider session={session}><WizardRenderer /></RendererProvider></ConfirmProvider>)
  return session
}

function replace(session: RendererSession, update: (next: wire.FixtureWizardResponse) => void) {
  const next = response()
  const transport = session.runtime.transport
  const ticket = transport.begin(session.instance)
  next.controls.context = { ...ticket.context }
  update(next)
  act(() => { expect(transport.accept(ticket, next)).toBe('accepted'); transport.finish(ticket) })
}
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }))
const back = () => fireEvent.click(screen.getByRole('button', { name: 'Back' }))
const review = () => within(screen.getByRole('region', { name: 'Review' }))
const change = (field: Element, value: string) => fireEvent.change(field, { target: { value } })

describe('described wizard', () => {
  it('keeps steps mounted, reviews edited values, and finishes exactly once via the authorized command', async () => {
    let finish!: (outcome: ActionOutcome) => void
    const execute = vi.fn<RendererHost['execute']>(() => new Promise(resolve => { finish = resolve }))
    mount(execute)
    const name = await screen.findByRole('textbox', { name: 'Name' })
    change(name, 'Jo Nguyen')
    fireEvent.submit(screen.getByRole('form'))
    expect(screen.getByRole('heading', { name: 'Preferences', level: 2 })).toBeVisible()
    expect(name).toBeInTheDocument()
    expect(name).not.toBeVisible()
    fireEvent.click(screen.getByRole('switch', { name: 'Enable record' }))
    next()
    expect(review().getByText('Jo Nguyen')).toBeVisible()
    expect(review().getByText('No')).toBeVisible()
    back()
    expect(screen.getByRole('switch')).not.toBeChecked()
    back()
    expect(name).toHaveValue('Jo Nguyen')
    change(name, 'Jo Avery')
    next()
    next()
    expect(review().getByText('Jo Avery')).toBeVisible()
    expect(execute).not.toHaveBeenCalled()
    const action = screen.getByRole('button', { name: 'Finish setup' })
    fireEvent.click(action)
    fireEvent.submit(screen.getByRole('form'))
    expect(execute).toHaveBeenCalledOnce()
    expect(action).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
    const { input, action: submitted } = execute.mock.calls[0][0]
    expect(submitted.id).toBe(fixture.response.controls.page[0].id)
    expect(Object.fromEntries(input!.values.map(item => [item.binding.property, item.value]))).toEqual({
      name: 'Jo Avery', email: 'lee@example.test', active: false,
    })
    await act(async () => finish({ kind: 'navigation' }))
  })

  it('validates required and typed inputs inline without sending a command', async () => {
    const execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'navigation' }))
    mount(execute)
    const name = await screen.findByRole('textbox', { name: 'Name' })
    const email = screen.getByRole('textbox', { name: 'Email' })
    change(name, '')
    change(email, 'invalid')
    next()
    expect(name).toHaveFocus()
    expect(name).toHaveAccessibleDescription('This field is required.')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    change(name, 'Jo')
    expect(name).toHaveFocus()
    next()
    expect(email).toHaveFocus()
    expect(email).toHaveAccessibleDescription((email as HTMLInputElement).validationMessage)
    change(email, 'jo@example.test')
    next()
    expect(screen.getByRole('heading', { name: 'Preferences', level: 2 })).toBeVisible()
    expect(execute).not.toHaveBeenCalled()
  })

  it('returns to the step and tab owning the first server error, focuses its field and retains other edits', async () => {
    const execute = vi.fn<RendererHost['execute']>(async ({ ticket }) => {
      const next = response()
      next.controls.context = { ...ticket.context }
      next.fieldErrors = [{ input: { model: fixture.schema.page.wizard.input, property: 'email' }, code: 'unique', message: 'Email is already in use' }]
      return { kind: 'response', raw: JSON.stringify(next) }
    })
    mount(execute, schema => {
      const content = schema.page.wizard.steps![0].content
      const [name, email] = content.sections![0].fields!
      content.tabs = [
        { id: 'name-tab', label: { key: 'Personal' }, sections: [{ id: 'name-section', title: { key: 'Identity details' }, fields: [name], widgets: null }] },
        { id: 'email-tab', label: { key: 'Contact' }, sections: [{ id: 'email-section', title: { key: 'Contact details' }, fields: [email], widgets: null }] },
      ]
      delete content.sections
    })
    change(await screen.findByLabelText('Name'), 'Unpublished name')
    next()
    fireEvent.click(screen.getByRole('switch'))
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Finish setup' }))
    const email = await screen.findByRole('textbox', { name: 'Email' })
    await waitFor(() => expect(email).toHaveFocus())
    expect(screen.getByRole('tab', { name: 'Contact' })).toHaveAttribute('aria-selected', 'true')
    expect(email).toHaveAccessibleDescription('Email is already in use')
    change(email, 'new@example.test')
    next()
    expect(screen.getByRole('switch')).not.toBeChecked()
    next()
    expect(review().getByText('Unpublished name')).toBeVisible()
    expect(review().getByText('new@example.test')).toBeVisible()
  })

  it('omits secrets from review and immediately replaces review values and finish authority', async () => {
    const execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'navigation' }))
    const session = mount(execute, (schema, initial) => {
      const source = wire.decodePageSchema(JSON.stringify(fixtures.form.schema))
      if (source.page.kind !== 'form') throw new Error('Expected form')
      const secret = source.page.form.content.tabs![0].sections![0].fields!.find(field => field.id === 'password')!
      const fields = schema.page.wizard.steps![0].content.sections![0].fields!
      const email = fields[1]
      fields[1] = { ...secret, input: email.input, id: email.id, label: { key: 'Secret code' } }
      const review = schema.page.wizard.steps![2].content.sections![0]
      review.fields = [{ ...email, id: 'alias', label: { key: 'Alias' }, value: email.input }]
      initial.controls.fields.push({ field: 'alias', visible: true, writable: true, required: false })
      schema.dependencies!.push(secret.type)
    })
    const secret = await screen.findByLabelText('Secret code')
    expect(secret).toHaveValue('')
    change(secret, 'private-review-test')
    next()
    next()
    expect(review().queryByText('Secret code')).toBeNull()
    expect(review().queryByText('Alias')).toBeNull()
    expect(review().queryByText('private-review-test')).toBeNull()
    expect(review().queryByText('lee@example.test')).toBeNull()
    expect(review().getByText('Lee Avery')).toBeVisible()
    replace(session, data => {
      data.controls.fields = data.controls.fields.filter(field => field.field !== 'name')
      data.controls.page = []
    })
    expect(review().queryByText('Lee Avery')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Finish setup' })).toBeNull()
    fireEvent.submit(screen.getByRole('form'))
    expect(execute).not.toHaveBeenCalled()
    back()
    back()
    expect(screen.getByLabelText('Secret code')).toHaveValue('')
    expect(screen.queryByLabelText('Name')).toBeNull()
  })

  it('honors a disabled primary command and never substitutes a secondary command to finish', async () => {
    const execute = vi.fn<RendererHost['execute']>(async () => ({ kind: 'navigation' }))
    const session = mount(execute)
    await screen.findByLabelText('Name')
    next()
    next()
    replace(session, data => {
      const [primary] = data.controls.page
      primary.enabled = false
      primary.reason = { key: 'Approval required' }
      delete primary.target
      data.controls.page.push({ ...primary, id: 'secondary', label: { key: 'Other command' }, enabled: true,
        target: { name: 'other', parameters: [] }, placement: 'page_menu' })
    })
    expect(screen.getByRole('button', { name: 'Finish setup' })).toBeDisabled()
    expect(screen.getByText('Approval required')).toBeVisible()
    fireEvent.submit(screen.getByRole('form'))
    expect(execute).not.toHaveBeenCalled()
  })

  it('keeps the navigation guard active on the review step', async () => {
    const session = mount()
    change(await screen.findByLabelText('Name'), 'Unpublished')
    next()
    next()
    let decision!: Promise<boolean>
    act(() => { decision = session.permitNavigation() })
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }))
    expect(await decision).toBe(false)
    expect(review().getByText('Unpublished')).toBeVisible()
  })
})
