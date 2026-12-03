import { useId, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { DataHead } from '../components/DataHead'
import { RowMenu } from '../components/RowMenu'
import { useConfirm } from '../components/ConfirmDialog'
import { safeLocalURL } from './bindings'
import { useRenderer } from './context'
import type { CommandOptions } from './generated/wire'
import type { ActionControl, ActionInvocation } from './types'

type Invoke = (action: ActionControl, invocation: ActionInvocation) => Promise<unknown> | unknown
export interface ActionButtonProps { action: ActionControl; invocation?: ActionInvocation; onInvoke?: Invoke }

export function useActionInvoker() {
  const { session, registry, translate } = useRenderer()
  const confirm = useConfirm()
  return async (action: ActionControl, invocation: ActionInvocation = {}, onInvoke?: Invoke) => {
    const current = session.currentAction(action, invocation)
    if (!current?.enabled || !current.target) return null
    const options = registry.options<CommandOptions>('action', current.type, current.options)
    const command = current.type.id === 'react.action.command'
    if ((command && options.destructive) || invocation.keys) {
      const document = session.getSnapshot().document
      const message = command && options.confirmation.key
        ? translate(options.confirmation) : translate({ key: 'Apply this action to the selected records?' })
      if (!await confirm({ title: translate(current.label), message, confirmLabel: translate(current.label),
        intent: command && options.destructive ? 'danger' : 'brand' })) return null
      if (session.getSnapshot().document !== document) return null
    }
    const latest = session.currentAction(current, invocation)
    if (!latest?.enabled) return null
    return onInvoke ? onInvoke(latest, invocation) : session.execute(latest, invocation)
  }
}

export function ActionButton({ action, invocation = {}, onInvoke }: ActionButtonProps) {
  const { host, snapshot, session, registry, translate } = useRenderer()
  const invoke = useActionInvoker()
  const lock = useRef(false)
  const [waiting, setWaiting] = useState(false)
  const current = session.currentAction(action, invocation)
  if (!current) return null
  const options = registry.options<CommandOptions>('action', current.type, current.options)
  const disabled = !current.enabled || !current.target || snapshot.pending.includes('action') || waiting
  const label = translate(current.label)
  const navigation = current.type.id === 'react.action.open_page' || current.type.id === 'react.action.setup'
  const href = navigation && current.target ? safeLocalURL(host.resolveRoute(current.target).url) : undefined
  const click = async () => {
    if (disabled || lock.current) return
    lock.current = true; setWaiting(true)
    try { await invoke(current, invocation, onInvoke) }
    finally { lock.current = false; setWaiting(false) }
  }
  const reason = current.reason ? translate(current.reason) : undefined
  const intent = current.type.id === 'react.action.command' ? options.intent : 'neutral'
  const emphasis = current.placement === 'page_primary' ? 'primary' : 'secondary'
  return <span className="ui-renderer-action">
    {href && current.enabled ? <a href={href} className="ui-button" data-emphasis={emphasis} aria-disabled={disabled || undefined} aria-busy={waiting || undefined}
      onClick={event => {
        if (disabled) { event.preventDefault(); return }
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) { event.preventDefault(); void click() }
      }}>{label}</a>
      : <Button type="button" label={label} intent={intent} emphasis={emphasis}
        disabled={disabled} isBusy={waiting || snapshot.pending.includes('action')}
        onClick={() => { void click() }} />}
    {!current.enabled && reason && <span className="ui-help">{reason}</span>}
  </span>
}

export function ActionBar({ actions, invocation, onInvoke }: { actions: readonly ActionControl[]; invocation?: ActionInvocation; onInvoke?: Invoke }) {
  return <div className="ui-renderer-actions">{actions.map(action => <ActionButton key={action.id} action={action} invocation={invocation} onInvoke={onInvoke} />)}</div>
}

export function RowActionMenu({ actions, recordKey, label }: { actions: readonly ActionControl[]; recordKey: string; label: string }) {
  const { translate } = useRenderer()
  const invoke = useActionInvoker()
  const available = actions.filter(action => action.enabled && action.target)
  if (!available.length) return null
  return <RowMenu label={label} items={available.map(action => ({ label: translate(action.label),
    onClick: () => { void invoke(action, { recordKey }) },
  }))} />
}

export function PageHeading({ actions, variant = 'default', description, context }: {
  actions?: ReactNode; variant?: 'default' | 'record'; description?: ReactNode; context?: ReactNode
}) {
  const { document, translate } = useRenderer()
  const id = useId()
  if (!document) return null
  return <DataHead titleId={`ui-page-${id}`} title={translate(document.schema.page.title)} variant={variant}
    description={description} context={context} actions={actions === undefined
      ? <ActionBar actions={document.response.controls.page.filter(action => action.type.id !== 'react.action.setup')} /> : actions} />
}
