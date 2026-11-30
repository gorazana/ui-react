import { fireEvent,render,screen,within } from '@testing-library/react'
import { describe,expect,it,vi } from 'vitest'
import { FilterMenu } from './FilterMenu'
import { Field } from '../Field'
describe('FilterMenu',()=>{
  it('submits grouped controls through the owning query form',()=>{
    const submit=vi.fn()
    render(<><form id="filters" onSubmit={e=>{e.preventDefault();submit(Object.fromEntries(new FormData(e.currentTarget)))}}/>
      <FilterMenu label="Column filters" form="filters" applyLabel="Apply"><Field id="from" name="from" form="filters" label="From" type="date" defaultValue="2026-11-01"/></FilterMenu></>)
    fireEvent.click(screen.getByLabelText('Column filters'))
    fireEvent.click(screen.getByRole('button',{name:'Apply',hidden:true}))
    expect(submit).toHaveBeenCalledWith({from:'2026-11-01'})
  })

  it.each([false, true])('keeps the visible count in the localized trigger name (showLabel=%s)', showLabel => {
    const props = { label: 'Filtres de colonne', countLabel: 'Filtres actifs', showLabel }
    const { container, rerender } = render(<FilterMenu {...props} count={2}><p>Choisissez les critères.</p></FilterMenu>)
    const trigger = container.querySelector('summary')!
    expect(within(trigger).getByText('2')).toBeVisible()
    expect(trigger).toHaveAccessibleName(expect.stringContaining('Filtres de colonne'))
    expect(trigger).toHaveAccessibleName(expect.stringContaining('Filtres actifs'))
    expect(trigger).toHaveAccessibleName(expect.stringContaining('2'))

    rerender(<FilterMenu {...props} count={0}><p>Choisissez les critères.</p></FilterMenu>)
    expect(trigger).toHaveAccessibleName('Filtres de colonne')
    expect(within(trigger).queryByText('2')).not.toBeInTheDocument()
    expect(within(trigger).queryByText('Filtres actifs')).not.toBeInTheDocument()
  })
})
