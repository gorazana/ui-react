import { useId } from 'react'
import { Panel, PanelHeader } from '../components/Panel'
import { Stat, StatGroup } from '../components/Stat'
import { Status } from '../components/Status'
import { RecordList } from '../components/RecordList'
import { readBinding, readModel, record } from './bindings'
import { displayValue } from './columns'
import { useRenderer } from './context'
import type { ChartOptions, ListWidgetOptions, StatOptions, StatusOptions, TimelineOptions } from './generated/wire'
import type { WidgetDescription, WidgetRenderProps } from './types'

export function WidgetNode({ widget }: { widget: WidgetDescription }) {
  const { document, registry, translate } = useRenderer()
  if (!document) return null
  return registry.render('widget', widget.type, { widget, options: widget.options,
    label: translate(widget.label), data: readModel(document.schema, document.response.data, widget.data) })
}

export function WidgetRenderer({ widget, options, data, label }: WidgetRenderProps) {
  const { document, host, translate } = useRenderer()
  const id = useId()
  if (!document) return null
  const bound = (binding: { model: string; property: string }, item?: unknown) => readBinding(document, binding,
    item === undefined ? undefined : { model: widget.data, value: item })
  const rows = () => {
    if (!Array.isArray(data)) throw new Error('Widget requires its declared collection')
    if (data.length > 1000) throw new Error('Widget data must be server bounded')
    return data
  }
  switch (widget.type.id) {
    case 'react.widget.stat': {
      const spec = options as StatOptions
      const value = bound(spec.value)
      return <StatGroup layout="tiles" label={label}><Stat label={label} value={typeof value === 'number'
        ? new Intl.NumberFormat(host.locale ?? 'en').format(value) : displayValue(value)} hint={spec.caption.key ? translate(spec.caption) : undefined} /></StatGroup>
    }
    case 'react.widget.status': {
      const spec = options as StatusOptions
      const value = displayValue(bound(spec.value))
      const status = spec.statuses.find(status => status.value === value)
      return <div className="ui-renderer-status"><span>{label}</span><Status status={value} label={status ? translate(status.label) : value} tone={status?.tone ?? 'neutral'} /></div>
    }
    case 'react.widget.list': {
      const spec = options as ListWidgetOptions
      const items = rows()
      if (items.length > spec.maxRows) throw new Error('List widget exceeds its declared row bound')
      return <Panel aria-labelledby={id}><PanelHeader title={label} titleId={id} />
        <RecordList rows={items} rowKey={(_, index) => index} variant="collection" empty={<p className="ui-panel-empty">{translate({ key: 'No records yet' })}</p>}
          renderRow={item => <><strong>{displayValue(bound(spec.title, item))}</strong>
            {spec.description && <p className="ui-help">{displayValue(bound(spec.description, item))}</p>}</>} />
      </Panel>
    }
    case 'react.widget.timeline': {
      const spec = options as TimelineOptions
      return <Panel aria-labelledby={id}><PanelHeader title={label} titleId={id} />
        <RecordList rows={rows()} rowKey={(_, index) => index} ordered className="ui-renderer-timeline"
          empty={<p className="ui-panel-empty">{translate({ key: 'No activity yet' })}</p>}
          renderRow={item => {
            const time = displayValue(bound(spec.occurredAt, item))
            const date = new Date(time)
            return <><strong>{displayValue(bound(spec.title, item))}</strong>
              <time dateTime={time}>{Number.isNaN(date.getTime()) ? time : new Intl.DateTimeFormat(host.locale ?? 'en', { dateStyle: 'medium', timeStyle: 'short', timeZone: host.timeZone ?? 'UTC' }).format(date)}</time>
              {spec.description && <p>{displayValue(bound(spec.description, item))}</p>}</>
          }} />
      </Panel>
    }
    case 'react.widget.chart': {
      const spec = options as ChartOptions
      const items = rows()
      if (items.length > spec.maxPoints) throw new Error('Chart exceeds its declared point bound')
      const points = items.map(item => {
        const value = bound(spec.value, item)
        if (typeof value !== 'number' || !Number.isSafeInteger(value)) throw new Error('Chart values must be safe integers')
        return { label: displayValue(bound(spec.label, item)), value }
      })
      const max = Math.max(1, ...points.map(point => point.value)), min = Math.min(0, ...points.map(point => point.value))
      const height = 140, width = 540, unit = width / Math.max(1, points.length)
      const y = (value: number) => 12 + (max - value) / (max - min) * height
      const xy = points.map((point, index) => [30 + unit * (index + .5), y(point.value)])
      return <Panel aria-labelledby={id}><PanelHeader title={label} titleId={id} />
        {!points.length ? <p className="ui-panel-empty">{translate({ key: 'No chart data yet' })}</p> : <>
          <svg className="ui-renderer-chart" viewBox="0 0 600 160" role="img" aria-labelledby={`${id}-chart-title ${id}-chart-description`}>
            <title id={`${id}-chart-title`}>{label}</title><desc id={`${id}-chart-description`}>{translate({ key: 'Values are available in the data table below.' })}</desc>
            <line x1="30" x2="570" y1={y(0)} y2={y(0)} className="ui-renderer-chart-axis" />
            {spec.kind === 'line' ? <polyline points={xy.map(pair => pair.join(',')).join(' ')} className="ui-renderer-chart-line" />
              : points.map((point, index) => <rect key={index} x={30 + unit * index + unit * .15} y={Math.min(y(point.value), y(0))}
                width={unit * .7} height={Math.max(1, Math.abs(y(point.value) - y(0)))} rx="2" />)}
          </svg>
          <ol className="ui-renderer-chart-labels" aria-label={translate({ key: 'Categories in chart order' })}>
            {points.map((point, index) => index % Math.ceil(points.length / 6) === 0
              ? <li key={index} value={index + 1}>{point.label}</li> : null)}
          </ol>
          <details className="ui-renderer-chart-data"><summary>{translate({ key: 'View chart data' })}</summary>
            <table className="ui-data-table"><caption>{label}</caption><thead><tr><th scope="col">{translate({ key: 'Label' })}</th><th scope="col">{translate({ key: 'Value' })}</th></tr></thead>
              <tbody>{points.map((point, index) => <tr key={index}><th scope="row">{point.label}</th><td>{new Intl.NumberFormat(host.locale ?? 'en').format(point.value)}</td></tr>)}</tbody></table>
          </details>
        </>}
      </Panel>
    }
    default: throw new Error(`Unavailable widget renderer: ${widget.type.id}`)
  }
}
