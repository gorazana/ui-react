import { useId, useState, type ComponentType } from 'react'
import { Panel, PanelHeader } from '../components/Panel'
import { DescriptionList } from '../components/DescriptionList'
import { DataTable } from '../components/DataTable'
import { RecordList } from '../components/RecordList'
import { Status } from '../components/Status'
import { Select } from '../components/Select'
import { PanelTabs } from '../components/Tabs'
import { EmptyState } from '../components/EmptyState'
import { ActionButton, PageHeading } from '../renderers/actions'
import { readBinding } from '../renderers/bindings'
import { useRenderer } from '../renderers/context'
import { decodeWorkspaceItem, type WorkspaceItem, type WorkspaceOptions } from '../renderers/generated/wire'
import type { WorkspaceRenderProps } from '../renderers/types'

export const workspaceKinds = ['scheduling', 'timetable', 'task_board', 'cms', 'document', 'report', 'branding'] as const
export type WorkspaceKind = typeof workspaceKinds[number]
export interface WorkspacePlugin {
  id: `react.workspace.${WorkspaceKind}`
  version: 1
  slots: readonly ['workspace.refresh', 'workspace.primary']
  load(): Promise<{ default: ComponentType<WorkspaceRenderProps> }>
}

const descriptions: Record<WorkspaceKind, string> = {
  scheduling: 'Review appointment blocks and inspect the selected schedule.',
  timetable: 'Review sessions, rooms and the current timetable.',
  task_board: 'Review tasks by status and inspect their details.',
  cms: 'Choose a page to review its content and publishing status.',
  document: 'Choose a section to review the document outline.',
  report: 'Choose the columns to preview in the report.',
  branding: 'Review the approved brand assets and their status.',
}
const tabLabels: Record<WorkspaceKind, [string, string]> = {
  scheduling: ['Schedule', 'Blocks'], timetable: ['Timetable', 'Sessions'], task_board: ['Board', 'Tasks'],
  cms: ['Preview', 'Pages'], document: ['Preview', 'Outline'], report: ['Preview', 'Sources'], branding: ['Preview', 'Assets'],
}

/** Version-one workspace contract: server data, named authorized actions and
 * local inspection state. Editing/persistence is deliberately a later capability.
 */
export function WorkspaceRenderer({ kind, options, label }: WorkspaceRenderProps & { kind: WorkspaceKind }) {
  const { document, snapshot, translate } = useRenderer()
  const [selectedKey, setSelectedKey] = useState('')
  const [filter, setFilter] = useState('')
  const [tab, setTab] = useState('preview')
  const [reportColumns, setReportColumns] = useState(['title', 'description', 'status'])
  const id = useId().replace(/:/g, '')
  if (!document) return null
  const spec = options as WorkspaceOptions
  const title = readBinding(document, spec.title)
  const raw = readBinding(document, spec.items)
  if (typeof title !== 'string' || (raw !== null && !Array.isArray(raw)) || (Array.isArray(raw) && raw.length > 500)) throw new Error('Workspace requires bounded typed items')
  const items = (raw ?? []).map((item: unknown) => decodeWorkspaceItem(JSON.stringify(item)))
  if (new Set(items.map(item => item.key)).size !== items.length) throw new Error('Duplicate workspace item keys')
  const statuses = [...new Set(items.map(item => item.status))]
  // A refreshed authoritative snapshot can remove an available status. Do not
  // retain an invisible selection that hides every current item.
  const currentFilter = statuses.includes(filter) ? filter : ''
  if (filter !== currentFilter) setFilter(currentFilter)
  const shown = items.filter(item => !currentFilter || item.status === currentFilter)
  const selected = shown.find(item => item.key === selectedKey) ?? shown[0]
  const choose = (item: WorkspaceItem) => <button className="ui-renderer-workspace-item" type="button"
    aria-pressed={selected?.key === item.key} onClick={() => setSelectedKey(item.key)}>
    <strong>{item.title}</strong><p className="ui-help">{item.description}</p><Status status={item.status} />
  </button>
  const columns = [
    { key: 'title', label: translate({ key: 'Title' }), render: (item: WorkspaceItem) => <button type="button" className="ui-text-button" onClick={() => setSelectedKey(item.key)}>{item.title}</button> },
    { key: 'description', label: translate({ key: kind === 'timetable' ? 'Session plan' : 'Description' }) },
    { key: 'status', label: translate({ key: 'Status' }), render: (item: WorkspaceItem) => <Status status={item.status} /> },
  ]
  const list = <DataTable name={`workspace-${kind}`} label={translate({ key: 'Workspace items' })} columns={columns.filter(column => kind !== 'report' || reportColumns.includes(column.key))} rows={shown} rowKey="key" />
  const preview = (() => {
    if (!shown.length) return <EmptyState title={translate({ key: 'No items to display' })} body={translate({ key: 'Change the status filter or use an available action to get started.' })} />
    if (kind === 'task_board') return <div className="ui-renderer-board">{statuses.filter(status => !currentFilter || status === currentFilter).map(status => <section key={status} className="ui-renderer-board-column" aria-label={status}>
      <h2><Status status={status} /></h2><RecordList rows={shown.filter(item => item.status === status)} rowKey={item => item.key} renderRow={choose} />
    </section>)}</div>
    if (kind === 'scheduling') return <RecordList rows={shown} rowKey={item => item.key} ordered className="ui-renderer-timeline" renderRow={choose} />
    if (kind === 'timetable' || kind === 'report') return list
    if (kind === 'branding') return <div className="ui-renderer-brand-preview">
      <img src="/brand/identity/mark.svg" width="96" height="96" alt="" />
      <h2>{selected?.title}</h2><p>{selected?.description}</p>
      <div className="ui-renderer-brand-roles" role="group" aria-label={translate({ key: 'Brand roles' })}>
        <span data-role="brand">{translate({ key: 'Brand' })}</span><span data-role="surface">{translate({ key: 'Surface' })}</span><span data-role="ink">{translate({ key: 'Text' })}</span>
      </div>
    </div>
    return <article className="ui-renderer-document-preview" aria-label={translate({ key: 'Content preview' })}>
      <p className="ui-help">{translate({ key: kind === 'cms' ? 'Page preview' : 'Document preview' })}</p>
      <h2>{selected?.title}</h2><p>{selected?.description}</p>
      {kind === 'document' && <ol>{shown.map(item => <li key={item.key}>{item.title}</li>)}</ol>}
    </article>
  })()
  return <div className="ui-renderer-workspace" data-renderer-kind="special" data-workspace={kind}>
    <PageHeading description={translate({ key: descriptions[kind] })} actions={<div className="ui-renderer-actions">
      {document.response.controls.named.filter(item => item.slot === 'workspace.refresh' || item.slot === 'workspace.primary').map(item => <ActionButton
        key={`${item.slot}:${item.key ?? ''}`} action={item.action} invocation={{ namedSlot: item.slot, recordKey: item.key }} />)}
    </div>} />
    <div className="ui-renderer-workspace-toolbar">
      <Select name="workspace_status" id={`${id}-status`} label={translate({ key: 'Status filter' })} value={currentFilter}
        options={[{ value: '', label: translate({ key: 'All statuses' }) }, ...statuses.map(status => ({ value: status, label: status.replace(/_/g, ' ') }))]}
        onChange={event => setFilter(event.target.value)} />
      {kind === 'report' && <fieldset><legend>{translate({ key: 'Report columns' })}</legend>{columns.map(column => <label key={column.key} className="ui-renderer-check">
        <input type="checkbox" checked={reportColumns.includes(column.key)} disabled={reportColumns.length === 1 && reportColumns.includes(column.key)}
          onChange={event => setReportColumns(current => event.target.checked ? [...current, column.key] : current.filter(key => key !== column.key))} />{column.label}
      </label>)}</fieldset>}
    </div>
    <div className="ui-renderer-workspace-grid">
      <Panel className="ui-renderer-workspace-preview" aria-label={title}>
        <PanelTabs items={[{ id: `${id}-preview`, label: translate({ key: tabLabels[kind][0] }) },
          { id: `${id}-items`, label: translate({ key: tabLabels[kind][1] }) }]} selected={`${id}-${tab}`} onSelect={value => setTab(value.slice(id.length + 1))} />
        <div role="tabpanel" id={`${id}-preview`} aria-labelledby={`${id}-preview-tab`} hidden={tab !== 'preview'} tabIndex={0}>{tab === 'preview' && preview}</div>
        <div role="tabpanel" id={`${id}-items`} aria-labelledby={`${id}-items-tab`} hidden={tab !== 'items'} tabIndex={0}>{tab === 'items' && list}</div>
      </Panel>
      <Panel aria-labelledby={`${id}-inspector`}><PanelHeader titleId={`${id}-inspector`} title={translate({ key: 'Selected item' })} />
        {selected ? <DescriptionList items={[
          { term: translate({ key: 'Title' }), value: selected.title },
          { term: translate({ key: 'Description' }), value: selected.description },
          { term: translate({ key: 'Status' }), value: <Status status={selected.status} /> },
        ]} /> : <p className="ui-panel-empty">{translate({ key: 'Select an item to inspect it.' })}</p>}
      </Panel>
    </div>
    <p className="ui-help" role="status">{snapshot.pending.includes('action') ? translate({ key: 'Updating workspace…' }) : `${shown.length} ${translate({ key: 'items in view' })}`}</p>
  </div>
}

const components = new Map<WorkspaceKind, ComponentType<WorkspaceRenderProps>>()
export function workspaceComponent(name: string): ComponentType<WorkspaceRenderProps> {
  if (!workspaceKinds.includes(name as WorkspaceKind)) throw new Error(`Unknown workspace plugin: ${name}`)
  const kind = name as WorkspaceKind
  let component = components.get(kind)
  if (!component) { component = props => <WorkspaceRenderer {...props} kind={kind} />; components.set(kind, component) }
  return component
}
export function workspacePlugin(kind: WorkspaceKind): WorkspacePlugin {
  return Object.freeze({ id: `react.workspace.${kind}` as const, version: 1 as const,
    slots: ['workspace.refresh', 'workspace.primary'] as const,
    load: async () => ({ default: workspaceComponent(kind) }),
  })
}
