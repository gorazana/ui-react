import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { DataTable } from '../components/DataTable'
import { DataToolbar } from '../components/DataToolbar'
import { BulkBar } from '../components/BulkBar'
import { Pagination } from '../components/Pagination'
import { EmptyState } from '../components/EmptyState'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { Select } from '../components/Select'
import { ActionBar, ActionButton, PageHeading, RowActionMenu } from './actions'
import { readBinding, readModel, record, rowKey } from './bindings'
import { useRenderer } from './context'
import { SectionRenderer } from './Content'
import { WidgetNode } from './widgets'
import type { ListQuery } from './types'

export function ListRenderer({ embedded = false }: { embedded?: boolean }) {
  const context = useRenderer()
  const { document, host, session, registry, snapshot, translate } = context
  if (!document || document.schema.page.kind !== 'list') throw new Error('List renderer requires a list description')
  if (!host.list) throw new Error('List host adapter is unavailable')
  const spec = document.schema.page.list
  const presentation = host.list.state(document)
  const sourceRows = readModel(document.schema, document.response.data, spec.rows)
  if (!Array.isArray(sourceRows)) throw new Error('List rows require a collection')
  if (sourceRows.length > spec.pageSize || sourceRows.length > 1000 || presentation.pagination.limit > spec.pageSize ||
    presentation.pagination.mode !== spec.paging) throw new Error('List response violates its server paging contract')
  if (spec.paging !== 'cursor' && (presentation.pagination.total ?? 0) > 50_000) throw new Error('Large lists require keyset paging')
  const rows = sourceRows.map(item => record(item, spec.rows))
  const [query, setQuery] = useState<ListQuery>(() => structuredClone(presentation.query))
  const [selected, setSelected] = useState<string[]>([])
  const [viewName, setViewName] = useState('')
  const [view, setView] = useState('')
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([])
  const id = useId().replace(/:/g, '')
  const tableID = `described-${id}`
  const rowsByKey = new Map(rows.map(row => [rowKey(document, spec.rows, row), row]))
  if (rowsByKey.size !== rows.length) throw new Error('Duplicate list record keys')
  const recordControls = new Map(document.response.controls.records.map(row => [row.key, row.actions]))
  const eligible = new Set([...rowsByKey.keys()].filter(key => recordControls.has(key)))
  const currentSelection = selected.filter(key => eligible.has(key))
  const revision = document.response.controls.revision
  const previousRevision = useRef(revision)
  useEffect(() => {
    if (previousRevision.current !== revision) { setSelected([]); previousRevision.current = revision }
  }, [revision])

  const columns = spec.columns ?? []
  const allKeys = new Set(columns.map(column => column.id))
  const visible = query.columns.length ? query.columns.filter(key => allKeys.has(key)) : columns.map(column => column.id)
  const tableColumns = columns.filter(column => visible.includes(column.id)).map(column => ({
    key: column.id, label: translate(column.label), sortable: column.sortable, hideable: false,
    numeric: column.type.id === 'react.column.number' || column.type.id === 'react.column.money',
    render: (row: Record<string, unknown>) => registry.render('column', column.type, {
      column, options: column.options, value: readBinding(document, column.value, { model: spec.rows, value: row }),
      label: translate(column.label), locale: host.locale ?? 'en', timeZone: host.timeZone ?? 'UTC',
    }),
  }))
  const commit = (next: ListQuery, reset = false) => {
    if (reset) { next = { ...next, page: 1, cursor: undefined }; setCursorHistory([]) }
    setSelected([]); setQuery(next)
    void session.query(next)
  }
  const pageActions = document.response.controls.page.filter(action => action.type.id !== 'react.action.setup')
  const setupActions = document.response.controls.page.filter(action => action.type.id === 'react.action.setup')
  const clear = () => { setView(''); commit({ ...query, search: '', filters: [] }, true) }
  const accessories = (region: 'summary' | 'after_table') => (spec.accessories ?? []).filter(item => item.region === region).map((item, index) => <div key={`${region}-${index}`} className="ui-renderer-accessory">
    {(item.widgets ?? []).map(widget => <WidgetNode key={widget.id} widget={widget} />)}
    {item.section && <SectionRenderer section={item.section} />}
  </div>)
  return <div className="ui-renderer-list" data-renderer-kind="list">
    {!embedded && <PageHeading actions={<ActionBar actions={pageActions} />} />}
    {accessories('summary')}
    <section className="ui-panel ui-renderer-table-panel" aria-label={translate(document.schema.page.title)}>
      <DataToolbar form={`${id}-search`} search={query.search} clearable busy={snapshot.pending.includes('query')}
        label={translate({ key: 'Search records' })} placeholder={translate({ key: 'Search records' })}
        onSearchChange={search => setQuery(current => ({ ...current, search }))}
        onSearch={search => commit({ ...query, search }, true)}
        onSubmitSearch={event => { event.preventDefault(); commit(query, true) }}
        menus={<>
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
              <Select id={`${id}-view`} name="view" label={translate({ key: 'View' })} value={view} options={[{ value: '', label: translate({ key: 'Choose a view' }) }, ...presentation.views.map(view => ({ value: view.id, label: view.name }))]}
                onChange={event => { const saved = presentation.views.find(view => view.id === event.target.value); setView(event.target.value); if (saved) commit(structuredClone(saved.query), true) }} />
              {host.list.saveView && <form onSubmit={event => { event.preventDefault(); void session.saveView(viewName, query).then(saved => { if (saved) setViewName('') }) }}>
                <Field id={`${id}-view-name`} name="view_name" label={translate({ key: 'View name' })} value={viewName} maxLength={80} required onChange={event => setViewName(event.target.value)} />
                <Button type="submit" label={translate({ key: 'Save view' })} disabled={!viewName.trim() || snapshot.pending.includes('view')} />
              </form>}
            </div></details>}
        </>} />
      {(spec.filters?.length ?? 0) > 0 && <div className="ui-renderer-filters">
        {(spec.filters ?? []).map(filter => {
          const value = query.filters.find(item => item.id === filter.id)
          const operator = value?.operator ?? filter.operators?.[0] ?? 'eq'
          return <div key={filter.id} className="ui-renderer-filter">
            {registry.render('filter', filter.type, { filter, options: filter.options, value: value?.value ?? '', label: translate(filter.label), id: `${id}-${filter.id}`,
              onChange: text => commit({ ...query, filters: [...query.filters.filter(item => item.id !== filter.id), ...(text ? [{ id: filter.id, operator, value: text }] : [])] }, true) })}
            {(filter.operators?.length ?? 0) > 1 && <Select id={`${id}-${filter.id}-operator`} name={`${filter.id}_operator`} label={translate({ key: 'Match' })} value={operator}
              options={(filter.operators ?? []).map(operator => ({ value: operator, label: translate({ key: { eq: 'Equals', contains: 'Contains', before: 'Before', after: 'After' }[operator] }) }))}
              onChange={event => { if (value) commit({ ...query, filters: query.filters.map(item => item.id === filter.id ? { ...item, operator: event.target.value as typeof operator } : item) }, true) }} />}
          </div>
        })}
        {(query.search || query.filters.length > 0) && <Button emphasis="ghost" label={translate({ key: 'Clear filters' })} onClick={clear} />}
      </div>}
      <DataTable name={document.schema.page.id} id={tableID} label={translate(document.schema.page.title)} rows={rows} columns={tableColumns}
        rowKey={row => rowKey(document, spec.rows, row)} selectable={document.response.controls.bulk.length > 0}
        selectedIds={currentSelection} onSelectionChange={ids => setSelected(ids.map(String))} isRowSelectable={row => eligible.has(rowKey(document, spec.rows, row))}
        selectAriaLabel={row => `${translate({ key: 'Select record' })} ${rowKey(document, spec.rows, row)}`}
        sort={query.sort[0] ? { key: query.sort[0].column, desc: query.sort[0].direction === 'desc', onSort: key => commit({ ...query,
          sort: [{ column: key, direction: query.sort[0]?.column === key && query.sort[0].direction === 'asc' ? 'desc' : 'asc' }] }, true) }
          : { key: '', desc: false, onSort: key => commit({ ...query, sort: [{ column: key, direction: 'asc' }] }, true) }}
        rowMenu={row => { const key = rowKey(document, spec.rows, row); return <RowActionMenu actions={recordControls.get(key) ?? []} recordKey={key} label={`${translate({ key: 'Actions for' })} ${key}`} /> }}
        emptyState={<EmptyState title={translate(query.search || query.filters.length ? { key: 'No matching records' } : spec.empty.title)}
          body={translate(query.search || query.filters.length ? { key: 'Change the search or filters to see more records.' } : spec.empty.description)}>
          {query.search || query.filters.length ? <Button label={translate({ key: 'Clear filters' })} onClick={clear} />
            : <ActionBar actions={setupActions} />}
        </EmptyState>} />
      <BulkBar table={tableID} selectedCount={currentSelection.length} totalCount={eligible.size} onClear={() => setSelected([])}
        onToggleAll={checked => setSelected(checked ? [...eligible] : [])}>
        <ActionBar actions={document.response.controls.bulk} invocation={{ keys: currentSelection }} />
      </BulkBar>
      {spec.paging === 'cursor' ? <nav className="ui-pager" aria-label={translate({ key: 'Record pagination' })}>
        <p className="ui-pager-range" role="status">{new Intl.NumberFormat(host.locale ?? 'en').format(rows.length)} {translate({ key: 'records on this page' })}
          {presentation.pagination.total !== undefined && <> · {new Intl.NumberFormat(host.locale ?? 'en').format(presentation.pagination.total)} {translate({ key: 'total' })}</>}</p>
        <div className="ui-pager-pages">
          <Button label={translate({ key: 'Previous' })} disabled={!cursorHistory.length || snapshot.pending.includes('query')} onClick={() => {
            const previous = cursorHistory[cursorHistory.length - 1]; setCursorHistory(history => history.slice(0, -1)); commit({ ...query, cursor: previous, page: Math.max(1, query.page - 1) })
          }} />
          <Button label={translate({ key: 'Next' })} disabled={!presentation.pagination.nextCursor || snapshot.pending.includes('query')} onClick={() => {
            setCursorHistory(history => [...history, query.cursor]); commit({ ...query, cursor: presentation.pagination.nextCursor ?? undefined, page: query.page + 1 })
          }} />
        </div></nav> : <Pagination ariaLabel={translate({ key: 'Record pagination' })} count={presentation.pagination.total ?? rows.length}
          current={presentation.pagination.page ?? query.page} perPage={presentation.pagination.limit}
          total={Math.max(1, Math.ceil((presentation.pagination.total ?? rows.length) / presentation.pagination.limit))}
          from={rows.length ? ((presentation.pagination.page ?? query.page) - 1) * presentation.pagination.limit + 1 : 0}
          to={rows.length ? ((presentation.pagination.page ?? query.page) - 1) * presentation.pagination.limit + rows.length : 0}
          onPageChange={page => commit({ ...query, page })} />}
    </section>
    {accessories('after_table')}
  </div>
}
