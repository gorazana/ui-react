import { render,screen,within,fireEvent } from '@testing-library/react'
import { describe,it,expect,vi } from 'vitest'
import { EditableDataTable } from './EditableDataTable'
import { Textarea } from '../Textarea'
describe('EditableDataTable',()=>{
  it('keeps named scroll group, tbody groups and row-header semantics',()=>{
    render(<><h2 id="matrix-title">Preferences</h2><EditableDataTable caption="Preferences" labelledby="matrix-title" keyboardScroll
      columns={[{key:'name',label:'Notice',rowHeader:true,render:r=>r.name},{key:'email',label:'Email',compact:true,render:r=>r.value}]}
      groups={[{key:'security',label:'Security',rows:[{id:1,name:'Password change',value:'On'}]}]} rowKey={r=>r.id}/></>)
    const group=screen.getByRole('group',{name:'Preferences'})
    expect(group).toHaveAttribute('tabindex','0')
    const table=within(group).getByRole('table',{name:'Preferences'})
    expect(within(table).getByRole('rowheader',{name:'Security'})).toHaveAttribute('scope','rowgroup')
    expect(within(table).getByRole('rowheader',{name:'Password change'})).toBeVisible()
  })
  it('associates each data cell with its column, group and row using instance-unique headers',()=>{
    const columns = [
      {key:'name',label:'Member',rowHeader:true,render:(r:{id:string,name:string,status:string})=>r.name},
      {key:'status',label:'Status',render:(r:{id:string,name:string,status:string})=>r.status},
    ]
    const groups = [
      {key:'operations',label:'Operations',rows:[{id:'nora',name:'Nora',status:'Active'}]},
      {key:'design',label:'Design',rows:[{id:'ravi',name:'Ravi',status:'Pending'}]},
    ]
    render(<><EditableDataTable caption="First register" columns={columns} groups={groups} rowKey={r=>r.id}/><EditableDataTable caption="Second register" columns={columns} groups={groups} rowKey={r=>r.id}/></>)
    const ids = Array.from(document.querySelectorAll('table [id]')).map(node=>node.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    for (const table of screen.getAllByRole('table')) {
      for (const [index, body] of Array.from(table.querySelectorAll('tbody')).entries()) {
        const group = groups[index]!
        const cell = body.querySelector('td')!
        const references = (cell.getAttribute('headers')??'').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id))
        expect(references).toHaveLength(3)
        expect(references.map(header=>header?.textContent)).toEqual(['Status',group.label,group.rows[0]!.name])
        expect(references.every(header=>header?.tagName==='TH' && table.contains(header))).toBe(true)
        const rowHeader = body.querySelector('th[scope="row"]')!
        expect(rowHeader.getAttribute('headers')?.split(/\s+/).map(id=>document.getElementById(id)?.textContent)).toEqual(['Member',group.label])
      }
    }
  })
  it('preserves absolute indices, row state, and interactive cell errors',()=>{
    const change=vi.fn()
    render(<EditableDataTable variant="editor" caption="Wording" rowCount={60} firstRow={26} rowKey={r=>r.id}
      groups={[{key:'page',rows:[{id:'title',name:'Title'}]}]} rowAttributes={()=>({'data-edited':'true'})}
      columns={[{key:'name',label:'Base',rowHeader:true,render:r=>r.name},{key:'draft',label:'Draft',render:r=><Textarea compact id={r.id} name={r.id} label={r.name} error="Check wording" onChange={change}/>}]} />)
    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount','61')
    const row=screen.getAllByRole('row')[1]
    expect(row).toHaveAttribute('aria-rowindex','27')
    expect(row).toHaveAttribute('data-edited','true')
    const input=screen.getByRole('textbox',{name:'Title'})
    expect(input).toHaveAccessibleDescription('Check wording')
    fireEvent.change(input,{target:{value:'New title'}})
    expect(change).toHaveBeenCalledOnce()
  })
})
