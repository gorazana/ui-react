import { t } from '../../lib/i18n'
import React, { useLayoutEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, router } from '@inertiajs/react'
import { Glyph } from '../Glyph'
import { useConfirm } from '../ConfirmDialog'
import { inertiaHref } from '../../lib/navigation'
import { clearGeometry, px, setGeometry } from '../../lib/geometry'

export interface RowMenuItem {
  label: string
  glyph?: string
  href?: string
  /** With href: a file download (plain link with the download attribute). */
  download?: boolean
  action?: string
  onClick?: () => void
  intent?: 'danger'
  separator?: boolean
  /** Requires ConfirmProvider. Without that owner a confirmed action is not submitted. */
  confirm?: string
  confirmLabel?: string
  fields?: Record<string, string>
  /** Opt out of Inertia: the href or action loads a whole new document (for
   * example a session that moves to another host). */
  reload?: boolean
}

function useOptionalConfirm() {
  try {
    return useConfirm()
  } catch {
    return null
  }
}

export interface RowMenuProps {
  label?: string
  items: RowMenuItem[]
  token?: string
}

export function RowMenu({
  label = t('core.actions'),
  items,
  token,
}: RowMenuProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const openingEdge = useRef<'first' | 'last'>('first')
  const panelId = useId()
  const ask = useOptionalConfirm()
  // UX1: an action that stays on the page returns focus to the menu trigger,
  // unless what it did (a dialog, a new page) placed focus elsewhere.
  const returnFocus = () => {
    window.setTimeout(() => {
      const active = document.activeElement
      if ((!active || active === document.body) && triggerRef.current?.isConnected) triggerRef.current.focus()
    }, 0)
  }
  // UX1: an action item posts with Inertia (CSRF token and fields kept),
  // after its confirmation when it has one.
  const post = async (item: RowMenuItem) => {
    setOpen(false)
    if (!item.action) return
    if (item.confirm) {
      const accepted = ask
        ? await ask({ title: item.confirmLabel || item.label, message: item.confirm, confirmLabel: item.confirmLabel, intent: item.intent === 'danger' ? 'danger' : undefined })
        : false
      if (!accepted) {
        returnFocus()
        return
      }
    }
    const path = inertiaHref(item.action)
    if (path === null) return
    router.post(path, { ...(token ? { _token: token } : {}), ...(item.fields ?? {}) }, { preserveScroll: true, onFinish: returnFocus })
  }

  // Position calculation
  const updatePosition = () => {
    if (!triggerRef.current) return
    const anchor = triggerRef.current.getBoundingClientRect()
    const modal = triggerRef.current.closest<HTMLDialogElement>('dialog[open]')
    const modalRect = modal?.getBoundingClientRect()
    const bounds = modalRect && modalRect.width > 0 && modalRect.height > 0
      ? modalRect
      : { top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight, height: window.innerHeight }
    const available = Math.max(0, bounds.height - 16)
    if (panelRef.current) setGeometry(panelRef.current, { '--ui-menu-max-height': px(available) })
    const width = panelRef.current?.offsetWidth || 180
    const height = Math.min(panelRef.current?.offsetHeight || 140, available)

    const below = anchor.bottom + 6 + height <= bounds.bottom
    const top = Math.max(bounds.top + 8, Math.min(bounds.bottom - height - 8, below ? anchor.bottom + 6 : anchor.top - height - 6))
    const left = Math.max(bounds.left + 8, Math.min(bounds.right - width - 8, anchor.right - width))

    // A native modal makes body portals inert. Within it, absolute coordinates
    // follow the dialog during its entry motion and stay outside table scrollers.
    if (panelRef.current) setGeometry(panelRef.current, {
      '--ui-menu-top': px(modal ? top - (modalRect?.top ?? 0) - modal.clientTop + modal.scrollTop : top),
      '--ui-menu-left': px(modal ? left - (modalRect?.left ?? 0) - modal.clientLeft + modal.scrollLeft : left),
    })
  }

  useLayoutEffect(() => {
    if (!open) return
    const panel = panelRef.current
    updatePosition()
    const menuItems = () => Array.from(panel?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
      .filter(item => !item.hasAttribute('disabled') && item.getAttribute('aria-disabled') !== 'true')
    const initialItems = menuItems()
    const initial = openingEdge.current === 'last' ? initialItems[initialItems.length - 1] : initialItems[0]
    initial?.focus({ preventScroll: true })

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
        return
      }
      if (e.key === 'Tab') {
        setOpen(false)
        triggerRef.current?.focus()
        return
      }
      const items = menuItems()
      if (!items.length) return
      const current = items.indexOf(document.activeElement as HTMLElement)
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault()
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
          : e.key === 'ArrowDown' ? (current + 1) % items.length
            : (current < 0 ? items.length - 1 : (current + items.length - 1) % items.length)
        items[next]?.focus({ preventScroll: true })
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const letter = e.key.toLocaleLowerCase()
        const match = [...items.slice(current + 1), ...items.slice(0, current + 1)]
          .find(item => item.textContent?.trim().toLocaleLowerCase().startsWith(letter))
        if (match) { e.preventDefault(); match.focus({ preventScroll: true }) }
      }
    }

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return
      }
      setOpen(false)
    }

    const handleScrollOrResize = () => {
      if (!triggerRef.current) return
      const anchor = triggerRef.current.getBoundingClientRect()
      const region = triggerRef.current
        .closest('.ui-data-region')
        ?.getBoundingClientRect()

      const isHidden =
        anchor.bottom < 0 ||
        anchor.top > window.innerHeight ||
        (region &&
          (anchor.right < region.left ||
            anchor.left > region.right ||
            anchor.bottom < region.top ||
            anchor.top > region.bottom))

      if (isHidden) {
        setOpen(false)
      } else {
        updatePosition()
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
      if (panel) clearGeometry(panel)
    }
  }, [open])

  const toggle = () => {
    openingEdge.current = 'first'
    setOpen((prev) => !prev)
  }
  // Keep floating actions in the page's landmark while escaping table overflow.
  // Native modal ownership takes precedence because the rest of the page is inert.
  const portalParent = typeof document === 'undefined' ? null
    : triggerRef.current?.closest('dialog[open]')
      ?? triggerRef.current?.closest('main, [role="main"]')
      ?? document.querySelector('main, [role="main"]')
      ?? document.body

  return (
    <div className="ui-row-menu ui-menu" data-ws-menu data-row-menu>
      <button
        ref={triggerRef}
        type="button"
        className="ui-menu-trigger"
        aria-label={label}
        data-tip={open ? undefined : label}
        data-tip-align="end"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggle}
        onKeyDown={(event) => {
          if (open || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
          event.preventDefault()
          openingEdge.current = event.key === 'ArrowUp' ? 'last' : 'first'
          setOpen(true)
        }}
      >
        <Glyph name="more" />
      </button>

      {open && portalParent &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="menu"
            className="ui-menu-panel"
            data-floating=""
            data-dialog-menu={portalParent.tagName === 'DIALOG' ? '' : undefined}
          >
            {items.map((item, index) => {
              if (item.separator) {
                return <hr key={`sep-${index}`} className="ui-menu-separator" />
              }

              if (item.href) {
                // UX1: a same-origin page opens with Inertia; downloads,
                // other origins and reload items stay native anchors.
                const internal = inertiaHref(item.href, { download: item.download || undefined, reload: item.reload })
                if (internal !== null) {
                  return (
                    <Link
                      key={item.href}
                      role="menuitem"
                      tabIndex={-1}
                      className="ui-menu-item"
                      href={internal}
                      data-intent={item.intent}
                      onClick={() => setOpen(false)}
                    >
                      {item.glyph && <Glyph name={item.glyph} />}
                      <span>{item.label}</span>
                    </Link>
                  )
                }
                return (
                  <a
                    key={item.href}
                    role="menuitem"
                    tabIndex={-1}
                    className="ui-menu-item"
                    href={item.href}
                    download={item.download || undefined}
                    data-intent={item.intent}
                    onClick={() => setOpen(false)}
                  >
                    {item.glyph && <Glyph name={item.glyph} />}
                    <span>{item.label}</span>
                  </a>
                )
              }

              // UX1: an action on another origin, or one marked reload, posts
              // natively (below); same-origin actions post with Inertia.
              if (item.action && inertiaHref(item.action, { reload: item.reload }) !== null) {
                return (
                  <button
                    key={item.action}
                    role="menuitem"
                    tabIndex={-1}
                    className="ui-menu-item"
                    type="button"
                    data-intent={item.intent}
                    onClick={() => {
                      void post(item)
                    }}
                  >
                    {item.glyph && <Glyph name={item.glyph} />}
                    <span>{item.label}</span>
                  </button>
                )
              }

              if (item.action) {
                // A reload or other-origin action posts natively: its answer
                // leaves this page.
                return (
                  <form
                    key={item.action}
                    method="post"
                    action={item.action}
                  >
                    {token && <input type="hidden" name="_token" value={token} />}
                    {item.fields &&
                      Object.entries(item.fields).map(([k, v]) => (
                        <input key={k} type="hidden" name={k} value={v} />
                      ))}
                    <button
                      role="menuitem"
                      tabIndex={-1}
                      className="ui-menu-item"
                      type="submit"
                      data-intent={item.intent}
                      onClick={() => setOpen(false)}
                    >
                      {item.glyph && <Glyph name={item.glyph} />}
                      <span>{item.label}</span>
                    </button>
                  </form>
                )
              }

              return (
                <button
                  key={item.label}
                  role="menuitem"
                  tabIndex={-1}
                  className="ui-menu-item"
                  type="button"
                  data-intent={item.intent}
                  onClick={() => {
                    setOpen(false)
                    item.onClick?.()
                    returnFocus()
                  }}
                >
                  {item.glyph && <Glyph name={item.glyph} />}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>,
          portalParent,
        )}
    </div>
  )
}
