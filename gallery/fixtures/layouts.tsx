import { useRef, useState } from 'react'
import { usePage } from '@inertiajs/react'
import { Button, DataHead, Field, PasswordField, Panel, PanelHeader, Stat, StatGroup } from '../../src/components'
import PublicLayout from '../../src/layouts/PublicLayout'
import { WorkspaceLayout } from '../../src/layouts/WorkspaceLayout'
import { SupportBanner } from '../../src/layouts/SupportBanner'
import { InboxBell } from '../../src/layouts/InboxBell'
import { TopBar } from '../../src/layouts/shell/TopBar'
import { Sidebar, PrimaryNav } from '../../src/layouts/shell/Sidebar'
import { PinnedList } from '../../src/layouts/shell/PinnedList'
import { TenantSwitcher } from '../../src/layouts/shell/TenantSwitcher'
import { AccountMenu } from '../../src/layouts/shell/AccountMenu'
import { CommandPalette, type CommandPaletteHandle } from '../../src/layouts/shell/CommandPalette'
import { Dock } from '../../src/layouts/shell/Dock'
import { NavCount } from '../../src/layouts/shell/NavCount'
import { WorkspaceLoading } from '../../src/layouts/shell/WorkspaceLoading'
import type { ShellView } from '../../src/types/generated'
import type { PageProps } from '../../src/types/page'
import type { GalleryEntry } from '../catalog-types'
import { FixtureState, Specimen } from './shared'

/** Synthetic host projection shared by the isolated Inertia gallery document. */
export function galleryShell(theme = 'light'): ShellView {
  const apps = [
    { key: 'directory', name: 'Directory', href: '/directory', icon: 'members', group: 'Work', groupKey: 'work', tone: 'blue' },
    { key: 'reports', name: 'Reports', href: '/reports', icon: 'report', group: 'Insights', groupKey: 'insights', tone: 'purple' },
    { key: 'inbox', name: 'Inbox', href: '/inbox', icon: 'inbox', group: 'Work', groupKey: 'work', tone: 'teal', badge: 4 },
  ]
  return {
    realm: 'tenant', actor: { id: 'gallery-member', name: 'Nora Patel', email: 'nora@example.test', initials: 'NP', roles: ['Administrator'] },
    tenant: { id: 'north', name: 'Northwind Studio', current: true, href: '/dashboard' },
    tenants: [{ id: 'north', name: 'Northwind Studio', current: true, href: '/dashboard' }, { id: 'south', name: 'Southbank Studio', current: false, href: '/dashboard?tenant=south' }],
    canSwitch: true, canViewHome: true, active: 'directory', sidebarCollapsed: false, returnPath: '/dashboard',
    current: { ...apps[0]!, sections: [{ key: 'people', kind: 'page', label: 'People', glyph: 'members', href: '/directory', current: true }, { key: 'teams', kind: 'page', label: 'Teams', glyph: 'team', href: '/directory/teams', current: false }] },
    apps, primary: [apps[2]!], pinned: apps.slice(0, 2), dock: apps,
    groups: [{ key: 'work', label: 'Work' }, { key: 'insights', label: 'Insights' }],
    settings: { theme, density: 'standard', showDock: true, showPinned: true, reduceMotion: false, dockApps: 3, columns: 0, tileSize: 'comfortable', tileLabels: true, homeApps: 12, arrange: true, showOverview: true, showUpdates: true, showRecent: true },
    inbox: { url: '/api/inbox', unread: 4 }, search: { url: '/search', api: '/api/search' },
  }
}

function useShell(): ShellView {
  const { props } = usePage<PageProps>()
  return props.shell ?? galleryShell(document.documentElement.dataset.uiTheme)
}

function WorkspaceFixture() {
  return <WorkspaceLayout>
    <DataHead title="People and teams" description="Shared navigation and a focused workspace canvas." />
    <StatGroup><Stat label="People" value="128" /><Stat label="Teams" value="12" /><Stat label="Invitations" value="4" /></StatGroup>
    <Panel><PanelHeader title="A familiar workspace" /><p>Open the account menu, tenant switcher, inbox, navigation, or search palette. The dock supports pointer and keyboard movement on desktop.</p></Panel>
  </WorkspaceLayout>
}

function PublicFixture() {
  const [submitted, setSubmitted] = useState(false)
  const [revealed, setRevealed] = useState(false)
  return <PublicLayout branding={{ name: 'Gorazana', eyebrow: 'Welcome back', headline: ['Your work.', 'One place.'], intro: ['People, teams and everyday work in a shared workspace.'], tagline: 'A place for your work', footer: 'Gorazana component gallery' }} inlineFeedback>
    <DataHead variant="auth" title="Sign in" description="A synthetic account form for the public layout specimen." />
    <form noValidate className="gallery-stack" onSubmit={event => { event.preventDefault(); setSubmitted(true) }}>
      <Field id="gallery-email" name="email" label="Email" type="email" autoComplete="username" defaultValue="nora@example.test" />
      <PasswordField id="gallery-password" name="password" label="Password" autoComplete="current-password" revealed={revealed} revealLabel={revealed ? 'Hide password' : 'Show password'} onReveal={() => setRevealed(value => !value)} />
      <Button type="submit" label="Sign in" emphasis="solid" />
      {submitted && <p role="status">The gallery form was submitted. No account session was created.</p>}
    </form>
  </PublicLayout>
}

function SupportFixture() {
  const [expiresAt] = useState(() => new Date(Date.now() + 30 * 60 * 1000).toISOString())
  return <Specimen title="Support session"><SupportBanner csrf="gallery-csrf" support={{ sessionId: 'gallery', tenant: 'Northwind Studio', operator: 'Support operator', readOnly: true, expiresAt, endUrl: '/__gallery/support/end' }} /></Specimen>
}

function InboxFixture() {
  return <Specimen title="Notification preview"><div className="ui-ws gallery-shell-surface"><InboxBell inbox={{ url: '/api/inbox', unread: 4 }} /></div></Specimen>
}

function TopBarFixture() {
  const [navOpen, setNavOpen] = useState(false)
  return <Specimen title="Workspace top bar"><div className="ui-ws gallery-shell-surface">
    <TopBar shell={useShell()} csrf="gallery-csrf" crumbs={[{ label: 'Directory' }]} navOpen={navOpen} onToggleNav={() => setNavOpen(value => !value)} />
    <nav id="workspace-nav" hidden={!navOpen} aria-label="Example navigation"><a href="#topbar-navigation">Directory navigation</a></nav>
  </div></Specimen>
}

function SidebarFixture() {
  const shell = useShell()
  const [collapsed, setCollapsed] = useState(false)
  const [closed, setClosed] = useState(false)
  return <Specimen title="Workspace sidebar"><div className="ui-ws gallery-shell-surface gallery-sidebar-preview" data-sidebar={collapsed ? 'collapsed' : undefined}>
    {!closed && <Sidebar shell={shell} csrf="gallery-csrf" collapsed={collapsed} onCollapsedChange={setCollapsed} onClose={() => setClosed(true)} />}
    {closed && <Button label="Show navigation" onClick={() => setClosed(false)} />}
  </div></Specimen>
}

function PrimaryFixture() { return <Specimen title="Primary navigation"><nav className="ui-ws gallery-shell-surface" aria-label="Primary applications"><PrimaryNav shell={useShell()} /></nav></Specimen> }
function PinsFixture() { return <Specimen title="Pinned applications"><div className="ui-ws gallery-shell-surface"><PinnedList shell={useShell()} csrf="gallery-csrf" /></div></Specimen> }
function TenantsFixture() { return <Specimen title="Server-authorized tenant destinations"><div className="ui-ws gallery-shell-surface"><TenantSwitcher shell={useShell()} /></div></Specimen> }
function AccountFixture() { return <Specimen title="Account and display preferences"><div className="ui-ws gallery-shell-surface"><AccountMenu shell={useShell()} csrf="gallery-csrf" /></div></Specimen> }

function PaletteFixture() {
  const ref = useRef<CommandPaletteHandle>(null)
  return <Specimen title="Search applications and records"><Button label="Open search palette" onClick={() => ref.current?.open()} data-gallery-action="palette-open" />
    <CommandPalette ref={ref} shell={useShell()} productName="Gorazana" />
  </Specimen>
}

function DockFixture() {
  const [searches, setSearches] = useState(0)
  return <Specimen title="Floating workspace dock"><p>Move with the grip or arrow keys. Home restores its default place. The phone layout folds without dragging.</p>
    <div className="ui-ws gallery-shell-surface"><Dock shell={useShell()} onSearch={() => setSearches(value => value + 1)} /></div>
    <FixtureState>{searches ? 'Search requested from the dock.' : 'Dock ready.'}</FixtureState>
  </Specimen>
}

function CountsFixture() {
  return <Specimen title="Navigation counts"><nav className="ui-ws gallery-shell-surface" aria-label="Example inbox counts"><ul className="ui-ws-nav">
    {[0, 4, 128].map(count => <li key={count}><a className="ui-ws-nav-link" href="#counts">{count ? 'Inbox' : 'All read'}<NavCount count={count} /></a></li>)}
  </ul></nav></Specimen>
}

function LoadingFixture() {
  return <Specimen title="Workspace navigation feedback"><div className="ui-ws-content gallery-loading-preview" aria-busy="true"><WorkspaceLoading /><p className="ui-sr-only" role="status">Loading the next workspace page.</p></div></Specimen>
}

const entry = (id: string, label: string, file: string, exported: string, render: GalleryEntry['render'], extra: Partial<GalleryEntry> = {}): GalleryEntry => ({ id, label, source: [`resources/js/layouts/${file}`], exports: [exported], render, ...extra })

export const layoutEntries: GalleryEntry[] = [
  entry('workspace-layout', 'Workspace layout', 'WorkspaceLayout.tsx', 'WorkspaceLayout', WorkspaceFixture, { fullPage: true, interactions: [{ id: 'workspace-inbox', label: 'Open inbox preview', selector: '.ui-ws-bell > summary' }, { id: 'workspace-account', label: 'Open account menu', selector: '.ui-ws-user > summary' }] }),
  entry('public-layout', 'Public and sign-in layout', 'PublicLayout.tsx', 'PublicLayout', PublicFixture, { fullPage: true }),
  entry('support-banner', 'Support session banner', 'SupportBanner.tsx', 'SupportBanner', SupportFixture),
  entry('inbox-bell', 'Inbox bell', 'InboxBell.tsx', 'InboxBell', InboxFixture, { interactions: [{ id: 'inbox-open', label: 'Open latest notifications', selector: '.ui-ws-bell > summary' }] }),
  entry('top-bar', 'Workspace top bar', 'shell/TopBar.tsx', 'TopBar', TopBarFixture),
  entry('sidebar', 'Workspace sidebar', 'shell/Sidebar.tsx', 'Sidebar', SidebarFixture),
  entry('primary-nav', 'Primary navigation', 'shell/Sidebar.tsx', 'PrimaryNav', PrimaryFixture),
  entry('pinned-list', 'Pinned applications', 'shell/PinnedList.tsx', 'PinnedList', PinsFixture),
  entry('tenant-switcher', 'Tenant switcher', 'shell/TenantSwitcher.tsx', 'TenantSwitcher', TenantsFixture, { interactions: [{ id: 'tenant-open', label: 'Open tenant destinations', selector: '.ui-ws-tenant > summary' }] }),
  entry('account-menu', 'Account menu', 'shell/AccountMenu.tsx', 'AccountMenu', AccountFixture, { interactions: [{ id: 'account-open', label: 'Open account menu', selector: '.ui-ws-user > summary' }] }),
  entry('command-palette', 'Command palette', 'shell/CommandPalette.tsx', 'CommandPalette', PaletteFixture, { interactions: [{ id: 'palette-open', label: 'Open search palette', selector: '[data-gallery-action="palette-open"]' }] }),
  entry('dock', 'Workspace dock', 'shell/Dock.tsx', 'Dock', DockFixture, { interactions: [{ id: 'dock-fold', label: 'Fold dock', selector: '[data-ws-dock-toggle]' }] }),
  entry('nav-count', 'Navigation count', 'shell/NavCount.tsx', 'NavCount', CountsFixture),
  entry('workspace-loading', 'Workspace loading feedback', 'shell/WorkspaceLoading.tsx', 'WorkspaceLoading', LoadingFixture),
]
