import { t } from '../lib/i18n'
import { useEffect, useRef, useState } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { Glyph } from '../components/Glyph'
import { Skeleton } from '../components/Skeleton'
import type { ShellInbox } from '../types/generated'
import type { PageProps } from '../types/page'
import { shellScope } from './shell/scope'

interface Preview {
  title: string
  meta: string
  href: string
  read: boolean
}

type Row = { id?: string; title?: string; sender?: string; source?: string; created_at?: string; read?: boolean; open_url?: string; link?: string }

/** Reads the inbox page's JSON: {data: rows} or {data: {rows}} (see core ShellInbox). */
export function previews(json: unknown, limit = 5): Preview[] {
  const data = (json as { data?: unknown })?.data
  const rows = (Array.isArray(data) ? data : (data as { rows?: unknown })?.rows) as Row[] | undefined
  if (!Array.isArray(rows)) return []
  return rows
    .filter((row) => row && row.title)
    .slice(0, limit)
    .map((row) => ({
      title: row.title ?? '',
      meta: [row.sender || row.source, row.created_at].filter(Boolean).join(' · '),
      href: row.open_url || row.link || '',
      read: Boolean(row.read),
    }))
}

/**
 * The top-bar bell (UX-W1-04, UX-SHELL-01): a dot when anything is unread
 * (the count is in its name), and a dropdown with the latest items.
 */
export function InboxBell({ inbox }: { inbox: ShellInbox }) {
  const { props } = usePage<PageProps>()
  // Remount before paint when the accepted identity, tenant, session or route
  // changes. A persistent shell must never render the previous inbox snapshot.
  const scope = JSON.stringify([shellScope(props.shell, props.csrf_token), inbox.url])
  return <ScopedInboxBell key={scope} inbox={inbox} />
}

function ScopedInboxBell({ inbox }: { inbox: ShellInbox }) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle')
  const [items, setItems] = useState<Preview[]>([])
  const alive = useRef(true)
  const pending = useRef<AbortController | null>(null)
  const loaded = useRef(false)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; pending.current?.abort() }
  }, [])
  const load = () => {
    if (!alive.current || pending.current || loaded.current) return
    const controller = new AbortController()
    pending.current = controller
    setState('loading')
    fetch(inbox.url, { credentials: 'same-origin', signal: controller.signal, headers: { Accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.json()
      })
      .then((json) => {
        if (!alive.current || controller.signal.aborted) return
        loaded.current = true
        setItems(previews(json))
        setState('ready')
      })
      .catch(() => {
        if (alive.current && !controller.signal.aborted) setState('failed')
      })
      .finally(() => { if (pending.current === controller) pending.current = null })
  }
  const label = inbox.unread > 0 ? t('core.notifications_unread', { count: inbox.unread }) : t('core.notifications')
  return (
    <details
      className="ui-ws-bell ui-menu"
      data-ws-menu=""
      onToggle={(event) => {
        if ((event.currentTarget as HTMLDetailsElement).open) load()
      }}
    >
      <summary className="ui-ws-icon-button" aria-label={label} data-tip={t('core.notifications')}>
        <Glyph name="notification" />
        {inbox.unread > 0 && <span className="ui-ws-bell-dot" aria-hidden="true" />}
      </summary>
      <div className="ui-menu-panel ui-menu-panel-end ui-ws-bell-panel" role="group" aria-label={t('core.inbox_preview')}>
        <p className="ui-menu-heading">{t('core.inbox_preview')}</p>
        {state === 'loading' && <Skeleton rows={3} className="ui-ws-bell-note" label={t('core.inbox_loading')} />}
        {state === 'failed' && <p className="ui-ws-bell-note" role="status">{t('core.inbox_preview_unavailable')}</p>}
        {state === 'ready' && items.length === 0 && <p className="ui-ws-bell-note">{t('core.inbox_preview_empty')}</p>}
        {items.length > 0 && (
          <ul className="ui-ws-bell-list">
            {items.map((item, index) => (
              <li key={index} data-unread={item.read ? undefined : ''}>
                <Link className="ui-menu-item" href={item.href || inbox.url}>
                  <span className="ui-ws-bell-text">
                    <span className="ui-ws-bell-title">{item.title}</span>
                    {item.meta && <span className="ui-ws-bell-meta">{item.meta}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link className="ui-ws-switcher-all" href={inbox.url}>
          <Glyph name="notification" />
          <span>{t('core.open_inbox')}</span>
        </Link>
      </div>
    </details>
  )
}
