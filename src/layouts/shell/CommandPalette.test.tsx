import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CommandPalette, type CommandPaletteHandle } from './CommandPalette'
import type { ShellView } from '../../types/generated'
import type { PageProps } from '../../types/page'

let pageProps: PageProps
vi.mock('@inertiajs/react', async original => ({
  ...(await original<typeof import('@inertiajs/react')>()),
  usePage: () => ({ props: pageProps }),
}))
beforeEach(() => { pageProps = { csrf_token: 'session-one' } })

const shell = { apps: [], search: true } as unknown as ShellView
const people = {
  kind: 'directory.people', label: 'People', icon: 'members', total: 1, unavailable: false,
  results: [{ id: 'p1', kind: 'directory.people', title: 'Ada Lovelace', snippet: '', url: '/directory/people/p1' }],
}

function answer(body: unknown) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(body) })))
}

async function search(query: string) {
  const ref = createRef<CommandPaletteHandle>()
  render(<CommandPalette ref={ref} shell={shell} productName="Product" />)
  // The status region is in the dialog before any search, so lines added to it are announced.
  const status = document.querySelector('[data-palette-status]')
  expect(status).toHaveAttribute('role', 'status')
  expect(status).toBeEmptyDOMElement()
  act(() => ref.current?.open(query))
  await waitFor(() => expect(screen.getByText('Ada Lovelace')).toBeInTheDocument(), { timeout: 2000 })
  return status
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('CommandPalette', () => {
  it('closes on Escape with a non-empty query while leaving composing keystrokes alone', () => {
    const ref = createRef<CommandPaletteHandle>()
    render(<CommandPalette ref={ref} shell={{ ...shell, search: undefined }} productName="Product" />)
    const dialog = document.querySelector('dialog')!
    const close = vi.fn(() => { dialog.open = false })
    Object.assign(dialog, { showModal: () => { dialog.open = true }, close })
    act(() => ref.current?.open('Nora'))
    const input = screen.getByRole('combobox')
    expect(input).toHaveValue('Nora')

    fireEvent.compositionStart(input)
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true })
    expect(close).not.toHaveBeenCalled()
    expect(dialog).toHaveAttribute('open')
    fireEvent.compositionEnd(input)

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    fireEvent(input, escape)
    expect(escape.defaultPrevented).toBe(true)
    expect(close).toHaveBeenCalledOnce()
    expect(dialog).not.toHaveAttribute('open')
    expect(input).toHaveValue('Nora')
  })

  it('uses real application links as options without nested controls and identifies keyboard selection', () => {
    render(<CommandPalette shell={{ ...shell, search: undefined, apps: [
      { key: 'directory', name: 'Directory', href: '/directory', icon: 'members' },
      { key: 'reports', name: 'Reports', href: '/reports', icon: 'report' },
    ] }} productName="Product" />)
    const options = screen.getAllByRole('option', { hidden: true })
    for (const option of options) {
      expect(option.tagName).toBe('A')
      expect(option).toHaveAttribute('tabindex', '-1')
      expect(option.querySelector('a,button,input,select,textarea,[tabindex]')).toBeNull()
    }
    expect(options[0]).toHaveAttribute('href', '/directory')
    expect(options[1]).toHaveAttribute('href', '/reports')
    const input = screen.getByRole('combobox', { hidden: true })
    expect(input).toHaveAttribute('aria-controls', 'palette-results')
    expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id)
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input).toHaveAttribute('aria-activedescendant', options[1]!.id)
    expect(options[0]).toHaveAttribute('aria-selected', 'false')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id)
  })

  it('only exposes the populated record listbox when no application matches the query', async () => {
    answer({ groups: [people] })
    await search('ada')
    const record = screen.getByRole('option', { name: /Ada Lovelace/, hidden: true })
    expect(record.tagName).toBe('A')
    expect(record).toHaveAttribute('href', '/directory/people/p1')
    expect(record).toHaveAttribute('tabindex', '-1')
    expect(record.querySelector('a,button,input,select,textarea,[tabindex]')).toBeNull()
    expect(document.querySelector('#palette-results')).toBeNull()
    expect(screen.getAllByRole('listbox', { hidden: true })).toHaveLength(1)
    const input = screen.getByRole('combobox', { hidden: true })
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(input).toHaveAttribute('aria-controls', record.closest('[role="listbox"]')!.id)
    expect(input).toHaveAttribute('aria-activedescendant', record.id)
    expect(record).toHaveAttribute('aria-selected', 'true')
  })

  it('closes the results state and removes stale references when a settled query has no options', async () => {
    let resolve!: (body: unknown) => void
    const body = new Promise(done => { resolve = done })
    const fetcher = vi.fn(() => Promise.resolve({ ok: true, json: () => body }))
    vi.stubGlobal('fetch', fetcher)
    const ref = createRef<CommandPaletteHandle>()
    render(<CommandPalette ref={ref} shell={{ ...shell, apps: [
      { key: 'directory', name: 'Directory', href: '/directory', icon: 'members' },
    ] }} productName="Product" />)
    const input = screen.getByRole('combobox', { hidden: true })
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(input).toHaveAttribute('aria-controls', 'palette-results')
    expect(input).toHaveAttribute('aria-activedescendant', 'palette-option-0')

    act(() => ref.current?.open('unmatched'))
    await waitFor(() => expect(fetcher).toHaveBeenCalledOnce(), { timeout: 2000 })
    await act(async () => { resolve({ groups: [] }); await body })
    await waitFor(() => expect(document.querySelector('[data-palette-status]')).toBeEmptyDOMElement())

    expect(document.querySelector('[data-palette-empty]')).toBeInTheDocument()
    expect(screen.queryAllByRole('listbox', { hidden: true })).toHaveLength(0)
    expect(screen.queryAllByRole('option', { hidden: true })).toHaveLength(0)
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).not.toHaveAttribute('aria-controls')
    expect(input).not.toHaveAttribute('aria-activedescendant')
  })

  it('says that some records could not be searched and still lists the results', async () => {
    answer({ groups: [people], incomplete: true })
    const status = await search('ada')
    await waitFor(() => expect(status).toHaveTextContent('Some records could not be searched.'))
    expect(screen.getByRole('option', { name: /Ada Lovelace/, hidden: true })).toBeInTheDocument()
  })

  it('shows no notice for a complete answer', async () => {
    answer({ groups: [people] })
    const status = await search('ada')
    expect(status).not.toHaveTextContent('Some records could not be searched.')
  })

  it.each(['identity', 'tenant', 'session'])('rejects an old search after the accepted %s changes', async change => {
    const original = { ...shell, realm: 'tenant', actor: { id: 'one' }, tenant: { id: 'north' } } as ShellView
    pageProps = { shell: original, csrf_token: 'session-one' }
    let resolve!: (body: unknown) => void
    const body = new Promise(done => { resolve = done })
    const fetcher = vi.fn(() => Promise.resolve({ ok: true, json: () => body }))
    vi.stubGlobal('fetch', fetcher)
    const ref = createRef<CommandPaletteHandle>()
    const view = render(<CommandPalette ref={ref} shell={original} productName="Product" />)
    act(() => ref.current?.open('ada'))
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1), { timeout: 2000 })
    const signal = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].signal
    const next = { ...original,
      actor: { ...original.actor!, id: change === 'identity' ? 'two' : 'one' },
      tenant: { ...original.tenant!, id: change === 'tenant' ? 'south' : 'north' },
    }
    pageProps = { shell: next, csrf_token: change === 'session' ? 'session-two' : 'session-one' }
    view.rerender(<CommandPalette ref={ref} shell={next} productName="Product" />)
    expect(signal?.aborted).toBe(true)
    expect(document.querySelector<HTMLInputElement>('#palette-query')?.value).toBe('')
    await act(async () => { resolve({ groups: [people] }) })
    expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
    expect(document.querySelector('dialog')).not.toHaveAttribute('open')
  })
})
