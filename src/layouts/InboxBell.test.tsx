import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InboxBell } from './InboxBell'
import type { PageProps } from '../types/page'
import type { ShellView } from '../types/generated'

let props: PageProps
vi.mock('@inertiajs/react', () => ({
  usePage: () => ({ props }),
  Link: ({ children, href, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={href} {...rest}>{children}</a>,
}))

const shell = (actor = 'one', tenant = 'north') => ({ realm: 'tenant', actor: { id: actor }, tenant: { id: tenant } }) as ShellView
const inbox = { url: '/api/inbox', unread: 2 }
function open() {
  const details = document.querySelector<HTMLDetailsElement>('.ui-ws-bell')!
  details.open = true
  fireEvent(details, new Event('toggle'))
}
function deferred() {
  let resolve!: (value: Response) => void
  const promise = new Promise<Response>(done => { resolve = done })
  return { promise, resolve }
}
const answer = (title: string) => new Response(JSON.stringify({ data: [{ title, open_url: '/inbox/item' }] }), { status: 200 })

beforeEach(() => { props = { shell: shell(), csrf_token: 'session-one' } })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('InboxBell scope lifetime', () => {
  it.each(['identity', 'tenant', 'session', 'route'])('aborts and rejects a late inbox after %s changes', async change => {
    const first = deferred()
    const fetcher = vi.fn<typeof fetch>().mockReturnValueOnce(first.promise).mockResolvedValueOnce(answer('Current inbox'))
    vi.stubGlobal('fetch', fetcher)
    const view = render(<InboxBell inbox={inbox} />)
    open()
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1))
    const signal = fetcher.mock.calls[0]![1]?.signal
    if (change === 'identity') props = { ...props, shell: shell('two') }
    if (change === 'tenant') props = { ...props, shell: shell('one', 'south') }
    if (change === 'session') props = { ...props, csrf_token: 'session-two' }
    const next = change === 'route' ? { ...inbox, url: '/api/other-inbox' } : inbox
    view.rerender(<InboxBell inbox={next} />)
    expect(signal?.aborted).toBe(true)
    expect(document.querySelector('details')).not.toHaveAttribute('open')
    await act(async () => { first.resolve(answer('Previous private inbox')) })
    expect(screen.queryByText('Previous private inbox')).not.toBeInTheDocument()
    open()
    expect(await screen.findByText('Current inbox')).toBeInTheDocument()
    expect(fetcher.mock.calls[1]![0]).toBe(next.url)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('clears a settled private preview synchronously on the accepted scope change', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(answer('Previous private inbox')))
    const view = render(<InboxBell inbox={inbox} />)
    open()
    await screen.findByText('Previous private inbox')
    props = { ...props, shell: shell('two', 'south') }
    view.rerender(<InboxBell inbox={inbox} />)
    expect(screen.queryByText('Previous private inbox')).not.toBeInTheDocument()
  })

  it('allows a retry after failure and aborts on unmount', async () => {
    const second = deferred()
    const fetcher = vi.fn<typeof fetch>().mockRejectedValueOnce(new Error('offline')).mockReturnValueOnce(second.promise)
    vi.stubGlobal('fetch', fetcher)
    const view = render(<InboxBell inbox={inbox} />)
    open()
    await screen.findByRole('status')
    open()
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2))
    const signal = fetcher.mock.calls[1]![1]?.signal
    view.unmount()
    expect(signal?.aborted).toBe(true)
    await act(async () => { second.resolve(answer('Unmounted preview')) })
    expect(screen.queryByText('Unmounted preview')).not.toBeInTheDocument()
  })
})
