import { useEffect, useId, useRef, useState } from 'react'
import { DataTable } from '../components/DataTable'
import { DataToolbar } from '../components/DataToolbar'
import { BulkBar } from '../components/BulkBar'
import { Pagination } from '../components/Pagination'
import { EmptyState } from '../components/EmptyState'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { Select } from '../components/Select'
import { ActionBar, ActionButton, PageHeading, RowActionMenu, useActionInvoker } from './actions'
import { readBinding, readModel, record, rowKey } from './bindings'
import { useRenderer } from './context'
import { SectionRenderer } from './Content'
import { WidgetNode } from './widgets'
import type { Operator, SetupOptions } from './generated/wire'
import type { ListPresentation, ListQuery, RendererPage } from './types'

type ListSpec = Extract<RendererPage, { kind: 'list' }>['list']

function validCount(value: number, minimum: number, maximum = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value >= minimum && value <= maximum
}

function validCursor(cursor: string | null | undefined) {
  return cursor == null || (typeof cursor === 'string' && cursor.length > 0)
}

function validatePresentation(spec: ListSpec, presentation: ListPresentation, rowCount: number) {
  const { query, pagination, views } = presentation
  const columns = spec.columns ?? []
  const filters = spec.filters ?? []
  const maximum = Math.min(spec.pageSize, 1000)
  const validQuery = (value: ListQuery) => validCount(value.page, 1) && validCount(value.limit, 1, maximum) &&
    typeof value.search === 'string' && (value.search === '' || Boolean(spec.search)) &&
    (value.cursor === undefined || (spec.paging === 'cursor' && typeof value.cursor === 'string' && value.cursor.length > 0)) &&
    new Set(value.columns).size === value.columns.length && value.columns.every(id => columns.some(column => column.id === id)) &&
    new Set(value.sort.map(item => item.column)).size === value.sort.length && value.sort.every(item =>
      (item.direction === 'asc' || item.direction === 'desc') && columns.some(column => column.id === item.column && column.sortable)) &&
    new Set(value.filters.map(item => item.id)).size === value.filters.length && value.filters.every(item =>
      typeof item.value === 'string' && filters.some(filter => filter.id === item.id &&
        (filter.operators?.length ? filter.operators.includes(item.operator) : item.operator === 'eq')))

  const { limit, mode, nextCursor, total } = pagination
  const page = pagination.page ?? query.page
  if (mode !== spec.paging || !validCount(limit, 1, maximum) || rowCount > limit || page !== query.page ||
    !validCursor(nextCursor) || !validQuery(query) || query.limit !== limit ||
    new Set(views.map(view => view.id)).size !== views.length || views.some(view => !view.id || !validQuery(view.query)) ||
    (total !== undefined && !validCount(total, rowCount))) throw new Error('List response violates its server paging contract')
  if (mode === 'page_number') {
    if ((total ?? 0) > 50_000) throw new Error('Large lists require keyset paging')
    const count = total ?? rowCount
    if (nextCursor != null || page > Math.max(1, Math.ceil(count / limit)) || (rowCount > 0 && (page - 1) * limit + rowCount > count)) {
      throw new Error('List response violates its server paging contract')
    }
  }
}

export function ListRenderer({ embedded = false }: { embedded?: boolean }) {
  const context = useRenderer()
  const invoke = useActionInvoker()
  const { document, host, session, registry, snapshot, translate } = context
  if (!document || document.schema.page.kind !== 'list') throw new Error('List renderer requires a list description')
  const adapter = host.list
  if (!adapter) throw new Error('List host adapter is unavailable')
  const spec = document.schema.page.list
  const presentation = adapter.state(document)
  const { pagination } = presentation
  const sourceRows = readModel(document.schema, document.response.data, spec.rows)
  if (!Array.isArray(sourceRows)) throw new Error('List rows require a collection')
  validatePresentation(spec, presentation, sourceRows.length)
  const rows = sourceRows.map(item => record(item, spec.rows))
  const [query, setQuery] = useState<ListQuery>(() => structuredClone(presentation.query))
  const acceptedQuery = useRef(query)
  const queryRequest = useRef(0)
  const [selected, setSelected] = useState<string[]>([])
  const [viewName, setViewName] = useState('')
  const [view, setView] = useState('')
  const [filterOperators, setFilterOperators] = useState<Partial<Record<string, Operator>>>({})
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([])
  const id = useId().replace(/:/g, '')
  const tableID = `described-${id}`
  const rowKeys = new Set(rows.map(row => rowKey(document, spec.rows, row)))
  if (rowKeys.size !== rows.length) throw new Error('Duplicate list record keys')
  const recordControls = new Map(document.response.controls.records.map(row => [row.key, row.actions]))
  const eligible = new Set([...rowKeys].filter(key => recordControls.has(key)))
  const currentSelection = selected.filter(key => eligible.has(key))
  const revision = document.response.controls.revision
  const previousRevision = useRef(revision)
  useEffect(() => {
    if (previousRevision.current !== revision) { setSelected([]); previousRevision.current = revision }
  }, [revision])

  const columns = spec.columns ?? []
  const visible = columns.filter(column => !query.columns.length || query.columns.includes(column.id)).map(column => column.id)
  const tableColumns = columns.filter(column => visible.includes(column.id)).map(column => ({
    key: column.id, label: translate(column.label), sortable: column.sortable, hideable: false,
    numeric: column.type.id === 'react.column.number' || column.type.id === 'react.column.money',
    render: (row: Record<string, unknown>) => registry.render('column', column.type, {
      column, options: column.options, value: readBinding(document, column.value, { model: spec.rows, value: row }),
      label: translate(column.label), locale: host.locale ?? 'en', timeZone: host.timeZone ?? 'UTC',
    }),
  }))
  const commit = async (next: ListQuery, history: (string | undefined)[]) => {
    const request = ++queryRequest.current
    setSelected([])
    setQuery(next)
    const accepted = await session.query(next)
    const latest = session.getSnapshot().document
    if (request !== queryRequest.current || !latest) return false
    if (accepted) {
      const state = adapter.state(latest)
      acceptedQuery.current = { ...state.query, page: state.pagination.page ?? next.page, cursor: state.query.cursor ?? next.cursor }
      setCursorHistory(history)
    }
    const committed = acceptedQuery.current
    setQuery(current => ({ ...committed,
      search: current.search === next.search ? committed.search : current.search,
      columns: current.columns === next.columns && accepted ? committed.columns : current.columns,
    }))
    return accepted
  }
  const resetQuery = (next: ListQuery) => commit({ ...next, page: 1, cursor: undefined }, [])
  const controls = document.response.controls.page
  const setupActions = controls.filter(action => action.type.id === 'react.action.setup' &&
    registry.options<SetupOptions>('action', action.type, action.options).emptyOnly)
  const pageActions = controls.filter(action => !setupActions.includes(action) && (action.type.id !== 'react.action.export' || visible.length > 0))
  const exportAction = pageActions.find(action => action.type.id === 'react.action.export' && action.enabled && action.target)
  const listActions = <div className="ui-renderer-actions">{pageActions.map(action => <ActionButton key={action.id} action={action}
    invocation={action.type.id === 'react.action.export' ? { export: { columns: visible } } : undefined} />)}</div>
  const clear = () => { setView(''); setFilterOperators({}); void resetQuery({ ...query, search: '', filters: [] }) }
  const selectedView = presentation.views.find(saved => saved.id === view)
  const pendingQuery = snapshot.pending.includes('query')
  const pendingView = snapshot.pending.includes('view')
  const page = pagination.page ?? presentation.query.page
  const count = pagination.total ?? rows.length
  const offset = (page - 1) * pagination.limit
  const accessories = (region: 'summary' | 'after_table') => (spec.accessories ?? []).filter(item => item.region === region).map((item, index) => <div key={`${region}-${index}`} className="ui-renderer-accessory">
    {(item.widgets ?? []).map(widget => <WidgetNode key={widget.id} widget={widget} />)}
    {item.section && <SectionRenderer section={item.section} />}
  </div>)
  const menus = <>
    {spec.columnPicker && <details className="ui-menu ui-renderer-picker"><summary className="ui-button">{translate({ key: 'Columns' })}</summary>
      <fieldset className="ui-menu-panel"><legend>{translate({ key: 'Visible columns' })}</legend>
        {columns.map(column => <label key={column.id} className="ui-renderer-check"><input type="checkbox" checked={visible.includes(column.id)}
          disabled={visible.length === 1 && visible.includes(column.id)} onChange={event => {
            const chosen = event.target.checked ? [...visible, column.id] : visible.filter(key => key !== column.id)
            setQuery(current => ({ ...current, columns: chosen }))
          }} />{translate(column.label)}</label>)}
      </fieldset></details>}
    {spec.savedViews && <details className="ui-menu ui-renderer-views"><summary className="ui-button">{translate({ key: 'Saved views' })}</summary>
      <div className="ui-menu-panel">
        <Select id={`${id}-view`} name="view" label={translate({ key: 'View' })} value={selectedView?.id ?? ''} disabled={pendingView}
          options={[{ value: '', label: translate({ key: 'Choose a view' }) }, ...presentation.views.map(saved => ({ value: saved.id, label: saved.name }))]}
          onChange={event => {
            const saved = presentation.views.find(candidate => candidate.id === event.target.value)
            if (!saved) setView('')
            else void resetQuery(structuredClone(saved.query)).then(applied => { if (applied) setView(saved.id) })
          }} />
        {adapter.saveView && <form onSubmit={event => { event.preventDefault(); void session.saveView(viewName, query).then(saved => { if (saved) setViewName('') }) }}>
          <Field id={`${id}-view-name`} name="view_name" label={translate({ key: 'View name' })} value={viewName} maxLength={80} required onChange={event => setViewName(event.target.value)} />
          <Button type="submit" label={translate({ key: 'Save view' })} disabled={!viewName.trim() || pendingView || pendingQuery} />
        </form>}
        {adapter.deleteView && <Button label={translate({ key: 'Delete view' })} disabled={!selectedView || pendingView || pendingQuery}
          onClick={() => { if (selectedView) void session.deleteView(selectedView.id).then(deleted => { if (deleted) setView('') }) }} />}
      </div></details>}
  </>
  return <div className="ui-renderer-list" data-renderer-kind="list">
    {embedded ? pageActions.length > 0 && listActions : <PageHeading actions={listActions} />}
    {accessories('summary')}
    <div className="ui-panel ui-renderer-table-panel">
      {spec.search ? <DataToolbar form={`${id}-search`} search={query.search} clearable busy={pendingQuery}
        label={translate({ key: 'Search records' })} placeholder={translate({ key: 'Search records' })}
        onSearchChange={search => setQuery(current => ({ ...current, search }))}
        onSearch={search => void resetQuery({ ...query, search })}
        onSubmitSearch={event => { event.preventDefault(); void resetQuery(query) }}
        menus={menus} /> : (spec.columnPicker || spec.savedViews) && <div className="ui-toolbar"><div className="ui-toolbar-actions">{menus}</div></div>}
      {(spec.filters?.length ?? 0) > 0 && <div className="ui-renderer-filters">
        {(spec.filters ?? []).map(filter => {
          const value = query.filters.find(item => item.id === filter.id)
          const operator = value?.operator ?? filterOperators[filter.id] ?? filter.operators?.[0] ?? 'eq'
          return <div key={filter.id} className="ui-renderer-filter">
            {registry.render('filter', filter.type, { filter, options: filter.options, value: value?.value ?? '', label: translate(filter.label), id: `${id}-${filter.id}`,
              onChange: text => void resetQuery({ ...query, filters: [...query.filters.filter(item => item.id !== filter.id), ...(text ? [{ id: filter.id, operator, value: text }] : [])] }) })}
            {(filter.operators?.length ?? 0) > 1 && <Select id={`${id}-${filter.id}-operator`} name={`${filter.id}_operator`} label={translate({ key: 'Match' })} value={operator}
              options={(filter.operators ?? []).map(operator => ({ value: operator, label: translate({ key: { eq: 'Equals', contains: 'Contains', before: 'Before', after: 'After' }[operator] }) }))}
              onChange={event => {
                const next = filter.operators?.find(candidate => candidate === event.target.value)
                if (!next) return
                setFilterOperators(current => ({ ...current, [filter.id]: next }))
                if (value) void resetQuery({ ...query, filters: query.filters.map(item => item.id === filter.id ? { ...item, operator: next } : item) })
              }} />}
          </div>
        })}
        {(query.search || query.filters.length > 0) && <Button emphasis="ghost" label={translate({ key: 'Clear filters' })} onClick={clear} />}
      </div>}
      <DataTable name={document.schema.page.id} id={tableID} label={translate(document.schema.page.title)} rows={rows} columns={tableColumns}
        rowKey={row => rowKey(document, spec.rows, row)} selectable={document.response.controls.bulk.length > 0 || !!exportAction}
        selectedIds={currentSelection} onSelectionChange={ids => setSelected(ids.map(String))} isRowSelectable={row => eligible.has(rowKey(document, spec.rows, row))}
        selectAriaLabel={row => `${translate({ key: 'Select record' })} ${rowKey(document, spec.rows, row)}`}
        sort={{ key: query.sort[0]?.column ?? '', desc: query.sort[0]?.direction === 'desc', onSort: key => void resetQuery({ ...query,
          sort: [{ column: key, direction: query.sort[0]?.column === key && query.sort[0].direction === 'asc' ? 'desc' : 'asc' }] }) }}
        rowMenu={row => { const key = rowKey(document, spec.rows, row); return <RowActionMenu actions={recordControls.get(key) ?? []} recordKey={key} label={`${translate({ key: 'Actions for' })} ${key}`} /> }}
        emptyState={<EmptyState title={translate(query.search || query.filters.length ? { key: 'No matching records' } : spec.empty.title)}
          body={translate(query.search || query.filters.length ? { key: 'Change the search or filters to see more records.' } : spec.empty.description)}>
          {query.search || query.filters.length ? <Button label={translate({ key: 'Clear filters' })} onClick={clear} />
            : <ActionBar actions={setupActions} />}
        </EmptyState>} />
      <BulkBar table={tableID} selectedCount={currentSelection.length} totalCount={eligible.size} onClear={() => setSelected([])}
        onToggleAll={checked => setSelected(checked ? [...eligible] : [])}
        onExport={exportAction && currentSelection.length > 0 && !snapshot.pending.includes('action')
          ? () => { void invoke(exportAction, { export: { columns: visible, keys: currentSelection } }) }
          : undefined}>
        <ActionBar actions={document.response.controls.bulk.filter(action => currentSelection.length <= (action.maxIds ?? 0))} invocation={{ keys: currentSelection }} />
      </BulkBar>
      {spec.paging === 'cursor' ? <nav className="ui-pager" aria-label={translate({ key: 'Record pagination' })}>
        <p className="ui-pager-range" role="status">{new Intl.NumberFormat(host.locale ?? 'en').format(rows.length)} {translate({ key: 'records on this page' })}
          {pagination.total !== undefined && <> · {new Intl.NumberFormat(host.locale ?? 'en').format(pagination.total)} {translate({ key: 'total' })}</>}</p>
        <div className="ui-pager-pages">
          <Button label={translate({ key: 'Previous' })} disabled={!cursorHistory.length || pendingQuery} onClick={() => {
            const current = acceptedQuery.current
            const cursor = cursorHistory[cursorHistory.length - 1]
            void commit({ ...current, columns: query.columns, cursor, page: Math.max(1, current.page - 1) }, cursorHistory.slice(0, -1))
          }} />
          <Button label={translate({ key: 'Next' })} disabled={!pagination.nextCursor || pendingQuery || !validCount(acceptedQuery.current.page + 1, 1)} onClick={() => {
            const current = acceptedQuery.current
            void commit({ ...current, columns: query.columns, cursor: pagination.nextCursor ?? undefined, page: current.page + 1 }, [...cursorHistory, current.cursor])
          }} />
        </div></nav> : <Pagination ariaLabel={translate({ key: 'Record pagination' })} count={count}
          current={page} perPage={pagination.limit} total={Math.max(1, Math.ceil(count / pagination.limit))}
          from={rows.length ? offset + 1 : 0} to={rows.length ? offset + rows.length : 0}
          onPageChange={page => { if (!pendingQuery) void commit({ ...acceptedQuery.current, columns: query.columns, page }, []) }} />}
    </div>
    {accessories('after_table')}
  </div>
}
