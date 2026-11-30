import { useState } from 'react'
import {
  BulkActionMenu, BulkBar, Button, Callout, Checkbox, ConfirmProvider,
  DataTable, DataToolbar, EditableDataTable, EmptyState, Field, FilterChips,
  FilterMenu, OptionMenu, Pagination, RecordCellTitle, RowMenu, Select,
  StaticDataTable, Status, ToolbarForm, ToolbarGroup, ToolbarSummary,
  numericPager, useConfirm, type DataTableColumn,
} from '../../src/components'
import { RegisterChips, RegisterFilters } from '../../src/components/DataToolbar/RegisterFilters'
import type { Pager, RegisterView } from '../../src/types/generated'
import { componentEntry, FixtureState, people, Specimen, type ExamplePerson } from './shared'

const columns: DataTableColumn<ExamplePerson>[] = [
  { key: 'name', label: 'Member', hideable: true, sortable: true, render: person => <RecordCellTitle detail={person.email}>{person.name}</RecordCellTitle> },
  { key: 'team', label: 'Team', hideable: true, sortable: true },
  { key: 'status', label: 'Status', hideable: true, render: person => <Status status={person.status} /> },
  { key: 'seats', label: 'Seats', hideable: true, sortable: true, numeric: true },
]

function DataTableContent() {
  const [selected, setSelected] = useState<(string | number)[]>(['nora'])
  const [empty, setEmpty] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState({ key: 'name', desc: false })
  const [message, setMessage] = useState('One member is selected.')
  const ask = useConfirm()
  const rows = empty ? [] : people.filter(person => `${person.name} ${person.email} ${person.team}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => {
    const key = sort.key as 'name' | 'team' | 'seats'
    const result = key === 'seats' ? a.seats - b.seats : String(a[key]).localeCompare(String(b[key]))
    return sort.desc ? -result : result
  })
  return <Specimen title="A selectable, sortable member register" description="Use the view menu to hide, reorder or resize columns; keyboard resizing and phone overflow remain available.">
    <DataToolbar form="gallery-table-query" search={query} onSearchChange={setQuery} onSearch={text => setMessage(`Showing ${text || 'all members'}.`)} onSubmitSearch={event => event.preventDefault()} clearable table="gallery-members" columns={columns.map(column => ({ key: column.key, label: column.label }))} summary={`${rows.length} members`} />
    <Button label={empty ? 'Restore member rows' : 'Show empty register'} onClick={() => setEmpty(current => !current)} data-gallery-action="table-empty" />
    <DataTable<ExamplePerson> name="gallery-members" columns={columns} rows={rows} rowKey="id" selectable selectedIds={selected} onSelectionChange={setSelected} selectAriaLabel={person => `Select ${person.name}`} selectNoun="member" sort={{ ...sort, onSort: key => setSort(current => ({ key, desc: current.key === key ? !current.desc : false })) }} emptyState={<EmptyState title="No matching members" body="Restore the rows to continue reviewing the example." action={{ label: 'Restore members', onClick: () => setEmpty(false) }} />} rowMenu={person => <RowMenu label={`Actions for ${person.name}`} items={[{ label: 'View member', glyph: 'profile', onClick: () => setMessage(`Viewing ${person.name}.`) }, { label: 'Archive member', glyph: 'archive', intent: 'danger', onClick: () => { void ask({ title: `Archive ${person.name}?`, message: 'This example only changes its local status message.', confirmLabel: 'Archive member' }).then(accepted => setMessage(accepted ? `${person.name} archived in the example.` : 'Archive canceled.')) } }]} />} />
    <FixtureState>{selected.length} selected. {message}</FixtureState>
  </Specimen>
}

function DataTableFixture() { return <ConfirmProvider><DataTableContent /></ConfirmProvider> }

function EditableTableFixture() {
  const [rows, setRows] = useState(people.slice(0, 3))
  return <Specimen title="Inline editing with native table semantics">
    <EditableDataTable<ExamplePerson> caption="Seat allowances by team" groups={[{ key: 'operations', label: 'Operations', rows: rows.filter(person => person.team === 'Operations') }, { key: 'design', label: 'Design', rows: rows.filter(person => person.team === 'Design') }]} rowKey={person => person.id} rowCount={20} firstRow={1} keyboardScroll columns={[
      { key: 'member', label: 'Member', rowHeader: true, render: person => person.name },
      { key: 'seats', label: 'Seat allowance', compact: true, render: person => <Field id={`editable-${person.id}`} name={`seats-${person.id}`} label={`Seat allowance for ${person.name}`} type="number" compact value={person.seats} min={0} error={person.seats < 1 ? 'Allow at least one seat.' : undefined} onChange={event => setRows(current => current.map(row => row.id === person.id ? { ...row, seats: Number(event.target.value) } : row))} /> },
      { key: 'status', label: 'Status', render: person => <Status status={person.status} /> },
    ]} />
    <FixtureState>{rows.reduce((total, person) => total + person.seats, 0)} seats allocated in the visible rows.</FixtureState>
  </Specimen>
}

function StaticTableFixture() {
  return <Specimen title="Fixed semantic columns and totals">
    <StaticDataTable<ExamplePerson> rows={people} rowKey={person => person.id} caption="Workspace seat allocation" columns={[
      { key: 'name', label: 'Member', rowHeader: true, render: person => person.name },
      { key: 'team', label: 'Team', render: person => person.team },
      { key: 'seats', label: 'Allocated seats', render: person => person.seats },
    ]} footer={[{ key: 'total', cells: [{ content: 'Total allocated seats', header: true, colSpan: 2 }, { content: 48 }] }]} />
    <StaticDataTable<ExamplePerson> rows={people.slice(0, 2)} rowKey={person => person.id} caption="Accessible values for a chart" screenReaderOnly columns={[{ key: 'name', label: 'Member', rowHeader: true, render: person => person.name }, { key: 'seats', label: 'Seats', render: person => person.seats }]} />
    <p>The second table provides an accessible data alternative without duplicating visual content.</p>
  </Specimen>
}

const registerView: RegisterView = {
  columns: [
    { key: 'name', label: 'Member name', kind: 'text' },
    { key: 'team', label: 'Team', kind: 'choice', options: [{ value: 'operations', label: 'Operations' }, { value: 'design', label: 'Design' }] },
    { key: 'joined', label: 'Joined date', kind: 'date' },
  ],
  params: { r_team: 'operations', rf_joined: '2026-11-01' }, sort: 'name', desc: false,
}
const registerPager: Pager = {
  noun: 'members', total: 1, current: 1, from: 1, to: 4, count: 4, perPage: 25,
  hasPrevious: false, hasNext: false, pages: [], sizes: [], path: '/',
  hidden: { fixture: 'data-toolbar', r_team: 'operations', rf_joined: '2026-11-01' },
}

function ToolbarFixture() {
  const [query, setQuery] = useState('Nora')
  const [team, setTeam] = useState('operations')
  const [message, setMessage] = useState('The example has one text filter and a team selection.')
  const [summary, setSummary] = useState('4 members are ready to review.')
  const submitted = (form: HTMLFormElement) => {
    const values = new FormData(form)
    setMessage(`Applied query: ${String(values.get('q') || 'all members')}; team: ${String(values.get('team') || 'all teams')}.`)
  }
  return <div className="gallery-stack">
    <Specimen title="Search, view and filter controls">
      <DataToolbar form="gallery-toolbar-query" search={query} onSearchChange={setQuery} onSearch={text => setMessage(`Searched for ${text || 'all members'}.`)} clearable onSubmitSearch={event => { event.preventDefault(); submitted(event.currentTarget) }} summary="4 members" menus={<>
        <FilterMenu label="Filter by team" form="gallery-toolbar-query" applyLabel="Apply team" count={team ? 1 : 0} countLabel="Active filters">
          <Select id="toolbar-team" name="team" form="gallery-toolbar-query" label="Team" value={team} onChange={event => setTeam(event.target.value)} options={[{ value: '', label: 'All teams' }, { value: 'operations', label: 'Operations' }, { value: 'design', label: 'Design' }]} />
        </FilterMenu>
        <OptionMenu label="Sort members" glyph="sort" form="gallery-toolbar-query" current="Name" groups={[{ legend: 'Order by', name: 'order', options: [{ value: 'name', label: 'Name', selected: true }, { value: 'team', label: 'Team' }] }]} />
      </>} />
      <FilterChips chips={[{ label: `Search: ${query || 'all members'}`, href: '/?fixture=data-toolbar' }, { label: `Team: ${team || 'all teams'}`, href: '/?fixture=data-toolbar' }]} />
      <FixtureState>{message}</FixtureState>
    </Specimen>
    <Specimen title="Native toolbar compositions">
      <ToolbarGroup as="nav" aria-label="Register tools"><Button label="Refresh count" onClick={() => setSummary('4 members are current.')} /><ToolbarSummary>{summary}</ToolbarSummary></ToolbarGroup>
      <ToolbarForm noValidate onSubmit={event => { event.preventDefault(); setSummary('The register toolbar form was submitted.') }} aria-label="Member reference lookup"><Field compact id="toolbar-reference" name="reference" label="Member reference" defaultValue="MEM-1042" /><Button type="submit" label="Look up member" /></ToolbarForm>
    </Specimen>
    <Specimen title="Authorized register filter adapters">
      <form id="gallery-register-query" noValidate onSubmit={event => { event.preventDefault(); setMessage('Register filters applied without changing the active identity.') }}><input type="hidden" name="fixture" value="data-toolbar" /></form>
      <RegisterFilters view={registerView} form="gallery-register-query" />
      <RegisterChips view={registerView} pager={registerPager} />
    </Specimen>
  </div>
}

function BulkFixture() {
  const [selected, setSelected] = useState(['nora', 'ravi'])
  const [message, setMessage] = useState('Select members to use bulk actions.')
  return <Specimen title="Selection and bulk actions">
    <fieldset><legend>Members on this page</legend>{people.map(person => <Checkbox key={person.id} name={`bulk-${person.id}`} label={person.name} checked={selected.includes(person.id)} onChange={event => setSelected(current => event.target.checked ? [...current, person.id] : current.filter(id => id !== person.id))} />)}</fieldset>
    <BulkBar table="gallery-bulk" selectedCount={selected.length} totalCount={people.length} noun="members" singular="member" onToggleAll={checked => setSelected(checked ? people.map(person => person.id) : [])} onClear={() => setSelected([])} onExport={() => setMessage(`Prepared ${selected.length} selected members for export.`)}>
      <BulkActionMenu label="Set status" glyph="check" heading="Choose a member status"><Button variant="menu" label="Mark active" onClick={() => setMessage(`Marked ${selected.length} selected members active in the example.`)} /><Button variant="menu" label="Request review" onClick={() => setMessage(`Requested review for ${selected.length} selected members.`)} /></BulkActionMenu>
    </BulkBar>
    <FixtureState>{message}</FixtureState>
  </Specimen>
}

function PaginationFixture() {
  const [page, setPage] = useState(3)
  const [size, setSize] = useState(10)
  const [shown, setShown] = useState(10)
  const [cursor, setCursor] = useState(1)
  const pager = numericPager('/', page, size, 128, { fixture: 'pagination' })
  return <div className="gallery-stack">
    <Specimen title="Numbered pages and page-size choice">
      <Pagination {...pager} ariaLabel="Member pages" noun="members" onPageChange={setPage} onSizeChange={next => { setSize(next); setPage(1) }} sizes={[10, 25, 50].map(value => ({ value, label: `${value} per page`, selected: value === size }))} />
      <FixtureState>Page {page}, {size} members per page.</FixtureState>
    </Specimen>
    <Specimen title="Cursor and manual append alternatives">
      <Pagination ariaLabel="Activity pages" noun="events" current={cursor} hasPrevious={cursor > 1} hasNext={cursor < 3} onPageChange={setCursor} cursor={{ summary: `Activity batch ${cursor} of 3`, newestLabel: 'Newer activity', olderLabel: 'Older activity' }} />
      <Pagination ariaLabel="Append member results" noun="members" from={1} to={shown} count={30} lazy={{ total: 30, shown, noun: 'members', onLoadMore: () => setShown(current => Math.min(30, current + 10)) }} />
    </Specimen>
  </div>
}

function RowMenuContent() {
  const ask = useConfirm()
  const [message, setMessage] = useState('No record action selected.')
  return <Specimen title="Floating record actions">
    <div className="gallery-row"><RecordCellTitle detail="nora@example.test">Nora Patel</RecordCellTitle><RowMenu label="Actions for Nora Patel" items={[
      { label: 'View details', glyph: 'profile', onClick: () => setMessage('Nora’s details are ready to review.') },
      { label: 'Edit member', glyph: 'edit', onClick: () => setMessage('The member editor was selected.') },
      { label: '', separator: true },
      { label: 'Remove from team', glyph: 'close', intent: 'danger', onClick: () => { void ask({ title: 'Remove Nora from Operations?', message: 'This fixture changes only its local example state.', confirmLabel: 'Remove member', intent: 'danger' }).then(accepted => setMessage(accepted ? 'Nora was removed in the example.' : 'Removal canceled.')) } },
    ]} /></div>
    <Callout tone="info" message={message} />
  </Specimen>
}

function RowMenuFixture() { return <ConfirmProvider><RowMenuContent /></ConfirmProvider> }

export const dataEntries = [
  componentEntry('data-table', 'DataTable', 'DataTable/DataTable.tsx', ['DataTable'], DataTableFixture, { states: ['selection', 'sort', 'column view/resize/order', 'density', 'empty', 'row menu', 'overflow'], interactions: [{ id: 'table-empty', label: 'Show empty table', selector: '[data-gallery-action="table-empty"]' }, { id: 'table-menu', label: 'Open member actions', selector: '#table-gallery-members tbody tr:first-child [data-row-menu] > button' }] }),
  componentEntry('editable-data-table', 'EditableDataTable', 'DataTable/EditableDataTable.tsx', ['EditableDataTable'], EditableTableFixture, { states: ['row/column headers', 'grouped rows', 'absolute row indices', 'editable error'] }),
  componentEntry('static-data-table', 'StaticDataTable', 'DataTable/StaticDataTable.tsx', ['StaticDataTable'], StaticTableFixture, { states: ['caption', 'row headers', 'spanning footer', 'accessible chart fallback'] }),
  componentEntry('data-toolbar', 'DataToolbar and filters', ['DataToolbar/DataToolbar.tsx', 'DataToolbar/FilterMenu.tsx', 'DataToolbar/OptionMenu.tsx', 'DataToolbar/FilterChips.tsx', 'DataToolbar/ToolbarGroup.tsx', 'DataToolbar/RegisterFilters.tsx'], ['DataToolbar', 'FilterMenu', 'OptionMenu', 'FilterChips', 'ToolbarGroup', 'ToolbarForm', 'ToolbarSummary', 'RegisterFilters', 'RegisterChips'], ToolbarFixture, { states: ['search', 'clear', 'native filter form', 'option menu', 'active chips', 'summary', 'date/choice/text register filters'], interactions: [{ id: 'toolbar-filter', label: 'Open team filters', selector: 'summary[aria-label^="Filter by team"]' }] }),
  componentEntry('bulk-bar', 'BulkBar and BulkActionMenu', 'BulkBar/BulkBar.tsx', ['BulkBar', 'BulkActionMenu'], BulkFixture, { states: ['partial/all/zero selection', 'clear', 'bulk disclosure', 'export callback'] }),
  componentEntry('pagination', 'Pagination', 'Pagination/Pagination.tsx', ['Pagination'], PaginationFixture, { states: ['numbered', 'bounded jump', 'page size', 'cursor', 'manual append'] }),
  componentEntry('row-menu', 'RowMenu', 'RowMenu/RowMenu.tsx', ['RowMenu'], RowMenuFixture, { states: ['portal open/closed', 'actions', 'confirmation', 'focus return'], interactions: [{ id: 'row-menu-open', label: 'Open record actions', selector: '[data-row-menu] button' }] }),
]
