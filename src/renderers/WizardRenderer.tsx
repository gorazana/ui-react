import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { DescriptionList } from '../components/DescriptionList'
import { EmptyState } from '../components/EmptyState'
import { FormStack } from '../components/FormLayout'
import { Wizard } from '../components/Wizard'
import { ActionBar, ActionButton, PageHeading, useActionInvoker } from './actions'
import { bindingKey, fieldAccess } from './bindings'
import { ContentRenderer } from './Content'
import { contentSections, pageFields } from './content-model'
import { useRenderer } from './context'
import { useFormState, type FormState } from './form-state'
import type { ContentDescription, FieldDescription, RendererPage, SectionDescription } from './types'

type Definition = Extract<RendererPage, { kind: 'wizard' }>['wizard']
type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

function safeReviewContent(content: ContentDescription, safe: (field: FieldDescription) => boolean): ContentDescription {
  const sections = (list: SectionDescription[] | null | undefined) => list?.map(section => ({
    ...section, fields: section.fields?.filter(safe) ?? null,
  }))
  return { ...content, sections: sections(content.sections), tabs: content.tabs?.map(tab => ({
    ...tab, sections: sections(tab.sections) ?? null,
  })) }
}

function Review({ fields, form }: { fields: FieldDescription[]; form: FormState }) {
  const { document, registry, translate } = useRenderer()
  const prefix = useId()
  if (!document) return null
  const items = fields.filter(field => fieldAccess(document, field.id).visible).map(field => {
    const label = translate(field.label)
    return { key: field.id, term: label, value: registry.render('field', field.type, {
      field, options: field.options, id: `${prefix}-${field.id}`, label, value: form.getValue(field),
      displayOnly: true, disabled: true, required: false, onChange: () => {},
    }) }
  })
  return items.length ? <DescriptionList items={items} /> : null
}

export function WizardRenderer() {
  const { document } = useRenderer()
  if (document?.schema.page.kind !== 'wizard') return null
  const context = document.response.controls.context
  const identity = JSON.stringify([document.schema.ref, context.scope, context.instance, context.generation])
  return <WizardPage key={identity} wizard={document.schema.page.wizard} fields={pageFields(document.schema)} />
}

function WizardPage({ wizard, fields }: { wizard: Definition; fields: FieldDescription[] }) {
  const { document, registry, translate } = useRenderer()
  const form = useFormState(wizard.input, fields, true)
  const invoke = useActionInvoker()
  const root = useRef<HTMLFormElement>(null)
  const [current, setCurrent] = useState(0)
  const [local, setLocal] = useState(new Map<string, string>())
  const [focusId, setFocusId] = useState<string>()
  const steps = wizard.steps ?? []
  const byStep = steps.map(step => contentSections(step.content).flatMap(section => section.fields ?? []))
  const response = document?.response
  const firstServerError = form.firstError?.id
  const serverStep = firstServerError ? byStep.findIndex(group => group.some(field => field.id === firstServerError)) : -1
  useLayoutEffect(() => {
    setLocal(new Map())
    setFocusId(firstServerError)
    if (serverStep >= 0) setCurrent(serverStep)
  }, [response, serverStep, firstServerError])

  const firstError = byStep[current]?.find(field => field.id === focusId && (local.has(field.id) || form.error(field)))
  useEffect(() => {
    if (!firstError) return
    // Wizard focuses its heading on step changes. Return focus to the invalid
    // control after that transition, including native inputs inside a group.
    const wrapper = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-ui-field]') ?? [])
      .find(node => node.dataset.uiField === firstError.id)
    const focus = wrapper?.querySelector<HTMLElement>('input:invalid:not(:disabled),select:invalid:not(:disabled),textarea:invalid:not(:disabled)') ??
      wrapper?.querySelector<HTMLElement>('input:not([type="hidden"]):not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)')
    focus?.focus()
  }, [firstError?.id, current, local, response])

  if (!document) return null
  const actions = document.response.controls.page
  const primary = actions.find(action => action.type.id === 'react.action.command' && action.placement === 'page_primary')
  const secretBindings = new Set(fields.filter(field => registry.metadata(field.type).secret)
    .flatMap(field => [field.input, field.value].flatMap(binding => binding ? [bindingKey(binding)] : [])))

  const safeForReview = (field: FieldDescription) => !registry.metadata(field.type).secret &&
    ![field.input, field.value].some(binding => binding && secretBindings.has(bindingKey(binding)))

  function changeStep(next: number) {
    if (form.busy) return
    const errors = new Map<string, string>()
    if (next > current && document) {
      const wrappers = new Map(Array.from(root.current?.querySelectorAll<HTMLElement>('[data-ui-field]') ?? [],
        node => [node.dataset.uiField, node]))
      for (const field of byStep[current]) {
        const access = fieldAccess(document, field.id)
        if (field.input?.model !== wizard.input || !access.visible || !access.writable) continue
        const value = form.getValue(field)
        if ((field.required || access.required) && (value == null || value === '' || (Array.isArray(value) && !value.length))) {
          errors.set(field.id, translate({ key: 'This field is required.' }))
          continue
        }
        const controls = wrappers.get(field.id)?.querySelectorAll<NativeControl>('input,select,textarea') ?? []
        const invalid = Array.from(controls).find(control => control.willValidate && !control.validity.valid)
        if (invalid) errors.set(field.id, invalid.validationMessage)
      }
    }
    setLocal(errors)
    setFocusId(errors.keys().next().value)
    if (!errors.size) setCurrent(next)
  }

  const contentForm: FormState = { ...form,
    error: field => local.get(field.id) ?? form.error(field),
    setValue: (field, value) => {
      form.setValue(field, value)
      if (local.has(field.id)) setLocal(previous => { const next = new Map(previous); next.delete(field.id); return next })
    },
  }
  const nextLabel = translate({ key: 'Next' })
  const last = current === steps.length - 1
  return <>
    <PageHeading actions={<ActionBar actions={actions.filter(action => action.type.id !== 'react.action.command' && action.type.id !== 'react.action.setup')} />} />
    {!steps.length ? <EmptyState compact title={translate({ key: 'No steps available' })} /> :
      <FormStack ref={root} className="ui-renderer-wizard" aria-label={translate(document.schema.page.title)} aria-busy={form.busy}
        noValidate onSubmit={event => {
          event.preventDefault()
          if (form.busy) return
          if (!last) changeStep(current + 1)
          else if (primary?.enabled) void invoke(primary, {}, form.submit)
        }}>
        <button hidden type="submit" disabled={form.busy || (last && !primary?.enabled)}>{last && primary ? translate(primary.label) : nextLabel}</button>
        <Wizard label={translate(document.schema.page.title)} headingLevel={2} current={current} busy={form.busy} onStepChange={changeStep}
          nextLabel={nextLabel} backLabel={translate({ key: 'Back' })}
          steps={steps.map((step, index) => ({
            id: step.id, label: translate(step.title), content: <>
              <ContentRenderer content={step.review ? safeReviewContent(step.content, safeForReview) : step.content} form={{ ...contentForm, firstError: index === current ? firstError : undefined }} />
              {step.review && index === current && <Review fields={byStep.slice(0, index).flat().filter(safeForReview)} form={form} />}
            </>,
          }))}
          finish={primary && <fieldset className="ui-fieldset" disabled={form.busy}>
            <ActionButton action={primary} onInvoke={form.submit} />
          </fieldset>} />
      </FormStack>}
  </>
}
export default WizardRenderer
