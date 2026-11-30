import { t } from '../../lib/i18n'
import { AppLink, type AppLinkOptions } from '../AppLink'

export interface TabItem extends AppLinkOptions {
  label: string
  href: string
  current?: boolean
  count?: number | string
}

export interface TabsProps {
  items: TabItem[]
  label?: string
  className?: string
}

export function Tabs({ items, label = t('core.sections'), className }: TabsProps) {
  const containerClass = className ? `ui-tabs ${className}` : 'ui-tabs'

  return (
    <nav className={containerClass} aria-label={label}>
      {items.map((tab, idx) => {
        const content = (
          <>
            {tab.label}
            {tab.count !== undefined && tab.count !== null && (
              <> <span className="ui-tab-count">{tab.count}</span></>
            )}
          </>
        )
        // UX1: "?tab=…" and other same-origin pages open with Inertia.
        return (
          <AppLink
            key={idx}
            className="ui-tab"
            href={tab.href}
            download={tab.download}
            reload={tab.reload}
            aria-current={tab.current ? 'page' : undefined}
          >
            {content}
          </AppLink>
        )
      })}
    </nav>
  )
}

/** A local tablist for panels within one page. The item IDs identify their
 * corresponding panels; route tabs continue to use Tabs above. */
export function PanelTabs({ items, selected, onSelect, label = t('core.sections') }: {
  items: { id: string; label: string }[]
  selected: string
  onSelect: (id: string) => void
  label?: string
}) {
  return <div className="ui-tabs" role="tablist" aria-label={label}>
    {items.map((item, index) => <button type="button" role="tab" className="ui-tab" key={item.id}
      id={`${item.id}-tab`} aria-controls={item.id} aria-selected={selected === item.id}
      tabIndex={selected === item.id ? 0 : -1} onClick={() => onSelect(item.id)}
      onKeyDown={event => {
        let next: number
        switch (event.key) {
          case 'Home': next = 0; break
          case 'End': next = items.length - 1; break
          case 'ArrowLeft': next = (index - 1 + items.length) % items.length; break
          case 'ArrowRight': next = (index + 1) % items.length; break
          default: return
        }
        event.preventDefault()
        onSelect(items[next].id)
        event.currentTarget.ownerDocument.getElementById(`${items[next].id}-tab`)?.focus()
      }}>{item.label}</button>)}
  </div>
}
