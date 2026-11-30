import { useEffect, useId, useState } from 'react'
import { Button } from '../components/Button'
import { PanelHeader } from '../components/Panel'
import { ContentRenderer } from './Content'
import { ListRenderer } from './ListRenderer'
import { ActionBar, PageHeading } from './actions'
import { readModel, rowKey } from './bindings'
import { RendererProvider, useRenderer } from './context'
import type { RendererSession } from './runtime'
import type { RelatedList, RendererDocument, WidgetDescription } from './types'
import { WidgetNode } from './widgets'

function RelatedListContent({ heading, label }: { heading: string; label: string }) {
  const { document, snapshot } = useRenderer()
  if (!document) return null
  const actions = document.response.controls.page.filter(action => action.type.id !== 'react.action.setup')
  return <>
    <PanelHeader title={label} titleId={heading} actions={actions.length > 0 && <ActionBar actions={actions} />} />
    {snapshot.error && <p className="ui-renderer-error" role="alert">{snapshot.error}</p>}
    <ListRenderer embedded />
  </>
}

type RelatedResult = { parent: RendererDocument; child: RendererSession | null }

function RelatedSection({ related, parent }: { related: RelatedList; parent: RendererDocument }) {
  const { runtime, session, host, translate } = useRenderer()
  const heading = useId()
  const [result, setResult] = useState<RelatedResult>()
  const [attempt, retry] = useState(0)
  const available = Boolean(host.related && host.list)

  useEffect(() => {
    if (!available) return
    const controller = new AbortController()
    let child: RendererSession | undefined
    void runtime.loadRelated(session, related, controller.signal).then(loaded => {
      if (controller.signal.aborted) { runtime.closeRelated(loaded); return }
      child = loaded
      setResult({ parent, child })
    }, () => {
      if (!controller.signal.aborted) setResult({ parent, child: null })
    })
    return () => {
      controller.abort()
      if (child) runtime.closeRelated(child)
    }
  }, [attempt, available, parent, related, runtime, session])

  const current = result?.parent === parent ? result : undefined
  const label = translate(related.label)
  return <section className="ui-renderer-related" aria-labelledby={heading}>
    {available && current?.child ? <RendererProvider session={current.child}>
      <RelatedListContent heading={heading} label={label} />
    </RendererProvider> : <>
      <PanelHeader title={label} titleId={heading} />
      {!available ? <p className="ui-panel-empty" role="status">{translate({ key: 'Related records are unavailable' })}</p>
        : !current ? <p className="ui-renderer-progress" role="status">{translate({ key: 'Loading related records…' })}</p>
        : <div className="ui-renderer-error">
          <p role="alert">{translate({ key: 'Could not load related records.' })}</p>
          <Button type="button" label={translate({ key: 'Retry' })} onClick={() => { setResult(undefined); retry(count => count + 1) }} />
        </div>}
    </>}
  </section>
}

export function DetailRenderer() {
  const { document } = useRenderer()
  if (!document) return null
  const { page } = document.schema
  if (page.kind !== 'detail') throw new Error('Detail renderer requires a detail description')

  const { content, record, related } = page.detail
  const status: WidgetDescription[] = []
  const sections = content.sections?.map(section => ({
    ...section,
    widgets: section.widgets?.filter(widget => {
      if (widget.type.id !== 'react.widget.status' || widget.data !== record) return true
      status.push(widget)
      return false
    }) ?? null,
  }))
  const controls = document.response.controls
  const recordKey = page.recordKey && rowKey(document, record, readModel(document.schema, document.response.data, record))
  const recordActions = recordKey ? controls.records.find(entry => entry.key === recordKey)?.actions ?? [] : []
  const pageActions = controls.page.filter(action => action.type.id !== 'react.action.setup')

  return <div className="ui-renderer-detail" data-renderer-kind="detail">
    <PageHeading variant="record" context={status.length > 0 && status.map(widget => <WidgetNode key={widget.id} widget={widget} />)}
      actions={pageActions.length > 0 || recordActions.length > 0 ? <>
        {pageActions.length > 0 && <ActionBar actions={pageActions} />}
        {recordKey && recordActions.length > 0 && <ActionBar actions={recordActions} invocation={{ recordKey }} />}
      </> : null} />
    <ContentRenderer content={{ ...content, sections }} />
    {related?.map(list => <RelatedSection key={list.id} related={list} parent={document} />)}
  </div>
}
