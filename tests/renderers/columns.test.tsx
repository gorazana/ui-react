import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RendererProvider } from '../../src/renderers/context'
import { createReactRegistry } from '../../src/renderers/default-registry'
import * as wire from '../../src/renderers/generated/wire'
import { RendererRuntime } from '../../src/renderers/runtime'
import fixtures from './generated/fixtures.json'

function cell(id: string, value: unknown, options: unknown, locale = 'en-US') {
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
  const column = page.list.columns?.find(item => item.id === id)
  if (!column) throw new Error('Missing generated column ' + id)
  return render(<RendererProvider session={session}>{registry.render('column', column.type, {
    column, options, value, locale, timeZone: 'UTC', label: column.label.key,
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
