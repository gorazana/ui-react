import { Status } from '../components/Status'
import { record } from './bindings'
import { useRenderer } from './context'
import type { BooleanColumnOptions, DateColumnOptions, MoneyColumnOptions, NumberColumnOptions, StatusColumnOptions, TextColumnOptions } from './generated/wire'
import type { ColumnRenderProps } from './types'

export function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value)
  throw new Error('A concrete renderer is required for this value')
}

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/u

// Only formatting configuration is retained across pages. Number and date
// formatters have separate FIFO limits; row values never enter these caches.
const numberFormats = new Map<string, Intl.NumberFormat>()
const dateFormats = new Map<string, Intl.DateTimeFormat>()
const maxFormatsPerFamily = 64

function cachedFormat<T>(formats: Map<string, T>, key: string, create: () => T): T {
  const existing = formats.get(key)
  if (existing !== undefined) return existing
  const format = create()
  if (formats.size === maxFormatsPerFamily) formats.delete(formats.keys().next().value!)
  formats.set(key, format)
  return format
}

function formatDecimal(value: unknown, locale: string, digits: number, currency?: string): string {
  const formatter = cachedFormat(numberFormats, JSON.stringify([locale, digits, currency]), () =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits, ...(currency === undefined ? {} : { style: 'currency', currency }) }))
  if (typeof value === 'number' && Number.isFinite(value)) return formatter.format(value)
  if (typeof value !== 'string' || !decimal.test(value) || !Number.isFinite(Number(value))) throw new Error('Invalid numeric column')
  // ECMA-402 accepts decimal strings as exact inputs. The ES2020 TypeScript
  // overload omits string; preserve the wire spelling through Intl rounding.
  const format = formatter.format as (value: number | string) => string
  return format(value)
}

export function ColumnRenderer({ column, options, value, locale, timeZone }: ColumnRenderProps) {
  const { translate } = useRenderer()
  if (value === null || value === undefined) return <span>—</span>
  switch (column.type.id) {
    case 'react.column.text': {
      const text = displayValue(value)
      return (options as TextColumnOptions).truncate
        ? <span className="block max-w-[32ch] truncate" title={text}>{text}</span>
        : <span className="ui-renderer-cell-text">{text}</span>
    }
    case 'react.column.number': {
      return <span>{formatDecimal(value, locale, (options as NumberColumnOptions).fractionDigits)}</span>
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
      const kind = (options as DateColumnOptions).kind
      const date = new Date(kind === 'date' ? `${value}T12:00:00Z` : value)
      if (Number.isNaN(date.getTime())) return <span>{value}</span>
      const zone = kind === 'date' ? 'UTC' : timeZone
      const format = cachedFormat(dateFormats, JSON.stringify([locale, kind, zone]), () =>
        new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: zone, ...(kind === 'datetime' ? { timeStyle: 'short' } : {}) }))
      return <time dateTime={value}>{format.format(date)}</time>
    }
    case 'react.column.money': {
      const money = record(value)
      if (typeof money.amount !== 'string' || typeof money.currency !== 'string') throw new Error('Invalid money column')
      return <span>{formatDecimal(money.amount, locale, (options as MoneyColumnOptions).fractionDigits, money.currency)}</span>
    }
    default: throw new Error(`Unavailable column renderer: ${column.type.id}`)
  }
}
