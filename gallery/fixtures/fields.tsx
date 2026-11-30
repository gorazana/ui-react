import { useMemo, useState } from 'react'
import {
  Button, Checkbox, ChoiceInput, DateTimeField, Field, FileInput, LanguageSwitch,
  ManagedChoice, OneTimeSecret, PasswordField, RecordPicker, RegionalFields,
  SearchField, SearchPicker, Select, SwitchRow, Textarea,
} from '../../src/components'
import type { RegionalValues } from '../../src/components/RegionalFields'
import type { SearchSource } from '../../src/components/SearchPicker'
import { componentEntry, FixtureState, people, Specimen, type ExamplePerson } from './shared'

function FieldFixture() {
  const [name, setName] = useState('Nora Patel')
  const [email, setEmail] = useState('nora@')
  const [revealed, setRevealed] = useState(false)
  const [password, setPassword] = useState('Example-only-password')
  const [submitted, setSubmitted] = useState(false)
  const invalid = !email.includes('@') || !email.includes('.')
  return <Specimen title="Text and password fields">
    <form noValidate className="gallery-stack" onSubmit={event => { event.preventDefault(); setSubmitted(true) }}>
      <Field id="field-name" name="name" label="Display name" value={name} onChange={event => setName(event.target.value)} help="Use the name teammates will recognize." prefixGlyph="profile" />
      <Field id="field-email" name="email" label="Email address" type="email" value={email} onChange={event => { setEmail(event.target.value); setSubmitted(false) }} error={invalid ? 'Enter the complete email address, including its domain.' : undefined} required />
      <Field id="field-note" name="note" label="Internal note" defaultValue="Morning team" optional />
      <Field id="field-disabled" name="disabled" label="Assigned identifier" defaultValue="MEM-1042" disabled />
      <Field id="field-compact" name="compact" label="Seat allowance" type="number" value={12} readOnly compact />
      <PasswordField id="field-password" name="password" label="Example password" value={password} onChange={event => setPassword(event.target.value)} revealed={revealed} revealLabel={revealed ? 'Hide example password' : 'Show example password'} onReveal={() => setRevealed(value => !value)} help="This is synthetic gallery data." autoComplete="new-password" />
      <Button label="Validate fields" type="submit" data-gallery-action="fields-validate" />
      <FixtureState>{submitted ? invalid ? 'The email address still needs correction.' : `Validated details for ${name}.` : 'Values remain editable.'}</FixtureState>
    </form>
  </Specimen>
}

function SelectFixture() {
  const [value, setValue] = useState('operations')
  const options = [{ value: '', label: 'Choose a team' }, { value: 'operations', label: 'Operations' }, { value: 'design', label: 'Design' }]
  return <Specimen title="Native selection">
    <Select id="select-team" name="team" label="Team" value={value} onChange={event => setValue(event.target.value)} options={options} groups={[{ label: 'Shared services', options: [{ value: 'support', label: 'Support' }, { value: 'finance', label: 'Finance' }] }]} help="The options retain native keyboard behavior." error={value ? undefined : 'Choose a team before continuing.'} />
    <Select id="select-compact" name="compact" label="Compact team selector" compact value={value} onChange={event => setValue(event.target.value)} options={options} />
    <Select id="select-disabled" name="disabled" label="Managed team" options={options} value="operations" disabled />
    <FixtureState>Selected team: {value || 'none'}.</FixtureState>
  </Specimen>
}

function TextareaFixture() {
  const [text, setText] = useState('Welcome to the Operations team.\nYour first task is ready to review.')
  return <Specimen title="Multiline text">
    <Textarea id="textarea-message" name="message" label="Welcome message" value={text} onChange={event => setText(event.target.value)} rows={5} help="Line breaks and longer translated text stay readable." error={text.trim() ? undefined : 'Write a welcome message.'} />
    <Textarea id="textarea-optional" name="note" label="Private note" optional defaultValue="A native default value remains editable." />
    <Textarea id="textarea-compact" name="compact" label="Compact note" compact defaultValue="Short inline note" />
    <Textarea id="textarea-disabled" name="disabled" label="Published message" disabled defaultValue="This message is managed by the owner." />
    <FixtureState>{text.length} characters entered.</FixtureState>
  </Specimen>
}

function CheckboxFixture() {
  const [checked, setChecked] = useState(true)
  return <Specimen title="Labeled checkbox choices">
    <Checkbox name="notifications" label="Send email notifications" hint="Only for activity that needs your attention." checked={checked} onChange={event => setChecked(event.target.checked)} />
    <Checkbox name="weekly" label="Include a weekly summary" defaultChecked={false} />
    <Checkbox name="managed" label="Security notices are required" checked disabled />
    <FixtureState>Email notifications are {checked ? 'enabled' : 'disabled'}.</FixtureState>
  </Specimen>
}

function ChoiceFixture() {
  const [kind, setKind] = useState('team')
  const [enabled, setEnabled] = useState(true)
  return <Specimen title="Radio choices and switch rows">
    <fieldset><legend>Access scope</legend><div className="gallery-row">
      <label><ChoiceInput type="radio" name="scope" value="team" checked={kind === 'team'} onChange={() => setKind('team')} /> Team access</label>
      <label><ChoiceInput type="radio" name="scope" value="workspace" checked={kind === 'workspace'} onChange={() => setKind('workspace')} /> Workspace access</label>
    </div></fieldset>
    <SwitchRow name="choice-review" label="Require review" hint="Changes wait for an owner to review them." checked={enabled} onChange={event => setEnabled(event.target.checked)} error={enabled ? undefined : 'The example review requirement is disabled.'} />
    <FixtureState>{kind === 'team' ? 'Team' : 'Workspace'} scope; review {enabled ? 'enabled' : 'disabled'}.</FixtureState>
  </Specimen>
}

function DateTimeFixture() {
  return <Specimen title="Native date and time controls">
    <DateTimeField id="date-start" name="date" label="Start date" defaultValue="2026-11-30" />
    <DateTimeField id="date-meeting" name="meeting" label="Meeting date and time" kind="datetime-local" defaultValue="2026-11-30T09:30" help="The local date and time are submitted in ISO form." />
    <DateTimeField id="date-time" name="time" label="Daily start time" kind="time" defaultValue="09:30" />
    <DateTimeField id="date-invalid" name="invalid" label="Review deadline" error="Choose a date after the start date." />
  </Specimen>
}

function FileInputFixture() {
  const [files, setFiles] = useState<string[]>([])
  return <Specimen title="File selection and drop">
    <FileInput id="file-attachment" name="attachments" label="Attachments" multiple onFiles={selected => setFiles(selected.map(file => file.name))} help="Choose files or drop them onto the field." />
    <FileInput id="file-image" name="image" label="Choose a profile image" accept="image/*" variant="button" onFiles={selected => setFiles(selected.map(file => file.name))} />
    <FileInput id="file-disabled" name="locked" label="Managed document" disabled />
    <FileInput id="file-invalid" name="required" label="Required document" error="Add a document before submitting." />
    <FixtureState>{files.length ? `Chosen: ${files.join(', ')}` : 'No files have been selected.'}</FixtureState>
  </Specimen>
}

function SearchFieldFixture() {
  const [value, setValue] = useState('Operations')
  const [query, setQuery] = useState('Operations')
  const [busy, setBusy] = useState(false)
  return <Specimen title="Search with clear and composition-safe input">
    <SearchField id="search-members" label="Search members" variant="field" value={value} onValueChange={setValue} onSearch={setQuery} clearable shortcut busy={busy} help="Type a name, press Enter to commit, or use the clear control." />
    <SearchField id="search-toolbar" label="Search the toolbar" variant="toolbar" defaultValue="" onSearch={setQuery} clearable />
    <SearchField id="search-bare" label="Compact search" variant="bare" defaultValue="" onSearch={setQuery} />
    <Button label={busy ? 'Finish search' : 'Show pending search'} onClick={() => setBusy(current => !current)} data-gallery-action="search-busy" />
    <FixtureState>Committed query: {query || 'all members'}.</FixtureState>
  </Specimen>
}

function SearchPickerFixture() {
  const [selected, setSelected] = useState<ExamplePerson[]>([people[0]!])
  const [single, setSingle] = useState<ExamplePerson[]>([])
  const [records, setRecords] = useState<ExamplePerson[]>([])
  const [choice, setChoice] = useState('operations')
  const [failing, setFailing] = useState(false)
  const search = useMemo<SearchSource<ExamplePerson[]>>(() => async (text, signal) => {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(resolve, 120)
      signal.addEventListener('abort', () => { window.clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')) }, { once: true })
    })
    if (failing || text.toLowerCase() === 'error') throw new Error('The example lookup is temporarily unavailable')
    return people.filter(person => `${person.name} ${person.team}`.toLowerCase().includes(text.toLowerCase()))
  }, [failing])
  return <div className="gallery-stack">
    <Specimen title="Search and choose members" description="Search Nora, Ravi or Elena; search an unknown name for no results, or use the failure control.">
      <SearchPicker id="picker-members" label="Team members" search={search} searchKey={failing ? 'gallery-error' : 'gallery-ready'} getKey={person => person.id} getLabel={person => person.name} value={selected} onChange={setSelected} multiple browse minLength={1} isDisabled={person => person.status === 'suspended'} help="Selected people appear as removable chips." />
      <SearchPicker id="picker-owner" label="Team owner" search={search} getKey={person => person.id} getLabel={person => person.name} value={single} onChange={setSingle} browse minLength={1} />
      <Button label={failing ? 'Restore lookup' : 'Make lookup fail'} onClick={() => setFailing(current => !current)} data-gallery-action="picker-failure" />
      <FixtureState>{selected.length} team member{selected.length === 1 ? '' : 's'} selected.</FixtureState>
    </Specimen>
    <Specimen title="Managed choices and server records">
      <ManagedChoice id="managed-team" name="team" label="Managed team" value={choice} onChange={setChoice} options={[{ value: 'operations', label: 'Operations', description: 'Day-to-day work' }, { value: 'design', label: 'Design' }, { value: 'legacy', label: 'Legacy team', disabled: true }]} />
      <RecordPicker<ExamplePerson> id="picker-records" label="Directory record" url="/__gallery/records" field="people" getKey={person => person.id} getLabel={person => person.name} value={records} onChange={setRecords} browse minLength={1} />
    </Specimen>
  </div>
}

function LanguageFixture() {
  return <Specimen title="Language preference" description="The host supplies authorized locale routes and the available languages."><LanguageSwitch /><p>Language names use their own language. The native form keeps the current return path.</p></Specimen>
}

function RegionalFixture() {
  const [values, setValues] = useState<RegionalValues>({ language: 'en', time_zone: 'UTC', date_format: 'medium', number_format: 'en', week_start: '1' })
  return <Specimen title="Regional preferences">
    <RegionalFields values={values} onChange={event => setValues(current => ({ ...current, [event.target.name]: event.target.value }))} />
    <FixtureState>Current example: {values.language || 'automatic language'} · {values.time_zone || 'automatic time zone'}.</FixtureState>
  </Specimen>
}

function SecretFixture() {
  return <Specimen title="A synthetic one-time value"><OneTimeSecret value="example-only-7K8M-4Q2P" name="Nora Patel" email="nora@example.test" help="This gallery value is synthetic. In a real flow, copy it before leaving this page." /></Specimen>
}

export const fieldEntries = [
  componentEntry('field', 'Field and PasswordField', ['Field/Field.tsx', 'Field/PasswordField.tsx'], ['Field', 'PasswordField'], FieldFixture, { states: ['editable', 'invalid', 'optional', 'disabled', 'compact', 'password concealed/revealed'], interactions: [{ id: 'fields-validate', label: 'Validate current values', selector: '[data-gallery-action="fields-validate"]' }] }),
  componentEntry('select', 'Select', 'Select/Select.tsx', ['Select'], SelectFixture, { states: ['grouped native options', 'compact', 'disabled', 'empty error'] }),
  componentEntry('textarea', 'Textarea', 'Textarea/Textarea.tsx', ['Textarea'], TextareaFixture, { states: ['multiline controlled', 'native default value', 'compact', 'disabled', 'empty error'] }),
  componentEntry('checkbox', 'Checkbox', 'Checkbox/Checkbox.tsx', ['Checkbox'], CheckboxFixture, { states: ['checked', 'unchecked', 'hint', 'disabled'] }),
  componentEntry('choice-input', 'ChoiceInput and SwitchRow', 'ChoiceInput/ChoiceInput.tsx', ['ChoiceInput', 'SwitchRow'], ChoiceFixture, { states: ['native radios', 'switch on/off', 'hint and error'] }),
  componentEntry('date-time-field', 'DateTimeField', 'DateTimeField/DateTimeField.tsx', ['DateTimeField'], DateTimeFixture, { states: ['date', 'datetime-local', 'time', 'invalid'] }),
  componentEntry('file-input', 'FileInput', 'FileInput/FileInput.tsx', ['FileInput'], FileInputFixture, { states: ['full', 'button', 'multiple', 'drag/drop', 'disabled', 'invalid'] }),
  componentEntry('search-field', 'SearchField', 'SearchField/SearchField.tsx', ['SearchField'], SearchFieldFixture, { states: ['field/toolbar/bare', 'clear', 'busy', 'debounced and Enter commit', 'IME'], interactions: [{ id: 'search-busy', label: 'Show busy search', selector: '[data-gallery-action="search-busy"]' }] }),
  componentEntry('search-picker', 'SearchPicker, RecordPicker and ManagedChoice', 'SearchPicker/SearchPicker.tsx', ['SearchPicker', 'RecordPicker', 'ManagedChoice'], SearchPickerFixture, { states: ['single/multiple', 'chips', 'browse', 'remote paging', 'disabled option', 'empty', 'failure/recovery'], interactions: [{ id: 'picker-failure', label: 'Toggle lookup failure', selector: '[data-gallery-action="picker-failure"]' }] }),
  componentEntry('language-switch', 'LanguageSwitch', 'LanguageSwitch/LanguageSwitch.tsx', ['LanguageSwitch'], LanguageFixture, { states: ['available locales', 'native authorized form'] }),
  componentEntry('regional-fields', 'RegionalFields', 'RegionalFields/RegionalFields.tsx', ['RegionalFields'], RegionalFixture, { states: ['locale', 'UTC', 'date example', 'number example', 'week start'] }),
  componentEntry('one-time-secret', 'OneTimeSecret', 'OneTimeSecret/OneTimeSecret.tsx', ['OneTimeSecret'], SecretFixture, { states: ['named synthetic account', 'copy success', 'clipboard failure'] }),
]
