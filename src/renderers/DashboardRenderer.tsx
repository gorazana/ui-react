import { EmptyState } from '../components/EmptyState'
import { ActionBar, PageHeading } from './actions'
import { useRenderer } from './context'
import { WidgetNode } from './widgets'

export function DashboardRenderer() {
  const { document, translate } = useRenderer()
  if (!document) return null
  const { page } = document.schema
  if (page.kind !== 'dashboard') throw new Error('Dashboard renderer requires a dashboard description')

  const widgets = page.dashboard.widgets ?? []
  const pageActions = document.response.controls.page.filter(action => action.type.id !== 'react.action.setup')
  const setup = document.response.controls.page.filter(action => action.type.id === 'react.action.setup')

  return <>
    <PageHeading actions={pageActions.length > 0 ? <ActionBar actions={pageActions} /> : null} />
    <div data-renderer-kind="dashboard" className={widgets.length > 0 ? 'ui-renderer-dashboard' : undefined}>
      {widgets.length > 0 ? widgets.map(widget => <WidgetNode key={widget.id} widget={widget} />)
        : <EmptyState title={translate({ key: 'No dashboard widgets' })}>
          {setup.length > 0 && <ActionBar actions={setup} />}
        </EmptyState>}
    </div>
  </>
}
