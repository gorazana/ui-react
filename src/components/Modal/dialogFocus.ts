type TabEvent = Pick<KeyboardEvent, 'key' | 'shiftKey' | 'defaultPrevented' | 'preventDefault'>

/** Keep sequential focus in the active native dialog, including when its
 * initially focused heading is outside the tab order. Native modality still
 * owns background inertness, the top layer, and Escape behavior. */
export function containDialogTab(dialog: HTMLDialogElement, event: TabEvent): void {
  const active = dialog.ownerDocument.activeElement as HTMLElement | null
  if (event.defaultPrevented || event.key !== 'Tab' || active?.closest('dialog[open]') !== dialog) return

  const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]',
  )).filter(element => {
    if (element.tabIndex < 0 || element.matches(':disabled, input[type="hidden"]')
      || element.closest('[hidden], [inert], [aria-hidden="true"]')) return false
    if (typeof element.checkVisibility === 'function') return element.checkVisibility({ checkVisibilityCSS: true })
    const style = dialog.ownerDocument.defaultView?.getComputedStyle(element)
    return style?.display !== 'none' && style?.visibility !== 'hidden'
  })

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (!first || !focusable.includes(active!) || (event.shiftKey ? active === first : active === last)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first)?.focus()
  }
}
