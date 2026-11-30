import { useState } from 'react'
import {
  Avatar, Badge, Breadcrumbs, Button, DataHead, DescriptionList, Field,
  FormActions, FormRow, FormStack, HierarchyCard, HierarchyChart, PageHeader,
  Panel, PanelForm, PanelHeader, PanelText, PreviewWorkspace, RecordCellTitle,
  RecordList, RecordListItem, RecordMeta, RecordPanel, Stat, StatGroup, Status, Tabs,
  type HierarchyNode, type PanelProps,
} from '../../src/components'
import { componentEntry, FixtureState, people, Specimen } from './shared'

function BreadcrumbsFixture() {
  const [rootOnly, setRootOnly] = useState(false)
  return <Specimen title="Authorized navigation trails">
    <Button label={rootOnly ? 'Show the full breadcrumb trail' : 'Show the workspace-root trail'} data-gallery-action="breadcrumbs-root" onClick={() => setRootOnly(current => !current)} />
    <Breadcrumbs crumbs={rootOnly ? [{ label: 'Workspace', href: '#breadcrumb-workspace' }] : [{ label: 'Workspace', href: '#breadcrumb-workspace' }, { label: 'Members', href: '#breadcrumb-members' }, { label: 'Nora Patel' }]} />
    <p id="breadcrumb-workspace">Workspace destination</p><p id="breadcrumb-members">Members destination</p>
  </Specimen>
}

function HeaderFixture() {
  const [saved, setSaved] = useState(false)
  return <div className="gallery-stack">
    <Specimen title="Standard page heading">
      <DataHead title="Members" titleId="header-members" description="Manage the people who can access this workspace." glyph="members" help={{ title: 'Member access', body: 'Roles and teams control access within the active workspace.' }} actions={<Button label="Add member" glyph="add" onClick={() => setSaved(true)} />} parent={{ label: 'Workspace', href: '#header-parent' }} />
      <FixtureState>{saved ? 'The add-member action was selected.' : 'The heading keeps one primary action.'}</FixtureState>
      <p id="header-parent">Workspace parent destination</p>
    </Specimen>
    <Specimen title="Record heading">
      <DataHead variant="record" title="Nora Patel" titleId="header-record" kicker="Team member" mark={<Avatar name="Nora Patel" size="lg" />} description="Operations lead" context={<Status status="active" />} facts={<DescriptionList variant="facts" items={[{ term: 'Team', value: 'Operations' }, { term: 'Joined', value: '30 November 2026' }]} />} actions={<Button label="Edit member" glyph="edit" onClick={() => setSaved(true)} />} />
    </Specimen>
  </div>
}

function PageHeaderFixture() {
  return <Specimen title="PageHeader compatibility alias">
    <PageHeader title="Workspace overview" titleId="pageheader-alias-title" variant="home" description="The PageHeader name uses the same kit implementation as DataHead." glyph="home" />
  </Specimen>
}

function PanelFixture() {
  const variants: NonNullable<PanelProps['variant']>[] = ['standard', 'rail', 'status', 'inset', 'preview', 'role', 'content']
  const [saved, setSaved] = useState(false)
  return <div className="gallery-stack">
    <Specimen title="Surface variants">
      <div className="gallery-grid">{variants.map(variant => <Panel key={variant} variant={variant} aria-labelledby={`panel-${variant}`}>
        <PanelHeader title={`${variant[0]!.toUpperCase()}${variant.slice(1)} panel`} titleId={`panel-${variant}`} level={3} variant={variant === 'rail' ? 'rail' : 'standard'} glyph="settings" />
        <PanelText variant={variant === 'rail' ? 'rail-note' : 'copy'}>This surface uses the canonical kit theme.</PanelText>
      </Panel>)}</div>
      <details className="ui-menu">
        <summary className="ui-toolbar-button" data-gallery-action="panel-menu">Menu panel</summary>
        <Panel variant="menu" aria-labelledby="panel-menu-title">
          <PanelHeader title="Menu panel" titleId="panel-menu-title" level={3} glyph="settings" />
          <PanelText>The menu surface belongs to its disclosure trigger.</PanelText>
        </Panel>
      </details>
      <PanelText variant="subtitle">A subtitle supplies context without changing the surface.</PanelText>
    </Specimen>
    <PanelForm noValidate onSubmit={event => { event.preventDefault(); setSaved(true) }} aria-labelledby="panel-form-title">
      <PanelHeader title="A panel that owns its form" titleId="panel-form-title" description="The submit button retains native form ownership." />
      <Field id="panel-form-name" name="name" label="Team name" defaultValue="Operations" />
      <FormActions><Button label="Save team" type="submit" data-gallery-action="panel-save" /></FormActions>
      <FixtureState>{saved ? 'Team saved in the example.' : 'No changes saved yet.'}</FixtureState>
    </PanelForm>
    <RecordPanel id="record-panel-title" title="Membership details" hint="A named section inside a record view."><DescriptionList items={[{ term: 'Role', value: 'Coordinator' }, { term: 'Access', value: <Status status="active" /> }]} /></RecordPanel>
  </div>
}

function FormLayoutFixture() {
  const [saved, setSaved] = useState(false)
  return <Specimen title="Native form composition">
    <FormStack noValidate onSubmit={event => { event.preventDefault(); setSaved(true) }}>
      <FormRow hint="These controls share a wrapping row and one hint.">
        <Field id="form-first" name="first" label="First name" defaultValue="Nora" />
        <Field id="form-last" name="last" label="Last name" defaultValue="Patel" />
      </FormRow>
      <FormActions><Button label="Reset example" type="reset" emphasis="ghost" onClick={() => setSaved(false)} /></FormActions>
      <FormActions align="end"><Button label="Save profile" type="submit" data-gallery-action="form-save" /></FormActions>
      <FixtureState>{saved ? 'The profile form was submitted.' : 'Edit the names, then save.'}</FixtureState>
    </FormStack>
  </Specimen>
}

function DescriptionFixture() {
  const variants = ['standard', 'facts', 'stacked', 'record', 'collection'] as const
  return <div className="gallery-stack">{variants.map(variant => <Specimen key={variant} title={`${variant[0]!.toUpperCase()}${variant.slice(1)} descriptions`}>
    <DescriptionList variant={variant} items={[{ term: 'Member', value: 'Nora Patel' }, { term: 'Team', value: 'Operations' }, { term: 'Status', value: <Status status="active" /> }, { term: 'Optional contact', value: undefined }]} />
  </Specimen>)}</div>
}

function RecordCellFixture() {
  return <Specimen title="Primary and secondary record text">
    <RecordCellTitle detail="nora@example.test">Nora Patel</RecordCellTitle>
    <RecordMeta>Member of Operations since 30 November 2026.</RecordMeta>
    <RecordMeta inline>Inline metadata</RecordMeta>
    <RecordMeta live>Last saved a moment ago.</RecordMeta>
  </Specimen>
}

function RecordListFixture() {
  const [rows, setRows] = useState(people.slice(0, 3))
  return <Specimen title="Native record lists with stable keys">
    <Button label="Reverse member order" onClick={() => setRows(current => [...current].reverse())} data-gallery-action="records-reorder" />
    <RecordList rows={rows} rowKey={person => person.id} variant="collection" aria-label="Team member cards" renderItem={person => <RecordListItem data-member={person.id}><RecordCellTitle detail={person.email}>{person.name}</RecordCellTitle><Status status={person.status} /></RecordListItem>} />
    <RecordList rows={rows} rowKey={person => person.id} ordered variant="plain" aria-label="Review order" renderRow={person => <span>{person.name} · {person.team}</span>} />
  </Specimen>
}

function StatFixture() {
  return <Specimen title="Named statistic groups">
    <StatGroup label="Workspace totals" layout="tiles"><Stat label="Members" value={48} hint="4 joined this week" /><Stat label="Teams" value={6} hint="Across the workspace" /><Stat label="Pending reviews" value={3} href="#stat-reviews" /></StatGroup>
    <StatGroup label="Activity summary"><Stat label="Reviewed today" value={12} /><Stat label="Awaiting a reply" value={2} /></StatGroup>
    <p id="stat-reviews">Pending reviews are ready to inspect.</p>
  </Specimen>
}

function TabsFixture() {
  const [current, setCurrent] = useState('overview')
  return <Specimen title="Page navigation tabs">
    <Tabs label="Member sections" items={[{ label: 'Overview', href: '#tabs-overview', current: current === 'overview' }, { label: 'Activity', href: '#tabs-activity', count: 12, current: current === 'activity' }, { label: 'Pending requests', href: '#tabs-requests', count: 0, current: current === 'requests' }]} />
    <div className="gallery-row"><Button label="Show Activity as current" onClick={() => setCurrent('activity')} data-gallery-action="tabs-current" /><Button label="Return to Overview" onClick={() => setCurrent('overview')} /></div>
    <p id="tabs-overview">Overview destination</p><p id="tabs-activity">Activity destination</p><p id="tabs-requests">Pending requests destination</p>
  </Specimen>
}

function PreviewFixture() {
  const [action, setAction] = useState(false)
  return <Specimen title="A contained branding specimen">
    <PreviewWorkspace brand="Gorazana" label="Brand preview" links={[{ href: '#preview-overview', label: 'Overview' }, { href: '#preview-members', label: 'Members' }]}>
      <PageHeader variant="preview" title="Your workspace" titleId="preview-overview" description="The preview uses the same tokens as the working application." />
      <div className="gallery-stack" id="preview-members"><Badge label="Preview" tone="info" /><Field id="preview-name" name="name" label="Team name" defaultValue="Operations" /><Button label="Preview action" onClick={() => setAction(true)} data-gallery-action="preview-action" /><FixtureState>{action ? 'The preview action was selected.' : 'Preview controls use the live kit.'}</FixtureState></div>
    </PreviewWorkspace>
  </Specimen>
}

const hierarchyNodes: HierarchyNode[] = [
  { id: 'workspace', name: 'Gorazana workspace', description: 'Organization', glyph: 'home' },
  { id: 'operations', parent: 'workspace', name: 'Operations', description: '12 members', glyph: 'team' },
  { id: 'design', parent: 'workspace', name: 'Design', description: '8 members', glyph: 'edit' },
  { id: 'nora', parent: 'operations', name: 'Nora Patel', description: 'Coordinator', initials: 'NP', meta: <Status status="active" /> },
  { id: 'elena', parent: 'operations', name: 'Elena Brooks', description: 'Team member', initials: 'EB' },
  { id: 'ravi', parent: 'design', name: 'Ravi Chen', description: 'Designer', initials: 'RC' },
]

function HierarchyFixture() {
  const [empty, setEmpty] = useState(false)
  return <div className="gallery-stack">
    <Specimen title="Navigable organization hierarchy">
      <Button label={empty ? 'Restore hierarchy' : 'Show empty hierarchy'} onClick={() => setEmpty(value => !value)} data-gallery-action="hierarchy-empty" />
      <HierarchyChart nodes={empty ? [] : hierarchyNodes} label="Workspace organization" initialDepth={2} />
    </Specimen>
    <Specimen title="Reusable hierarchy card"><HierarchyCard node={hierarchyNodes[3]!}><Badge label="Team coordinator" /></HierarchyCard></Specimen>
  </div>
}

export const contentEntries = [
  componentEntry('breadcrumbs', 'Breadcrumbs', 'Breadcrumbs/Breadcrumbs.tsx', ['Breadcrumbs'], BreadcrumbsFixture, { states: ['multi-level', 'single root', 'current page'], interactions: [{ id: 'breadcrumbs-root', label: 'Show a single current root', selector: '[data-gallery-action="breadcrumbs-root"]' }] }),
  componentEntry('data-head', 'DataHead', 'DataHead/DataHead.tsx', ['DataHead'], HeaderFixture, { states: ['standard', 'record', 'help', 'parent', 'actions', 'facts'] }),
  componentEntry('page-header', 'PageHeader', 'PageHeader/index.ts', ['PageHeader'], PageHeaderFixture, { description: 'Compatibility alias of DataHead, exercised through its public export.', states: ['home heading', 'alias'] }),
  componentEntry('panel', 'Panel compositions', 'Panel/Panel.tsx', ['Panel', 'PanelHeader', 'PanelText', 'PanelForm', 'RecordPanel'], PanelFixture, { states: ['all eight surface variants', 'native form', 'named record section'], interactions: [{ id: 'panel-save', label: 'Submit the panel form', selector: '[data-gallery-action="panel-save"]' }, { id: 'panel-menu', label: 'Open the menu surface in its disclosure', selector: '[data-gallery-action="panel-menu"]' }] }),
  componentEntry('form-layout', 'Form layout', 'FormLayout/FormLayout.tsx', ['FormStack', 'FormRow', 'FormActions'], FormLayoutFixture, { states: ['wrapping fields', 'start/end actions', 'native submit/reset'], interactions: [{ id: 'form-save', label: 'Submit profile form', selector: '[data-gallery-action="form-save"]' }] }),
  componentEntry('description-list', 'DescriptionList', 'DescriptionList/DescriptionList.tsx', ['DescriptionList'], DescriptionFixture, { states: ['all five variants', 'missing value'] }),
  componentEntry('record-cell', 'RecordCellTitle and RecordMeta', 'RecordCell/RecordCell.tsx', ['RecordCellTitle', 'RecordMeta'], RecordCellFixture, { states: ['primary/detail', 'inline/block', 'live status'] }),
  componentEntry('record-list', 'RecordList and RecordListItem', 'RecordList/RecordList.tsx', ['RecordList', 'RecordListItem'], RecordListFixture, { states: ['native ordered/unordered lists', 'stateful item', 'reorder'], interactions: [{ id: 'records-reorder', label: 'Reorder records', selector: '[data-gallery-action="records-reorder"]' }] }),
  componentEntry('stat', 'Stat and StatGroup', 'Stat/Stat.tsx', ['Stat', 'StatGroup'], StatFixture, { states: ['tiles', 'list', 'linked value'] }),
  componentEntry('tabs', 'Tabs', 'Tabs/Tabs.tsx', ['Tabs'], TabsFixture, { states: ['current page', 'zero/nonzero count', 'fragment navigation'], interactions: [{ id: 'tabs-current', label: 'Change the current tab', selector: '[data-gallery-action="tabs-current"]' }] }),
  componentEntry('preview-workspace', 'PreviewWorkspace', 'PreviewWorkspace/PreviewWorkspace.tsx', ['PreviewWorkspace'], PreviewFixture, { states: ['brand/sidebar/content specimen', 'keyboard-scrollable viewport', 'live action'], interactions: [{ id: 'preview-action', label: 'Use preview action', selector: '[data-gallery-action="preview-action"]' }] }),
  componentEntry('hierarchy-chart', 'HierarchyChart and HierarchyCard', 'HierarchyChart/HierarchyChart.tsx', ['HierarchyChart', 'HierarchyCard'], HierarchyFixture, { states: ['tree', 'branch', 'zoom', 'pan', 'empty', 'standalone card'], interactions: [{ id: 'hierarchy-empty', label: 'Toggle empty hierarchy', selector: '[data-gallery-action="hierarchy-empty"]' }] }),
]
