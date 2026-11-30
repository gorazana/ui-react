import { useEffect, useState } from 'react'
import {
  Button, Callout, Checkbox, ConfirmProvider, Drawer, DrawerActions, DrawerFieldset,
  DrawerSection, DrawerSectionHeader, Field, FieldEditor, FormRenderer, HelpTip,
  Modal, RowMenu, Stepper, Toaster, Wizard, resetToasts, toast, useConfirm,
  type FieldValues, type FormDefinition,
} from '../../src/components'
import { componentEntry, FixtureState, Specimen } from './shared'

function ConfirmationConsumer() {
  const ask = useConfirm()
  const [result, setResult] = useState('No decision has been made.')
  return <Specimen title="Promise-based confirmation">
    <Button label="Archive example team" intent="danger" data-gallery-action="confirm-open" onClick={() => {
      void ask({ title: 'Archive the Operations team?', message: 'The gallery records your decision locally; it does not change any repository or account.', confirmLabel: 'Archive team', cancelLabel: 'Keep team', intent: 'danger' }).then(accepted => setResult(accepted ? 'The archive was confirmed in this example.' : 'The team was kept.'))
    }} />
    <FixtureState>{result}</FixtureState>
    <p>ConfirmProvider renders the kit ConfirmDialog and resolves the pending decision when it closes.</p>
  </Specimen>
}

function ConfirmFixture() { return <ConfirmProvider><ConfirmationConsumer /></ConfirmProvider> }

function ModalFixture() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('Operations')
  const [message, setMessage] = useState('The focused task is ready to open.')
  return <Specimen title="A focused native modal task">
    <Button label="Open team modal" data-gallery-action="modal-open" onClick={() => setOpen(true)} />
    <FixtureState>{message}</FixtureState>
    <Modal open={open} title="Rename the team" description="The modal owns focus until the task closes." onClose={() => setOpen(false)} busy={busy} size="medium" footer={<div className="gallery-row"><Button label="Cancel" disabled={busy} onClick={() => setOpen(false)} /><Button label="Save team name" emphasis="solid" disabled={busy} onClick={() => { setMessage(`Saved the name ${name}.`); setOpen(false) }} /></div>}>
      <div className="gallery-stack"><Field id="modal-name" name="name" label="Team name" value={name} onChange={event => setName(event.target.value)} /><Button label={busy ? 'Finish pending save' : 'Show pending save'} onClick={() => setBusy(current => !current)} data-gallery-action="modal-busy" /></div>
    </Modal>
  </Specimen>
}

function DrawerFixture() {
  const [open, setOpen] = useState(false)
  const [nested, setNested] = useState(false)
  const [name, setName] = useState('Nora Patel')
  const [invalid, setInvalid] = useState(false)
  const [editorAction, setEditorAction] = useState('No editor action selected.')
  const [message, setMessage] = useState('Open the editor without leaving the register.')
  return <Specimen title="A record editor with stacked drawer behavior">
    <Button label="Open member drawer" data-gallery-action="drawer-open" onClick={() => setOpen(true)} />
    <FixtureState>{message}</FixtureState>
    <Drawer open={open} title="Edit Nora Patel" subtitle="Operations team" status="active" avatar="Nora Patel" closeUrl="" onClose={() => { setNested(false); setOpen(false) }} footer={<DrawerActions><Button label="Cancel editing" onClick={() => setOpen(false)} /><Button label="Save member" emphasis="solid" onClick={() => { if (!name.trim()) setInvalid(true); else { setMessage(`Saved ${name}.`); setOpen(false) } }} /></DrawerActions>}>
      <DrawerSection>
        <DrawerSectionHeader title="Profile" titleId="drawer-profile" description="Changes remain in this controlled example." glyph="profile" actions={<RowMenu label="Editor actions" items={[{ label: 'Show member reference', glyph: 'info', onClick: () => setEditorAction('Member reference: MEM-1042.') }, { label: 'Reset display name', glyph: 'edit', onClick: () => { setName('Nora Patel'); setInvalid(false); setEditorAction('The original display name was restored.') } }]} />} />
        <DrawerFieldset><legend>Member identity</legend><Field id="drawer-member-name" name="name" label="Display name" value={name} error={invalid && !name.trim() ? 'Enter a display name.' : undefined} onChange={event => setName(event.target.value)} /></DrawerFieldset>
        <FixtureState>{editorAction}</FixtureState>
      </DrawerSection>
      <DrawerSection><DrawerSectionHeader title="Team membership" description="A nested task keeps the parent draft mounted." /><Button label="Open nested team drawer" data-gallery-action="drawer-nested" onClick={() => setNested(true)} /></DrawerSection>
      <DrawerActions start><Button label="Show validation error" onClick={() => { setName(''); setInvalid(true) }} /></DrawerActions>
    </Drawer>
    <Drawer open={open && nested} title="Choose a team" subtitle="Nested record task" closeUrl="" onClose={() => setNested(false)} size="small" footer={<DrawerActions><Button label="Use Operations" onClick={() => setNested(false)} /></DrawerActions>}>
      <DrawerSection><p>The parent member draft remains mounted behind this drawer.</p><Checkbox name="nested-operations" label="Operations" defaultChecked /></DrawerSection>
    </Drawer>
  </Specimen>
}

function HelpTipFixture() {
  return <Specimen title="Contextual disclosures">
    <div className="gallery-row">
      <div data-gallery-control="help-tip-start"><HelpTip title="Member access" body="Only the active workspace’s authorized roles are offered." link="#help-tip-details" /></div>
      <div data-gallery-control="help-tip-end"><HelpTip title="Before you continue" align="end"><ul><li>Review the selected members.</li><li>Keep the intended team selected.</li><li>Confirm the result after saving.</li></ul></HelpTip></div>
    </div>
    <p id="help-tip-details">The disclosure can link to more detailed guidance without replacing the current task.</p>
  </Specimen>
}

function StepperFixture() {
  const [current, setCurrent] = useState(1)
  return <Specimen title="Ordered progress">
    <Stepper label="Member setup progress" completedMarker="✓" steps={['Profile', 'Access', 'Review'].map((label, index) => ({ label, state: index === current ? 'current' : index < current ? 'done' : 'todo' }))} />
    <Button label="Advance current step" data-gallery-action="stepper-next" onClick={() => setCurrent(value => (value + 1) % 3)} />
  </Specimen>
}

function WizardFixture() {
  const [current, setCurrent] = useState(0)
  const [name, setName] = useState('Nora Patel')
  const [review, setReview] = useState(true)
  const [finished, setFinished] = useState(false)
  return <Specimen title="A controlled, draft-preserving wizard">
    <form noValidate onSubmit={event => { event.preventDefault(); setFinished(true) }}>
      <Wizard label="Invite a team member" current={current} onStepChange={setCurrent} nextLabel="Continue to next step" backLabel="Back to previous step" canContinue={current !== 0 || Boolean(name.trim())} finish={<Button type="submit" emphasis="solid" label="Complete example invitation" data-gallery-action="wizard-finish" />} steps={[
        { id: 'profile', label: 'Member profile', content: <Field id="wizard-name" name="name" label="Display name" value={name} onChange={event => setName(event.target.value)} error={name.trim() ? undefined : 'Enter a name to continue.'} /> },
        { id: 'access', label: 'Access preferences', content: <Checkbox name="review" label="Require review before granting access" checked={review} onChange={event => setReview(event.target.checked)} hint="Moving back keeps this draft choice." /> },
        { id: 'review', label: 'Review invitation', content: <p>Invite {name} to Operations. Review is {review ? 'required' : 'not requested'}.</p> },
      ]} />
    </form>
    {finished && <Callout tone="success" title="Example invitation completed" message={`The wizard submitted the current draft for ${name}.`} />}
  </Specimen>
}

const customDefinition: FormDefinition = {
  version: 1,
  sections: [{ key: 'profile', title: 'Member details', help: 'A server-described custom form rendered with kit controls.', fields: ['display_name', 'email', 'phone_contact', 'phone', 'seats', 'start_date', 'team', 'notes'] }],
  fields: [
    { key: 'display_name', type: 'text', label: 'Display name', required: true, max_length: 100 },
    { key: 'email', type: 'email', label: 'Email address', required: true },
    { key: 'phone_contact', type: 'yesno', label: 'May the team contact you by phone?', required: true },
    { key: 'phone', type: 'phone', label: 'Phone number', show_when: { join: 'and', conditions: [{ fact: 'phone_contact', op: 'eq', value: 'yes' }] } },
    { key: 'seats', type: 'number', label: 'Seat allowance', min: 1, max: 100 },
    { key: 'start_date', type: 'date', label: 'Start date' },
    { key: 'team', type: 'choice', label: 'Team', choices: [{ value: 'operations', label: 'Operations' }, { value: 'design', label: 'Design' }] },
    { key: 'notes', type: 'text', label: 'Additional notes', max_length: 500, help: 'Long text uses the shared textarea.' },
  ],
}

function CustomFieldsFixture() {
  const [definition, setDefinition] = useState(customDefinition)
  const [values, setValues] = useState<FieldValues>({ display_name: 'Nora Patel', email: 'nora@example.test', phone_contact: 'yes', phone: '+1 202 555 0142', seats: '12', start_date: '2026-11-30', team: 'operations', notes: 'A synthetic member record for the gallery.' })
  const [invalid, setInvalid] = useState(false)
  return <div className="gallery-stack">
    <Specimen title="Typed custom fields and conditional visibility">
      <Button label={invalid ? 'Clear example errors' : 'Show example errors'} data-gallery-action="custom-errors" onClick={() => setInvalid(current => !current)} />
      <FormRenderer form={definition} values={values} onChange={setValues} idPrefix="gallery-custom" errors={invalid ? { email: 'email', display_name: 'required' } : {}} />
      <FixtureState>Phone contact: {values.phone_contact === 'yes' ? 'allowed; phone field is visible' : 'not allowed; phone field is hidden'}.</FixtureState>
    </Specimen>
    <Specimen title="The kit-owned custom field editor">
      <FieldEditor value={definition} onChange={setDefinition} idPrefix="gallery-editor" />
      <Button label="Reset field definition" onClick={() => setDefinition(customDefinition)} />
    </Specimen>
  </div>
}

function ToasterFixture() {
  useEffect(() => {
    resetToasts()
    toast('The example workspace is ready.', 'success', { description: 'Notifications use one shared kit system.' })
    return resetToasts
  }, [])
  return <Specimen title="Notification tones, stacking and dismissal">
    <div className="gallery-row">
      <Button label="Show success notification" onClick={() => toast('The example member was saved.', 'success')} />
      <Button label="Show information notification" onClick={() => toast('A review is available.', 'info')} />
      <Button label="Show warning notification" onClick={() => toast('The example session needs attention.', 'warning')} />
      <Button label="Show failure notification" onClick={() => toast('The example save could not finish.', 'danger', { description: 'Keep your changes and try again.' })} />
      <Button label="Show stacked notifications" data-gallery-action="toast-stack" onClick={() => { toast('First review is ready.', 'info'); toast('Second review is ready.', 'info'); toast('Third review is ready.', 'warning'); toast('Fourth review is ready.', 'success') }} />
      <Button label="Clear notifications" onClick={resetToasts} />
    </div>
    <p>Hover or focus the stack to pause dismissal. Escape, the close control and pointer swipe dismiss a notification.</p>
    <Toaster pageFeedback={false} />
  </Specimen>
}

export const flowEntries = [
  componentEntry('confirm-dialog', 'ConfirmDialog and ConfirmProvider', 'ConfirmDialog/ConfirmDialog.tsx', ['ConfirmDialog', 'ConfirmProvider'], ConfirmFixture, { description: 'The provider renders ConfirmDialog and a real consumer awaits its result.', states: ['closed/open', 'confirm', 'cancel', 'Escape', 'resolved decision'], interactions: [{ id: 'confirm-open', label: 'Open confirmation', selector: '[data-gallery-action="confirm-open"]' }] }),
  componentEntry('modal', 'Modal', 'Modal/index.tsx', ['Modal'], ModalFixture, { states: ['closed/open', 'editable', 'busy', 'save/cancel', 'focus return'], interactions: [{ id: 'modal-open', label: 'Open modal', selector: '[data-gallery-action="modal-open"]' }] }),
  componentEntry('drawer', 'Drawer compositions', ['Drawer/Drawer.tsx', 'Drawer/DrawerSection.tsx'], ['Drawer', 'DrawerSection', 'DrawerSectionHeader', 'DrawerActions', 'DrawerFieldset'], DrawerFixture, { states: ['closed/open', 'sections', 'fieldset', 'footer', 'validation', 'nested drawer', 'draft retention', 'dialog-owned row menu'], interactions: [{ id: 'drawer-open', label: 'Open member drawer', selector: '[data-gallery-action="drawer-open"]' }, { id: 'drawer-nested', label: 'Open nested drawer', setup: ['[data-gallery-action="drawer-open"]'], selector: '[data-gallery-action="drawer-nested"]' }, { id: 'drawer-menu', label: 'Open editor actions inside the drawer', setup: ['[data-gallery-action="drawer-open"]'], selector: 'button[aria-label="Editor actions"]' }] }),
  componentEntry('help-tip', 'HelpTip', 'HelpTip/HelpTip.tsx', ['HelpTip'], HelpTipFixture, { states: ['start/end alignment', 'rich content', 'linked guidance', 'concurrent disclosures'], interactions: [{ id: 'help-tip-open', label: 'Open contextual help', selector: '[data-gallery-control="help-tip-start"] summary' }] }),
  componentEntry('stepper', 'Stepper', 'Stepper/Stepper.tsx', ['Stepper'], StepperFixture, { states: ['done/current/todo', 'completed marker', 'phone summary'], interactions: [{ id: 'stepper-next', label: 'Advance progress step', selector: '[data-gallery-action="stepper-next"]' }] }),
  componentEntry('wizard', 'Wizard', 'Wizard/index.tsx', ['Wizard'], WizardFixture, { states: ['first/middle/review', 'validation', 'mounted drafts', 'finish submit'], interactions: [{ id: 'wizard-next', label: 'Advance the wizard', selector: '.ui-wizard-actions button' }] }),
  componentEntry('custom-fields', 'FormRenderer and FieldEditor', ['CustomFields/FormRenderer.tsx', 'CustomFields/FieldEditor.tsx'], ['FormRenderer', 'FieldEditor'], CustomFieldsFixture, { states: ['all seven field types', 'long text', 'conditional field', 'validation', 'editable definition'], interactions: [{ id: 'custom-errors', label: 'Show field errors', selector: '[data-gallery-action="custom-errors"]' }] }),
  componentEntry('toaster', 'Toaster', 'Toaster/Toaster.tsx', ['Toaster'], ToasterFixture, { states: ['four tones', 'enter/leave', 'stack/overflow', 'hover/focus pause', 'close/Escape/swipe'], interactions: [{ id: 'toast-stack', label: 'Create notification stack', selector: '[data-gallery-action="toast-stack"]' }] }),
]
