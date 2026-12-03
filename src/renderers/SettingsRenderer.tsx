import { EmptyState } from '../components/EmptyState'
import { FormActions, FormStack } from '../components/FormLayout'
import { ActionBar, PageHeading, useActionInvoker } from './actions'
import { fieldAccess } from './bindings'
import { ContentRenderer } from './Content'
import { contentSections, pageFields } from './content-model'
import { useRenderer } from './context'
import { useFormState } from './form-state'
import type { FieldDescription, RendererPage } from './types'

export function SettingsRenderer() {
  const { document } = useRenderer()
  if (document?.schema.page.kind !== 'settings') return null
  return <SettingsPage settings={document.schema.page.settings} fields={pageFields(document.schema)} />
}

function SettingsPage({ settings, fields }: {
  settings: Extract<RendererPage, { kind: 'settings' }>['settings']
  fields: FieldDescription[]
}) {
  const { document, translate } = useRenderer()
  const form = useFormState(settings.input, fields, true)
  const invoke = useActionInvoker()
  if (!document) return null
  const actions = document.response.controls.page
  const commands = actions.filter(action => action.type.id === 'react.action.command')
  const primary = commands.find(action => action.placement === 'page_primary')
  const groups = (settings.groups ?? []).filter(group => contentSections(group.content).some(section =>
    section.widgets?.length || section.fields?.some(field => fieldAccess(document, field.id).visible)))
  return <>
    <PageHeading actions={<ActionBar actions={actions.filter(action => action.type.id !== 'react.action.command' && action.type.id !== 'react.action.setup')} />} />
    <FormStack className="ui-renderer-settings" aria-label={translate(document.schema.page.title)} noValidate aria-busy={form.busy}
      onSubmit={event => {
        event.preventDefault()
        if (primary?.enabled && !form.busy) void invoke(primary, {}, form.submit)
      }}>
      {primary && <button type="submit" hidden disabled={!primary.enabled || form.busy}>{translate(primary.label)}</button>}
      {groups.length === 0 && <EmptyState compact title={translate({ key: 'No settings available' })} />}
      {groups.map(group => <fieldset key={group.id} className="ui-fieldset">
        <legend className="ui-label">{translate(group.label)}</legend>
        <ContentRenderer content={group.content} form={form} />
      </fieldset>)}
      {commands.length > 0 && <FormActions><fieldset className="ui-fieldset" disabled={form.busy}>
        <ActionBar actions={commands} onInvoke={form.submit} />
      </fieldset></FormActions>}
    </FormStack>
  </>
}
export default SettingsRenderer
