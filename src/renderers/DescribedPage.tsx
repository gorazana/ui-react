import { Component, lazy, Suspense, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ConfirmProvider } from '../components/ConfirmDialog'
import { Drawer } from '../components/Drawer'
import { readModel } from './bindings'
import { RendererProvider, useRenderer } from './context'
import { ListRenderer } from './ListRenderer'
import type { RendererRegistry } from './registry'
import { RendererRuntime, type RendererSession } from './runtime'
import type { RendererDocument, RendererHost } from './types'
import './renderers.css'

const Form = lazy(() => import('./FormRenderer'))
const Detail = lazy(() => import('./DetailRenderer').then(module => ({ default: module.DetailRenderer })))
const Dashboard = lazy(() => import('./DashboardRenderer').then(module => ({ default: module.DashboardRenderer })))
const Settings = lazy(() => import('./SettingsRenderer'))
const Wizard = lazy(() => import('./WizardRenderer'))

class PageBoundary extends Component<{ document: RendererDocument; fallback: ReactNode; children: ReactNode }, {
  document: RendererDocument | null; failed: boolean
}> {
  state = { document: null, failed: false }
  static getDerivedStateFromProps(props: { document: RendererDocument }, state: { document: RendererDocument | null }) {
    return props.document === state.document ? null : { document: props.document, failed: false }
  }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function PageContent({ withLayout }: { withLayout: boolean }) {
  const { document, registry, host, translate, snapshot } = useRenderer()
  if (!document) return null
  const { page } = document.schema
  let content: ReactNode
  switch (page.kind) {
    case 'list': content = <ListRenderer />; break
    case 'form': content = <Form />; break
    case 'detail': content = <Detail />; break
    case 'settings': content = <Settings />; break
    case 'dashboard': content = <Dashboard />; break
    case 'wizard': content = <Wizard />; break
    case 'special':
      content = registry.render('page', page.special.type, { options: page.special.options,
        data: readModel(document.schema, document.response.data, page.special.data), label: translate(page.title) })
      break
  }
  const body = <section className="ui-described-page" aria-busy={snapshot.pending.length > 0}>
    {snapshot.error && <p role="alert" className="ui-renderer-error">{snapshot.error}</p>}
    <Suspense fallback={<p role="status" className="ui-renderer-progress">{translate({ key: 'Loading…' })}</p>}>{content}</Suspense>
  </section>
  return withLayout && host.layout ? host.layout(page.layout, body) : body
}

function SessionContent({ withLayout }: { withLayout: boolean }) {
  const { document, translate } = useRenderer()
  if (!document) return <p role="alert">{translate({ key: 'This page is no longer available.' })}</p>
  return <PageBoundary document={document} fallback={<p className="ui-renderer-error" role="alert">{translate({ key: 'This page could not be displayed.' })}</p>}>
    <PageContent withLayout={withLayout} />
  </PageBoundary>
}

function ChildDrawer({ session }: { session: RendererSession }) {
  const { document, translate, runtime } = useRenderer()
  if (!document) return null
  // The kit's close link remains a native link to the current document.
  // Normal clicks and Escape close this child session through its guard.
  const closeUrl = typeof window === 'undefined' ? '#' : window.location.pathname + window.location.search + window.location.hash
  return <Drawer title={translate(document.schema.page.title)} closeUrl={closeUrl} onClose={() => { void runtime.closeDrawer(session.instance) }}>
    <SessionContent withLayout={false} />
  </Drawer>
}

export function RendererSurface({ session, withLayout = true }: { session: RendererSession; withLayout?: boolean }) {
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot)
  const drawers = useSyncExternalStore(session.runtime.subscribe, session.runtime.drawers, session.runtime.drawers)
  // Accepted navigation may reuse the same page, instance and schema IDs.
  // A fresh session must also get fresh component and confirmation state.
  const [mounted, setMounted] = useState({ session, key: 0 })
  if (mounted.session !== session) setMounted({ session, key: mounted.key + 1 })
  if (!snapshot.document) return <RendererProvider session={session}><SessionContent withLayout={false} /></RendererProvider>
  return <ConfirmProvider key={mounted.key}>
    <RendererProvider session={session}><SessionContent withLayout={withLayout} /></RendererProvider>
    {drawers.map(child => <RendererProvider session={child} key={child.instance}><ChildDrawer session={child} /></RendererProvider>)}
  </ConfirmProvider>
}

type NavigationState = { ui: unknown; session: RendererSession | null }
export function createDescribedPage({ registry, host }: { registry: RendererRegistry; host: RendererHost }) {
  return function DescribedPage({ ui }: { ui: unknown }) {
    const [runtime] = useState(() => new RendererRuntime(registry, host))
    const [navigation, setNavigation] = useState<NavigationState>()
    useLayoutEffect(() => {
      let current = true
      setNavigation(undefined)
      async function accept() {
        try {
          const raw = typeof ui === 'string' ? ui : JSON.stringify(ui)
          const session = await runtime.acceptNavigation(raw)
          if (current) setNavigation({ ui, session })
        } catch {
          if (current) setNavigation({ ui, session: null })
        }
      }
      void accept()
      return () => { current = false; runtime.invalidate() }
    }, [runtime, ui])
    // Hide the previous authorized document during the render that receives
    // new Inertia props, before the effect starts the next schema request.
    if (!navigation || navigation.ui !== ui) return <p className="ui-renderer-progress" role="status">{host.translate?.({ key: 'Loading…' }) ?? 'Loading…'}</p>
    if (!navigation.session) return <p className="ui-renderer-error" role="alert">{host.translate?.({ key: 'This page could not be loaded.' }) ?? 'This page could not be loaded.'}</p>
    return <RendererSurface session={navigation.session} />
  }
}
