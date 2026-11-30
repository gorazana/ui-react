import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { DescriptionList, type DescriptionItem } from '../components/DescriptionList'
import { Panel, PanelHeader } from '../components/Panel'
import { PanelTabs } from '../components/Tabs'
import { fieldAccess, readBinding } from './bindings'
import { useRenderer } from './context'
import type { FormState } from './form-state'
import type { ContentDescription, FieldDescription, SectionDescription } from './types'
import { WidgetNode } from './widgets'

function InputNode({ field, form, active }: { field: FieldDescription; form: FormState; active: boolean }) {
  const { document, registry, translate } = useRenderer()
  const id = useId()
  const wrapper = useRef<HTMLDivElement>(null)
  const access = document && fieldAccess(document, field.id)
  const invalid = active && form.firstError?.id === field.id
  const errors = document?.response.fieldErrors
  useLayoutEffect(() => {
    if (!invalid || !wrapper.current) return
    const container = wrapper.current
    const focus = () => {
      const element = container.querySelector<HTMLElement>('input:not([type="hidden"]):not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)')
      if (!element) return false
      element.focus()
      return true
    }
    if (focus()) return
    // Lazy plugin controls can mount after the panel has been selected.
    const observer = new MutationObserver(() => { if (focus()) observer.disconnect() })
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] })
    return () => observer.disconnect()
  }, [invalid, errors])
  if (!access?.visible) return null
  const secretGeneration = registry.metadata(field.type).secret ? document!.response.controls.context.request : 0
  return <div ref={wrapper} data-ui-field={field.id} key={`${form.epoch}:${access.writable}:${secretGeneration}`}>
    {registry.render('field', field.type, { field, options: field.options, label: translate(field.label), id,
      value: form.getValue(field), error: form.error(field), required: field.required || access.required,
      disabled: !access.writable || form.submitting, onChange: value => form.setValue(field, value),
      onUploadBusy: busy => form.setUploadBusy(field.id, busy) })}
  </div>
}

export function SectionRenderer({ section, form, active = true }: {
  section: SectionDescription; form?: FormState; active?: boolean
}) {
  const { document, registry, translate } = useRenderer()
  const id = useId()
  if (!document) return null
  const fields = (section.fields ?? []).filter(field => fieldAccess(document, field.id).visible)
  const widgets = section.widgets ?? []
  if (!fields.length && !widgets.length) return null
  const nodes: ReactNode[] = []
  let descriptions: DescriptionItem[] = []
  const flushDescriptions = () => {
    if (descriptions.length) nodes.push(<DescriptionList key={descriptions[0].key} items={descriptions} />)
    descriptions = []
  }
  for (const field of fields) {
    if (form && field.input?.model === form.inputModel) {
      flushDescriptions()
      nodes.push(<InputNode key={field.id} field={field} form={form} active={active} />)
      continue
    }
    const secret = registry.metadata(field.type).secret
    const binding = field.value ?? field.input
    const label = translate(field.label)
    descriptions.push({ key: field.id, term: label, value: secret || !binding ? undefined :
      registry.render('field', field.type, { field, options: field.options, id: `${id}-${field.id}`,
        label, value: readBinding(document, binding), displayOnly: true, disabled: true, required: false, onChange: () => {} }) })
  }
  flushDescriptions()
  return <Panel aria-labelledby={id} className="ui-record-section">
    <PanelHeader titleId={id} title={translate(section.title)} />
    {form ? <div className="ui-form-grid">{nodes}</div> : nodes}
    {widgets.map(widget => <WidgetNode key={widget.id} widget={widget} />)}
  </Panel>
}

export function ContentRenderer({ content, form }: { content: ContentDescription; form?: FormState }) {
  const { document, translate } = useRenderer()
  const prefix = useId()
  const tabs = content.tabs ?? []
  const sections = content.sections ?? []
  const [selected, setSelected] = useState<string | undefined>(tabs[0]?.id)
  const active = tabs.some(tab => tab.id === selected) ? selected : tabs[0]?.id
  const invalid = form?.firstError?.id
  const tabWithError = invalid && tabs.find(tab => tab.sections?.some(section => section.fields?.some(field => field.id === invalid)))?.id
  useLayoutEffect(() => {
    if (tabWithError) setSelected(tabWithError)
  }, [document?.response.fieldErrors, tabWithError])
  const panelId = (id: string) => `${prefix}-${id}`
  return <>
    {sections.map(section => <SectionRenderer key={section.id} section={section} form={form} />)}
    {tabs.length > 0 && <>
      <PanelTabs items={tabs.map(tab => ({ id: panelId(tab.id), label: translate(tab.label) }))}
        selected={panelId(active!)} onSelect={id => setSelected(tabs.find(tab => panelId(tab.id) === id)?.id)} />
      {tabs.map(tab => <div role="tabpanel" key={tab.id} id={panelId(tab.id)} aria-labelledby={`${panelId(tab.id)}-tab`}
        hidden={tab.id !== active} tabIndex={0}>
        {tab.sections?.map(section => <SectionRenderer key={section.id} section={section} form={form} active={tab.id === active} />)}
      </div>)}
    </>}
  </>
}
