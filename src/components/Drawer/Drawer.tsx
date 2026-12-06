import { t } from '../../lib/i18n'
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { router } from '@inertiajs/react'
import { withFeedback } from '../../lib/partialReload'
import { Glyph } from '../Glyph'
import { Avatar } from '../Avatar'
import { Status } from '../Status'
import { containDialogTab } from '../Modal/dialogFocus'
import './drawer.css'

export interface DrawerProps {
  open?: boolean
  /** The drawer element's id, for an opener's aria-controls. */
  id?: string
  title: string
  subtitle?: string
  closeUrl: string
  onClose?: () => void
  /**
   * The exact page props to refresh when the default close visits closeUrl
   * (an Inertia partial reload). List the prop that hides the drawer and
   * every prop the close URL changes: a prop the server leaves out keeps
   * its old value. The shared feedback props (errors, message, old,
   * notice) are added, so earlier form feedback clears. Omitted, the
   * close reloads every prop.
   */
  closeOnly?: readonly string[]
  glyph?: string
  tone?: string
  avatar?: string
  status?: string
  size?: 'small' | 'medium' | 'large' | string
  children: React.ReactNode
  footer?: React.ReactNode
}

export function Drawer({
  open = true,
  id,
  title,
  subtitle,
  closeUrl,
  onClose,
  closeOnly,
  glyph = 'edit',
  tone = 'primary',
  avatar,
  status,
  size,
  children,
  footer,
}: DrawerProps) {
  const titleId = useId()
  const drawerRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  const handleClose = useCallback(() => {
    if (onClose) {
      onClose()
    } else if (closeUrl) {
      router.visit(closeUrl, {
        preserveScroll: true,
        preserveState: true,
        ...(closeOnly?.length ? { only: withFeedback(closeOnly) } : {}),
      })
    }
  }, [closeUrl, onClose, closeOnly])
  // Hosts often pass a new onClose closure on every render; reading it through
  // a ref keeps the focus effect from re-running (and pulling focus out of the
  // field being typed in) when a preserved reload or poll re-renders the page.
  const closeRef = useRef(handleClose)
  closeRef.current = handleClose

  useLayoutEffect(() => {
    if (!open) return

    // Save previous active element to restore on close
    openerRef.current = document.activeElement as HTMLElement | null
    document.body.dataset.drawerOpen = 'true'

    const dialog = dialogRef.current
    const nativeModal = Boolean(dialog && typeof dialog.showModal === 'function')
    if (dialog) {
      if (nativeModal) dialog.showModal()
      else dialog.setAttribute('open', '')
      const firstInvalid = dialog.querySelector<HTMLElement>(
        '[aria-invalid="true"]',
      )
      const hash = window.location.hash
      let hashTarget: HTMLElement | null = null
      try {
        const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
        if (target && dialog.contains(target)) hashTarget = target
      } catch {
        // A malformed URL fragment must not prevent opening the drawer.
      }

      const initialFocus = firstInvalid || hashTarget || titleRef.current
      initialFocus?.focus({ preventScroll: !hashTarget })
      if (hashTarget && !firstInvalid) {
        hashTarget.scrollIntoView({ block: 'start' })
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      const connected = Array.from(document.querySelectorAll<HTMLElement>('.ui-drawer[role="dialog"]'))
      if (nativeModal) {
        // Native modality owns inertness and Escape. Keep sequential focus in
        // this document even when the heading is initially focused; only the
        // nearest active dialog may trap, so nested confirmations retain it.
        if (event.key !== 'Tab' || document.activeElement?.closest('dialog[open]') !== dialog) return
      } else {
        if (connected[connected.length - 1] !== dialog) return
        if (document.querySelector('dialog[open]:not(.ui-drawer)')) return
      }
      if (event.key === 'Escape' && !event.defaultPrevented) {
        // Let an open menu handle Escape before closing its drawer.
        if (document.querySelector('[data-ws-menu][open]')) {
          return
        }
        event.preventDefault()
        closeRef.current()
        return
      }

      if (dialog) containDialogTab(dialog, event)
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (dialog?.open) {
        if (typeof dialog.close === 'function') dialog.close()
        else dialog.removeAttribute('open')
      }
      const remaining = Array.from(document.querySelectorAll<HTMLElement>('.ui-drawer[role="dialog"]')).filter(element => element !== dialog && element.isConnected)
      if (remaining.length) document.body.dataset.drawerOpen = 'true'
      else delete document.body.dataset.drawerOpen
      const opener = openerRef.current
      if (opener?.isConnected && (!remaining.length || remaining[remaining.length - 1]?.contains(opener))) opener.focus()
    }
  }, [open])

  // The page stays mounted across same-page responses (PERF-F10a), so a failed
  // submit no longer re-runs the mount focus above. When the set of invalid
  // fields changes to a non-empty one, move focus to the first of them, unless
  // the person is already typing in a field inside the drawer.
  const invalidRef = useRef('')
  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) {
      invalidRef.current = ''
      return
    }
    const invalid = Array.from(dialog.querySelectorAll<HTMLElement>('[aria-invalid="true"]'))
    const signature = invalid.map((element, index) => element.id || element.getAttribute('name') || String(index)).join('\n')
    if (signature === invalidRef.current) return
    invalidRef.current = signature
    const active = document.activeElement as HTMLElement | null
    const typing = Boolean(active && dialog.contains(active) && active.matches('input, select, textarea, [contenteditable="true"]'))
    if (invalid[0] && !typing) invalid[0].focus({ preventScroll: false })
  })

  if (!open) return null

  const content = (
    <div
      ref={drawerRef}
      className="ui-drawer-layer"
      data-drawer=""
      data-drawer-close={closeUrl}
    >
      <a
        className="ui-drawer-backdrop"
        href={closeUrl}
        tabIndex={-1}
        aria-hidden="true"
        onClick={(e) => {
          e.preventDefault()
          handleClose()
        }}
      >
        <span className="ui-sr-only">{t('core.close')}</span>
      </a>
      <dialog
        ref={dialogRef}
        id={id}
        className="ui-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-size={size}
        onCancel={(event) => { event.preventDefault(); closeRef.current() }}
        onClick={(event) => {
          // Native backdrop clicks target the dialog outside its rectangle.
          // The controlled close still flows through the host's action.
          if (event.target !== event.currentTarget) return
          const rect = event.currentTarget.getBoundingClientRect()
          if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) handleClose()
        }}
      >
        <div className="ui-drawer-head">
          {avatar ? (
            <Avatar name={avatar} size="xl" shape="tile" />
          ) : (
            <span className="ui-drawer-art" data-tone={tone}>
              <Glyph name={glyph} />
            </span>
          )}

          <div className="ui-drawer-heading">
            <h2
              ref={titleRef}
              id={titleId}
              tabIndex={-1}
              data-drawer-title=""
            >
              {title}
            </h2>
            {subtitle && <p>{subtitle}</p>}
            {status && <Status status={status} />}
          </div>

          <a
            className="ui-drawer-close"
            href={closeUrl}
            aria-label={t('core.close')}
            data-tip={t('core.close')}
            data-tip-align="end"
            data-drawer-dismiss=""
            onClick={(e) => {
              e.preventDefault()
              handleClose()
            }}
          >
            <Glyph name="close" />
          </a>
        </div>

        <div className="ui-drawer-body">{children}</div>

        {footer && <div className="ui-drawer-foot">{footer}</div>}
      </dialog>
    </div>
  )

  return typeof document !== 'undefined'
    ? createPortal(content, document.body)
    : content
}
