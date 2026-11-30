import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RegisterFilters } from './RegisterFilters'
import type { RegisterView } from '../../types/generated'

describe('RegisterFilters', () => {
  it('keeps the visible active-filter count in its accessible name, excluding sort options', () => {
    const view: RegisterView = {
      columns: [{ key: 'name', label: 'Member', kind: 'text', options: [] }],
      sort: 'name', desc: false,
      params: { r_name: 'Nora', r_sort: 'name', r_desc: '1' },
    }
    const { container, rerender } = render(<RegisterFilters view={view} form="members" />)
    const trigger = container.querySelector('summary')!
    expect(within(trigger).getByText('1')).toBeVisible()
    expect(trigger).toHaveAccessibleName('Column filters 1')

    rerender(<RegisterFilters view={{ ...view, params: { r_sort: 'name' } }} form="members" />)
    expect(trigger).toHaveAccessibleName('Column filters')
    expect(within(trigger).queryByText('1')).not.toBeInTheDocument()
  })
})
