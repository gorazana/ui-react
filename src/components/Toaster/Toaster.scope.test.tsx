import { StrictMode, useLayoutEffect } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toaster, resetToasts, toast } from './Toaster'
import type { PageProps } from '../../types/page'
import type { ShellView } from '../../types/generated'

let props: PageProps
vi.mock('@inertiajs/react', () => ({ usePage: () => ({ props }) }))

const shell = (actor = 'one', tenant = 'north', realm = 'tenant') => ({
  realm, actor: { id: actor }, tenant: { id: tenant },
}) as ShellView

// This earlier sibling observes the first committed DOM before Toaster can
// repair it in a layout effect, so clearing only after rendering is insufficient.
function CommitProbe({ revision, snapshots }: { revision: number; snapshots: string[] }) {
  useLayoutEffect(() => {
    snapshots.push(document.querySelector('[data-toaster]')?.textContent ?? '')
  }, [revision, snapshots])
  return null
}

beforeEach(() => {
  resetToasts()
  props = { shell: shell(), csrf_token: 'session-one', notice: null, message: '' }
  vi.useFakeTimers()
})
afterEach(() => { cleanup(); vi.clearAllTimers(); vi.useRealTimers() })

describe('Toaster accepted scope', () => {
  it.each(['identity', 'tenant', 'session', 'realm'])('clears old cards and live announcements before the first %s commit', change => {
    const snapshots: string[] = []
    const view = render(<><CommitProbe revision={0} snapshots={snapshots} /><Toaster /></>)
    const polite = view.container.querySelector('[aria-live="polite"]')!
    const urgent = view.container.querySelector('[aria-live="assertive"]')!
    act(() => {
      toast('Previous private notification', 'info', { description: 'Previous private detail' })
      toast('Previous private urgent notification', 'danger')
    })
    fireEvent.pointerEnter(view.container.querySelector('[data-toaster]')!, { pointerType: 'mouse' })
    expect(polite).toHaveTextContent('Previous private detail')
    expect(urgent).toHaveTextContent('Previous private urgent notification')
    if (change === 'identity') props = { ...props, shell: shell('two') }
    if (change === 'tenant') props = { ...props, shell: shell('one', 'south') }
    if (change === 'session') props = { ...props, csrf_token: 'session-two' }
    if (change === 'realm') props = { ...props, shell: shell('one', 'north', 'platform') }
    view.rerender(<><CommitProbe revision={1} snapshots={snapshots} /><Toaster /></>)

    expect(snapshots[snapshots.length - 1]).not.toContain('Previous private')
    expect(view.container.querySelectorAll('[data-toast]')).toHaveLength(0)
    expect(view.container.querySelector('[aria-live="polite"]')).toBe(polite)
    expect(view.container.querySelector('[aria-live="assertive"]')).toBe(urgent)
    expect(polite).toBeEmptyDOMElement()
    expect(urgent).toBeEmptyDOMElement()
    expect(view.container.querySelector('[data-toaster]')).not.toHaveAttribute('data-expanded')

    act(() => { toast('Current scope notification', 'success') })
    expect(polite).toHaveTextContent('Current scope notification')
    act(() => { vi.advanceTimersByTime(5500) })
    expect(view.container.querySelectorAll('[data-toast]')).toHaveLength(0)
  })

  it('accepts a reused notice ID and unchanged notice object for a new scope', () => {
    const notice = { id: 'notice-1', message: 'Saved.', tone: 'success' as const }
    props = { ...props, notice }
    const view = render(<Toaster />)
    const firstId = view.container.querySelector('[data-toast]')!.getAttribute('data-toast-id')
    act(() => { vi.advanceTimersByTime(5500) })
    expect(view.container.querySelectorAll('[data-toast]')).toHaveLength(0)

    props = { ...props, shell: shell('two'), notice }
    view.rerender(<Toaster />)
    const current = view.container.querySelector('[data-toast]')
    expect(current).toHaveTextContent('Saved.')
    expect(current).not.toHaveAttribute('data-toast-id', firstId)
    expect(view.container.querySelectorAll('[data-toast]')).toHaveLength(1)
  })

  it('preserves same-scope remounts, queued-before-mount messages and notice deduplication under StrictMode', () => {
    props = { ...props, notice: { id: 'same-scope', message: 'Saved once.', tone: 'success' } }
    const first = render(<StrictMode><Toaster /></StrictMode>)
    expect(first.container.querySelectorAll('[data-toast]')).toHaveLength(1)
    const id = first.container.querySelector('[data-toast]')!.getAttribute('data-toast-id')
    first.unmount()
    act(() => { toast('Queued before the replacement mounts.', 'info') })
    const next = render(<StrictMode><Toaster /></StrictMode>)
    expect(next.container.querySelectorAll('[data-toast]')).toHaveLength(2)
    expect(next.container.querySelector(`[data-toast-id="${id}"]`)).toHaveTextContent('Saved once.')
    expect(next.container.querySelector('[aria-live="polite"]')).toHaveTextContent('Queued before the replacement mounts.')
    act(() => { vi.advanceTimersByTime(6500) })
    expect(next.container.querySelectorAll('[data-toast]')).toHaveLength(0)
  })
})
