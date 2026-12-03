import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime } from '../../src/renderers/runtime'
import fixtures from './generated/fixtures.json'

const fixture = fixtures.list
const registry = createReactRegistry()
const runtime = new RendererRuntime(registry, {
  decodeSchema: wire.decodePageSchema, decodeResponse: wire.decodeFixtureListResponse,
  loadSchema: async () => ({ pageID: fixture.schema.page.id, raw: JSON.stringify(fixture.schema) }),
  resolveRoute: () => ({ url: '/records', method: 'get' }), execute: async () => ({ kind: 'navigation' }),
})
const session = runtime.acceptDocument({ pageID: fixture.schema.page.id,
  schema: JSON.stringify(fixture.schema), response: JSON.stringify(fixture.response) })
const page = session.schema.page
if (page.kind !== 'list') throw new Error('Expected list fixture')
const columns = page.list.columns

function cell(id: string, value: unknown, options: unknown, locale = 'en-US', timeZone = 'UTC') {
  const column = columns?.find(item => item.id === id)
  if (!column) throw new Error('Missing generated column ' + id)
  return render(<RendererProvider session={session}>{registry.render('column', column.type, {
    column, options, value, locale, timeZone, label: column.label.key,
  })}</RendererProvider>)
}

describe('generated column renderers', () => {
  it.each([
    ['9007199254740993.01', 2, 'en-US', '9,007,199,254,740,993.01'],
    ['-9007199254740993.1295', 3, 'de-DE', '-9.007.199.254.740.993,13'],
    ['999999999999999999999.9995', 3, 'en-US', '1,000,000,000,000,000,000,000'],
    [-42, 0, 'en-US', '-42'],
  ] as const)('formats exact number %s with the declared precision', (value, fractionDigits, locale, expected) => {
    expect(cell('count', value, { fractionDigits }, locale).container.textContent).toBe(expected)
  })

  it.each([
    ['9007199254740993.01', 'USD', 2, 'en-US', '$9,007,199,254,740,993.01'],
    ['-9007199254740993.120045', 'EUR', 5, 'de-DE', '-9.007.199.254.740.993,12005\u00a0€'],
    ['9007199254740993.34567', 'JPY', 4, 'en-US', '¥9,007,199,254,740,993.3457'],
    ['9007199254740993.4', 'USD', 0, 'en-US', '$9,007,199,254,740,993'],
  ] as const)('formats %s %s without binary or currency-default rounding', (amount, currency, fractionDigits, locale, expected) => {
    expect(cell('amount', { amount, currency }, { fractionDigits }, locale).container.textContent).toBe(expected)
  })

  it('reuses numeric formatters without mixing group, precision, currency or locale settings', () => {
    const spy = vi.spyOn(Intl, 'NumberFormat')
    try {
      const money = (currency: string, digits: number, locale: string) =>
        cell('amount', { amount: '9007199254740993.019', currency }, { fractionDigits: digits }, locale).container.textContent
      const english = 'en-US-x-numeric'
      expect(money('USD', 2, english)).toBe('$9,007,199,254,740,993.02')
      expect(money('USD', 2, english)).toBe('$9,007,199,254,740,993.02')
      expect(money('USD', 3, english)).toBe('$9,007,199,254,740,993.019')
      expect(money('EUR', 2, english)).toBe('€9,007,199,254,740,993.02')
      expect(money('EUR', 2, 'de-DE-x-numeric')).toBe('9.007.199.254.740.993,02 €')
      expect(cell('count', 1200, { fractionDigits: 2 }, english).container.textContent).toBe('1,200')
      expect(spy).toHaveBeenCalledTimes(5)
    } finally { spy.mockRestore() }
  })

  it('caches local dates and datetimes by locale, kind and effective time zone', () => {
    const spy = vi.spyOn(Intl, 'DateTimeFormat')
    try {
      const datetime = (locale: string, zone: string) =>
        cell('date', '2026-11-30T01:24:00Z', { kind: 'datetime' }, locale, zone).container.textContent
      const english = 'en-US-x-date'
      expect(datetime(english, 'UTC')).toBe('Nov 30, 2026, 1:24 AM')
      expect(datetime(english, 'UTC')).toBe('Nov 30, 2026, 1:24 AM')
      expect(datetime(english, 'America/Los_Angeles')).toBe('Nov 29, 2026, 5:24 PM')
      expect(datetime('de-DE-x-date', 'UTC')).toBe('30.11.2026, 01:24')
      expect(cell('date', '2026-11-30', { kind: 'date' }, english, 'America/Los_Angeles').container.textContent).toBe('Nov 30, 2026')
      expect(cell('date', '2026-11-30', { kind: 'date' }, english, 'UTC').container.textContent).toBe('Nov 30, 2026')
      expect(spy).toHaveBeenCalledTimes(4)
    } finally { spy.mockRestore() }
  })

  it('evicts old formatter configurations when the numeric cache reaches its limit', () => {
    const spy = vi.spyOn(Intl, 'NumberFormat')
    const show = (index: number) => cell('count', index, { fractionDigits: 0 }, `en-x-bound-${index}`).unmount()
    try {
      for (let index = 0; index < 65; index++) show(index)
      show(64)
      expect(spy).toHaveBeenCalledTimes(65)
      show(0)
      expect(spy).toHaveBeenCalledTimes(66)
    } finally { spy.mockRestore() }
  })

  it('clips only opted-in text and keeps its full value accessible', () => {
    const description = 'Northern district employment, training and regional services'
    const first = cell('name', description, { truncate: true })
    expect(screen.getByText(description)).toHaveClass('truncate')
    expect(screen.getByText(description)).toHaveAttribute('title', description)
    first.unmount()
    cell('email', description, { truncate: false })
    expect(screen.getByText(description)).not.toHaveClass('truncate')
    expect(screen.getByText(description)).not.toHaveAttribute('title')
  })
})
