import { FormActions, FormStack } from '../components/FormLayout'
import { ActionBar, PageHeading, useActionInvoker } from './actions'
import { ContentRenderer } from './Content'
import { pageFields } from './content-model'
import { useRenderer } from './context'
import { useFormState } from './form-state'
import type { FieldDescription, RendererPage } from './types'

export function FormRenderer() {
  const { document } = useRenderer()
  if (!document || document.schema.page.kind !== 'form') return null
  return <FormPage definition={document.schema.page.form} fields={pageFields(document.schema)} />
}

function FormPage({ definition, fields }: {
  definition: Extract<RendererPage, { kind: 'form' }>['form']
  fields: FieldDescription[]
}) {
  const { document, translate } = useRenderer()
  const form = useFormState(definition.input, fields, definition.guardUnsaved)
  const invoke = useActionInvoker()
  if (!document) return null
  const actions = document.response.controls.page
  const commands = actions.filter(action => action.type.id === 'react.action.command')
  const primary = commands.find(action => action.placement === 'page_primary')
  return <>
    <PageHeading actions={<ActionBar actions={actions.filter(action => action.type.id !== 'react.action.command' && action.type.id !== 'react.action.setup')} />} />
    <FormStack className="ui-renderer-form" noValidate aria-label={translate(document.schema.page.title)} aria-busy={form.busy} onSubmit={event => {
      event.preventDefault()
      if (primary?.enabled && !form.busy) void invoke(primary, {}, form.submit)
    }}>
      {primary && <button type="submit" hidden disabled={!primary.enabled || form.busy}>{translate(primary.label)}</button>}
      <ContentRenderer content={definition.content} form={form} />
      {commands.length > 0 && <FormActions><fieldset className="ui-fieldset" disabled={form.busy}>
        <ActionBar actions={commands} onInvoke={form.submit} />
      </fieldset></FormActions>}
    </FormStack>
  </>
}
export default FormRenderer
