import { Field } from '../components/Field'
import { Select } from '../components/Select'
import { DateTimeField } from '../components/DateTimeField'
import { useRenderer } from './context'
import type { BooleanFilterOptions, ChoiceFilterOptions, DateFilterOptions, TextFilterOptions } from './generated/wire'
import type { FilterRenderProps } from './types'

export function FilterRenderer({ filter, options, value, label, id, onChange }: FilterRenderProps) {
  const { translate } = useRenderer()
  const common = { id, name: filter.id, label, value, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange(event.target.value) }
  switch (filter.type.id) {
    case 'react.filter.text': return <Field {...common} maxLength={(options as TextFilterOptions).maximum} />
    case 'react.filter.date': return <DateTimeField {...common} kind={(options as DateFilterOptions).kind} />
    case 'react.filter.choice': return <Select {...common} options={[
      { value: '', label: translate({ key: 'All' }) },
      ...(options as ChoiceFilterOptions).choices.map(choice => ({ value: choice.value, label: translate(choice.label) })),
    ]} />
    case 'react.filter.boolean': return <Select {...common} options={[
      { value: '', label: translate({ key: 'All' }) },
      { value: 'true', label: translate((options as BooleanFilterOptions).trueLabel) },
      { value: 'false', label: translate((options as BooleanFilterOptions).falseLabel) },
    ]} />
    default: throw new Error(`Unavailable filter renderer: ${filter.type.id}`)
  }
}
