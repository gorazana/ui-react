import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Checkbox } from '../components/Checkbox'
import { FormRenderer as CustomFields } from '../components/CustomFields/FormRenderer'
import { DateTimeField } from '../components/DateTimeField'
import { DescriptionList } from '../components/DescriptionList'
import { Field, PasswordField } from '../components/Field'
import { FileInput } from '../components/FileInput'
import { RegionalInputs } from '../components/RegionalFields/RegionalFields'
import { ManagedChoice } from '../components/SearchPicker'
import { Select } from '../components/Select'
import { Textarea } from '../components/Textarea'
import { t } from '../lib/messages'
import type { RequestTicket } from '../lib/ui/transport'
import { fieldAccess } from './bindings'
import { useRenderer } from './context'
import * as W from './generated/wire'
import type { FieldRenderProps } from './types'

const stringValue = (value: unknown) => typeof value === 'string' ? value : ''
const emptyRegional: W.RegionalValue = { language: '', time_zone: '', number_format: '', date_format: '', week_start: '0' }
type Translate = (message: W.Message) => string
function choices(items: W.Choice[] | null, translate: Translate) {
  return (items ?? []).map(item => ({ value: item.value, label: translate(item.label) }))
}

function Group({ props, children }: { props: FieldRenderProps; children: ReactNode }) {
  return <fieldset className="ui-fieldset" id={props.id} disabled={props.disabled}
    aria-describedby={props.error ? `${props.id}-error` : undefined} aria-invalid={props.error ? true : undefined}>
    <legend className="ui-label">{props.label}{props.required && ` (${t('core.fields_required')})`}</legend>
    {children}
    {props.error && <p id={`${props.id}-error`} className="ui-error">{props.error}</p>}
  </fieldset>
}

function SecretField({ props, options }: { props: FieldRenderProps; options: W.SecretOptions }) {
  const [revealed, setRevealed] = useState(false)
  const { translate } = useRenderer()
  return <PasswordField id={props.id} name={props.field.input!.property} label={props.label}
    value={stringValue(props.value)} onChange={event => props.onChange(event.target.value)} disabled={props.disabled}
    required={props.required} error={props.error} revealed={revealed}
    autoComplete={options.purpose === 'current_password' ? 'current-password' : options.purpose === 'new_password' ? 'new-password' : 'off'}
    revealLabel={translate({ key: revealed ? 'Hide value' : 'Show value' })} onReveal={() => setRevealed(!revealed)} />
}

function UploadField({ props, options }: { props: FieldRenderProps; options: W.FileOptions }) {
  const { host, runtime, session, translate } = useRenderer()
  const pending = useRef<RequestTicket | undefined>(undefined)
  const notify = useRef(props.onUploadBusy)
  notify.current = props.onUploadBusy
  const [issue, setIssue] = useState('')
  const [uploading, setUploading] = useState(false)
  const [pick, setPick] = useState(0)
  useLayoutEffect(() => {
    return () => {
      const ticket = pending.current
      pending.current = undefined
      if (ticket) runtime.transport.cancel(ticket)
      notify.current?.(false)
    }
  }, [runtime, session, props.disabled])
  const upload = async (files: File[]) => {
    const current = session.getSnapshot().document
    if (!current || !host.upload || !files.length || pending.current || props.disabled) return
    const access = fieldAccess(current, props.field.id)
    if (!access.visible || !access.writable) return
    setIssue('')
    const ticket = runtime.transport.begin(session.instance)
    pending.current = ticket
    notify.current?.(true)
    setUploading(true)
    const finish = () => {
      if (pending.current !== ticket) return
      pending.current = undefined
      notify.current?.(false)
      setUploading(false)
      setPick(count => count + 1)
    }
    ticket.signal.addEventListener('abort', finish, { once: true })
    try {
      const result = await host.upload(files, props.field, current, ticket)
      const next = session.getSnapshot().document
      if (pending.current !== ticket || ticket.signal.aborted || !next || next.schema.ref.id !== current.schema.ref.id) return
      const latest = fieldAccess(next, props.field.id)
      if (!latest.visible || !latest.writable) return
      if (options.multiple) {
        if (!Array.isArray(result) || result.length !== files.length) throw new Error('Incomplete upload')
        props.onChange(result.map(file => W.decodeFileValue(JSON.stringify(file))))
      } else props.onChange(W.decodeFileValue(JSON.stringify(result)))
    } catch {
      if (!ticket.signal.aborted && pending.current === ticket) setIssue(translate({ key: 'Upload failed. Choose the file again.' }))
    } finally {
      ticket.signal.removeEventListener('abort', finish)
      runtime.transport.finish(ticket)
      finish()
    }
  }
  const existing = (Array.isArray(props.value) ? props.value : props.value ? [props.value] : []) as W.FileValue[]
  return <div>
    <FileInput key={pick} id={props.id} name={props.field.input!.property} label={props.label}
      required={props.required && !existing.length} multiple={options.multiple} disabled={props.disabled || uploading || !host.upload}
      onFiles={files => void upload(files)} accept={options.accept === 'pdf' ? 'application/pdf' : options.accept === 'image' ? 'image/*' : undefined}
      help={!host.upload ? translate({ key: 'File uploads are unavailable.' }) : existing.map(file => file.name).join(', ') || undefined}
      error={props.error || issue} />
    {uploading && <p role="status" className="ui-help">{translate({ key: 'Uploading…' })}</p>}
    {!props.disabled && existing.length > 0 &&
      <Button type="button" size="small" emphasis="ghost" disabled={uploading}
        label={translate({ key: 'Remove attachment' })} onClick={() => props.onChange(options.multiple ? [] : null)} />}
  </div>
}

function CustomControl({ props, options }: { props: FieldRenderProps; options: W.CustomOptions }) {
  const { translate } = useRenderer()
  const fields = options.fields.map(field => ({
    key: field.key, type: field.kind, label: translate(field.label), required: field.required,
    max_length: field.maximum, choices: choices(field.choices, translate),
  }))
  const sections = (options.sections ?? []).map(section => ({ key: section.key, title: translate(section.title), fields: section.fields }))
  const assigned = new Set(sections.flatMap(section => section.fields))
  const rest = fields.filter(field => !assigned.has(field.key)).map(field => field.key)
  if (rest.length) sections.push({ key: '-remaining', title: props.label, fields: rest })
  const answers = (props.value as W.CustomValue | undefined)?.answers ?? []
  return <Group props={props}><CustomFields form={{ version: 1, fields, sections }}
    idPrefix={props.id} values={Object.fromEntries(answers.map(answer => [answer.key, answer.value]))}
    disabled={props.disabled} onChange={updated => props.onChange({ answers: fields.filter(field => Object.prototype.hasOwnProperty.call(updated, field.key))
      .map(field => ({ key: field.key, value: updated[field.key] })) } satisfies W.CustomValue)} /></Group>
}

const regionalLabels: Record<keyof W.RegionalValue, string> = {
  language: 'core.region_language', time_zone: 'core.region_time_zone', date_format: 'core.region_date_format',
  number_format: 'core.region_number_format', week_start: 'core.region_week_start',
}

function display(field: W.Field, value: unknown, translate: Translate, locale: string): ReactNode {
  if (W.isFieldReactFieldSecretV1(field) || value == null || value === '') return t('core.not_set')
  if (W.isFieldReactFieldBooleanV1(field)) return t(value ? 'core.fields_yes' : 'core.fields_no')
  if (W.isFieldReactFieldChoiceV1(field) || W.isFieldReactFieldReferenceV1(field) || W.isFieldReactFieldMultichoiceV1(field)) {
    const labels = choices(field.options.choices, translate)
    return (Array.isArray(value) ? value : [value]).map(key => labels.find(option => option.value === key)?.label ?? String(key)).join(', ') || t('core.not_set')
  }
  if (W.isFieldReactFieldFileV1(field) || W.isFieldReactFieldMultifileV1(field)) {
    return ((Array.isArray(value) ? value : [value]) as W.FileValue[]).map(file => file.name).join(', ') || t('core.not_set')
  }
  if (W.isFieldReactFieldDocumentV1(field)) return (value as W.DocumentValue).text
  if (W.isFieldReactFieldMoneyV1(field)) {
    const money = value as W.Money
    // Retain exact wire decimals even beyond the range of an IEEE double.
    return `${money.amount} ${money.currency}`
  }
  if (W.isFieldReactFieldNumberV1(field) && typeof value === 'number') return new Intl.NumberFormat(locale).format(value)
  if (W.isFieldReactFieldRegionalV1(field)) {
    const region = value as W.RegionalValue
    return <DescriptionList items={(Object.keys(regionalLabels) as (keyof W.RegionalValue)[]).map(key =>
      ({ key, term: t(regionalLabels[key]), value: region[key] || t('core.region_automatic') }))} />
  }
  if (W.isFieldReactFieldCustomV1(field)) {
    const answers = (value as W.CustomValue).answers ?? []
    return <DescriptionList items={field.options.fields.map(def => {
      const answer = answers.find(item => item.key === def.key)?.value
      const choice = def.choices?.find(item => item.value === answer)
      return { key: def.key, term: translate(def.label), value: choice ? translate(choice.label) : answer }
    })} />
  }
  return stringValue(value)
}

export function FieldRenderer(props: FieldRenderProps) {
  const { host, translate } = useRenderer()
  // Registry has selected this built-in and strictly decoded its concrete options.
  // The generated guards narrow the coupled type reference/options discriminant.
  const field = { ...props.field, options: props.options } as W.Field
  const { id, label, error, disabled, required, value, onChange } = props
  if (props.displayOnly) return <>{display(field, value, translate, host.locale ?? 'en')}</>
  const common = { id, name: field.input?.property ?? field.id, label, error, disabled, required }
  if (W.isFieldReactFieldTextV1(field)) {
    const { multiline, purpose, maximum } = field.options
    if (multiline) return <Textarea {...common} value={stringValue(value)} maxLength={maximum} onChange={event => onChange(event.target.value)} />
    return <Field {...common} value={stringValue(value)} type={{ plain: 'text', email: 'email', phone: 'tel', url: 'url' }[purpose]}
      maxLength={maximum} onChange={event => onChange(event.target.value)} />
  }
  if (W.isFieldReactFieldSecretV1(field)) return <SecretField props={props} options={field.options} />
  if (W.isFieldReactFieldNumberV1(field)) {
    const { integer, minimum, maximum, fractionDigits } = field.options
    return <Field {...common} type="number" min={minimum ?? undefined} max={maximum ?? undefined} step={10 ** -fractionDigits}
      value={typeof value === 'number' ? value : stringValue(value)}
      onChange={event => onChange(integer ? (event.target.value === '' ? undefined : event.target.valueAsNumber) : event.target.value)} />
  }
  if (W.isFieldReactFieldBooleanV1(field)) return <div className="ui-form-field">
    <Checkbox id={id} name={common.name} label={label} required={required} disabled={disabled}
      role={field.options.presentation === 'switch' ? 'switch' : undefined} checked={value === true}
      onChange={event => onChange(event.target.checked)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} />
    {error && <p id={`${id}-error`} className="ui-error">{error}</p>}
  </div>
  if (W.isFieldReactFieldMultichoiceV1(field)) {
    const selected: string[] = Array.isArray(value) ? value : []
    return <Group props={props}>{choices(field.options.choices, translate).map(choice =>
      <Checkbox key={choice.value} name={common.name} label={choice.label} checked={selected.includes(choice.value)}
        disabled={disabled} onChange={event => onChange(event.target.checked ? [...selected, choice.value] : selected.filter(key => key !== choice.value))} />)}</Group>
  }
  if (W.isFieldReactFieldChoiceV1(field) || W.isFieldReactFieldReferenceV1(field)) {
    const items = choices(field.options.choices, translate)
    if (W.isFieldReactFieldReferenceV1(field) && field.options.searchable) return <ManagedChoice {...common} value={stringValue(value)} options={items} onChange={onChange} />
    return <Select {...common} value={stringValue(value)} options={[{ value: '', label: t('core.fields_choose') }, ...items]}
      onChange={event => onChange(event.target.value)} />
  }
  if (W.isFieldReactFieldDateV1(field)) return <DateTimeField {...common} kind={field.options.kind} value={stringValue(value)} onChange={event => onChange(event.target.value)} />
  if (W.isFieldReactFieldMoneyV1(field)) {
    const currency = (value as W.Money | undefined)?.currency || field.options.currency
    return <Field {...common} type="number" step={10 ** -field.options.fractionDigits} help={currency}
      value={(value as W.Money | undefined)?.amount ?? ''} onChange={event => onChange({ amount: event.target.value, currency } satisfies W.Money)} />
  }
  if (W.isFieldReactFieldFileV1(field) || W.isFieldReactFieldMultifileV1(field)) return <UploadField props={props} options={field.options} />
  if (W.isFieldReactFieldDocumentV1(field)) return <Textarea {...common} value={(value as W.DocumentValue | undefined)?.text ?? ''}
    maxLength={field.options.maximum} onChange={event => onChange({ text: event.target.value } satisfies W.DocumentValue)} />
  if (W.isFieldReactFieldRegionalV1(field)) {
    const current = (value ?? emptyRegional) as W.RegionalValue
    const locale = host.locale ?? 'en'
    return <Group props={props}><RegionalInputs preferences={{ locale, locales: [...new Set([...(host.locales ?? [locale]), current.language, current.number_format].filter(Boolean))],
      timeZone: host.timeZone ?? 'UTC', numberFormat: locale, dateFormat: 'medium' }} values={current} idPrefix={id}
      automatic={field.options.automatic} required={required && !field.options.automatic}
      onChange={event => onChange({ ...current, [event.target.name]: event.target.value })} /></Group>
  }
  if (W.isFieldReactFieldCustomV1(field)) return <CustomControl props={props} options={field.options} />
  throw new Error('Unsupported built-in field type')
}
