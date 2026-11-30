import { Status } from '../components/Status'
import { record } from './bindings'
import { useRenderer } from './context'
import type { BooleanColumnOptions, DateColumnOptions, MoneyColumnOptions, NumberColumnOptions, StatusColumnOptions } from './generated/wire'
import type { ColumnRenderProps } from './types'

export function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value)
  throw new Error('A concrete renderer is required for this value')
}

export function ColumnRenderer({ column, options, value, locale, timeZone }: ColumnRenderProps) {
  const { translate } = useRenderer()
  if (value === null || value === undefined) return <span>—</span>
  switch (column.type.id) {
    case 'react.column.text': return <span className="ui-renderer-cell-text">{displayValue(value)}</span>
    case 'react.column.number': {
      const number = Number(value)
      if (!Number.isFinite(number)) throw new Error('Invalid numeric column')
      return <span>{new Intl.NumberFormat(locale, { maximumFractionDigits: (options as NumberColumnOptions).fractionDigits }).format(number)}</span>
    }
    case 'react.column.boolean': {
      const option = options as BooleanColumnOptions
      if (typeof value !== 'boolean') throw new Error('Invalid boolean column')
      return <span>{translate(value ? option.trueLabel : option.falseLabel)}</span>
    }
    case 'react.column.status': {
      const status = (options as StatusColumnOptions).statuses.find(status => status.value === value)
      return <Status status={String(value)} label={status ? translate(status.label) : String(value)} tone={status?.tone ?? 'neutral'} />
    }
    case 'react.column.date': {
      if (typeof value !== 'string') throw new Error('Invalid date column')
      const date = new Date((options as DateColumnOptions).kind === 'date' ? `${value}T12:00:00Z` : value)
      if (Number.isNaN(date.getTime())) return <span>{value}</span>
      return <time dateTime={value}>{new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: (options as DateColumnOptions).kind === 'date' ? 'UTC' : timeZone,
        ...((options as DateColumnOptions).kind === 'datetime' ? { timeStyle: 'short' as const } : {}) }).format(date)}</time>
    }
    case 'react.column.money': {
      const money = record(value)
      if (typeof money.amount !== 'string' || typeof money.currency !== 'string' || !Number.isFinite(Number(money.amount))) throw new Error('Invalid money column')
      return <span>{new Intl.NumberFormat(locale, { style: 'currency', currency: money.currency, maximumFractionDigits: (options as MoneyColumnOptions).fractionDigits }).format(Number(money.amount))}</span>
    }
    default: throw new Error(`Unavailable column renderer: ${column.type.id}`)
  }
}
