import { useRef, useState } from 'react'
import {
  AppLink, AuthFeedback, Avatar, Badge, Button, Callout, EmptyState,
  Field, FormFeedback, Glyph, InlineFeedback, Progress, Skeleton, Status,
  type ButtonProps, type CalloutTone,
} from '../../src/components'
import { componentEntry, FixtureState, fixtureMark, Specimen } from './shared'

function GlyphFixture() {
  const names = ['search', 'add', 'settings', 'home', 'profile', 'check', 'close', 'alert', 'lock', 'calendar', 'edit', 'more', 'help', 'chevron-down', 'check-circle', 'ban']
  return <Specimen title="Interface glyphs" description="Decorative glyphs accompany visible text or a separately named control.">
    <ul className="gallery-icon-grid">{names.map(name => <li key={name}><Glyph name={name} /><span>{name}</span></li>)}</ul>
    <Button glyph="search" ariaLabel="Search the gallery" onClick={() => document.getElementById('glyph-result')?.focus()} />
    <p id="glyph-result" tabIndex={-1}>The icon action has a readable accessible name.</p>
  </Specimen>
}

function ButtonFixture() {
  const [clicks, setClicks] = useState(0)
  const [busy, setBusy] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const variants: NonNullable<ButtonProps['variant']>[] = ['standard', 'pin', 'move', 'tab', 'reveal', 'text', 'menu', 'bulk', 'icon', 'choice', 'navigation']
  return <div className="gallery-stack">
    <Specimen title="Action emphasis and state">
      <div className="gallery-row">
        <Button label="Save changes" glyph="check" emphasis="solid" onClick={() => setClicks(value => value + 1)} data-gallery-action="button-save" />
        <Button label="Cancel" emphasis="outline" onClick={() => setClicks(0)} />
        <Button label="View details" emphasis="ghost" onClick={() => setClicks(value => value + 1)} />
        <Button label="Remove access" intent="danger" onClick={() => setClicks(value => value + 1)} />
        <Button label="Unavailable" disabled />
        <Button label="Save draft" busy="Saving draft" isBusy={busy} glyph="edit" onClick={() => setBusy(value => !value)} />
        <Button label={busy ? 'Finish pending save' : 'Show pending save'} onClick={() => setBusy(value => !value)} data-gallery-action="button-busy" />
      </div>
      <FixtureState>{clicks} action{clicks === 1 ? '' : 's'} completed. {busy ? 'Save is pending.' : 'Ready.'}</FixtureState>
    </Specimen>
    <Specimen title="Kit-owned variants">
      <div className="gallery-row">{variants.map(variant => variant === 'reveal' ?
        <div className="ui-auth-field" key={variant}>
          <label className="ui-label" htmlFor="button-reveal-value">Reveal variant</label>
          <div className="ui-auth-password" data-enhanced>
            <Field compact id="button-reveal-value" name="example-secret" label="Reveal variant" type={revealed ? 'text' : 'password'} value="Gallery-only-example" readOnly />
            <Button variant="reveal" glyph={revealed ? 'eye-off' : 'eye'} ariaLabel={revealed ? 'Hide example secret' : 'Show example secret'} aria-pressed={revealed} onClick={() => setRevealed(value => !value)} data-gallery-action="button-reveal" />
          </div>
        </div> : <Button key={variant} variant={variant} label={variant} glyph="edit" onClick={() => setClicks(value => value + 1)} aria-pressed={variant === 'tab' ? true : undefined} />)}</div>
      <div className="gallery-row"><Button label="Small action" size="small" onClick={() => setClicks(value => value + 1)} /><Button label="Large action" size="large" onClick={() => setClicks(value => value + 1)} /><Button glyph="settings" ariaLabel="Open settings" onClick={() => setClicks(value => value + 1)} /></div>
    </Specimen>
  </div>
}

function AppLinkFixture() {
  return <Specimen title="Navigation and native link behavior">
    <div className="gallery-row">
      <AppLink href="#app-link-destination">Jump to the specimen destination</AppLink>
      <AppLink href="/?fixture=app-link" preserveScroll>Same-origin page</AppLink>
      <AppLink href={fixtureMark} download="gorazana-mark.svg">Download the brand mark</AppLink>
      <AppLink href={fixtureMark} reload>Open the image as a document</AppLink>
      <AppLink href="https://example.test/" target="_blank" rel="noreferrer">External reference</AppLink>
    </div>
    <p id="app-link-destination">The native anchor destination keeps its fragment behavior.</p>
  </Specimen>
}

function AvatarFixture() {
  const fallback = useRef<HTMLDivElement>(null)
  return <Specimen title="Identity images and fallbacks">
    <div className="gallery-row">
      <div><Avatar name="Nora Patel" src={fixtureMark} size="lg" /><p>Nora Patel · image</p></div>
      <div><Avatar name="Elena Brooks" size="md" shape="round" /><p>Elena Brooks · initials</p></div>
      <div><Avatar name="Ravi Chen" size="sm" shape="square" /><p>Ravi Chen · compact</p></div>
      <div><Avatar name="Operations" initials="OP" tone="teal" shape="square" size="lg" /><p>Operations · explicit initials</p></div>
      <div ref={fallback} data-gallery-avatar="fallback"><Avatar name="Image fallback" src={fixtureMark} size="lg" /><p>Image load fallback</p></div>
    </div>
    <Button label="Simulate image load failure" data-gallery-action="avatar-fallback" onClick={() => fallback.current?.querySelector('img')?.dispatchEvent(new Event('error'))} />
  </Specimen>
}

function BadgeFixture() {
  return <Specimen title="Short descriptive badges"><div className="gallery-row">
    <Badge label="Default" /><Badge label="New" tone="info" /><Badge label="Verified" tone="success" /><Badge label="Review needed" tone="warning" /><Badge label="Restricted" tone="danger" />
  </div></Specimen>
}

function StatusFixture() {
  return <Specimen title="Status labels"><div className="gallery-row">
    <Status status="active" /><Status status="pending" /><Status status="suspended" /><Status status="archived" /><Status status="custom" label="Ready for review" tone="info" />
  </div></Specimen>
}

function CalloutFixture() {
  const [visible, setVisible] = useState(true)
  const [action, setAction] = useState('No action selected.')
  const tones: CalloutTone[] = ['neutral', 'info', 'success', 'warning', 'danger', 'brand']
  return <div className="gallery-stack">
    <Specimen title="Semantic highlights">
      {tones.map(tone => <Callout key={tone} tone={tone} title={`${tone[0]!.toUpperCase()}${tone.slice(1)} highlight`} message="The message names the result and gives the next useful step." />)}
      {visible ? <Callout variant="banner" title="Review these changes" message="Two members will receive access." action={{ label: 'Review members', onClick: () => setAction('Members are ready to review.') }} secondaryAction={{ label: 'Keep editing', onClick: () => setAction('The draft remains open.') }} onDismiss={() => setVisible(false)} /> : <Button label="Restore dismissible highlight" onClick={() => setVisible(true)} />}
      <Callout variant="outline" icon={false} message="An outline highlight can omit its decorative icon." />
      <Callout variant="compact" tone="warning" message="A compact notice remains readable on a phone." items={[{ label: 'Nora Patel', detail: 'Missing a team assignment' }, { label: 'View the checklist', href: '#callout-result' }]} />
      <p id="callout-result" role="status">{action}</p>
    </Specimen>
    <Specimen title="Form, inline and authentication feedback">
      <FormFeedback message="Check the email address before saving." />
      <InlineFeedback>Changes are saved automatically.</InlineFeedback>
      <InlineFeedback error variant="field">Enter a valid team code.</InlineFeedback>
      <AuthFeedback>That sign-in attempt could not be completed. Try again.</AuthFeedback>
    </Specimen>
  </div>
}

function EmptyStateFixture() {
  const [created, setCreated] = useState(false)
  return <Specimen title="Absence with a clear next step">
    {created ? <Callout tone="success" title="The first team is ready" message="A new record has replaced the empty state." action={{ label: 'Reset example', onClick: () => setCreated(false) }} /> : <EmptyState title="No teams yet" body="Create a team to organize the people who work together." action={{ label: 'Create a team', glyph: 'add', onClick: () => setCreated(true), 'data-gallery-action': 'empty-create' } as import('../../src/components').ButtonProps} help={{ href: '#empty-help', label: 'Learn about teams' }} />}
    <EmptyState compact title="No recent activity for this record." />
    <p id="empty-help">Teams group members without changing the current identity or tenant.</p>
  </Specimen>
}

function SkeletonFixture() {
  const [loading, setLoading] = useState(true)
  return <Specimen title="Loading placeholders">
    <Button label={loading ? 'Finish loading' : 'Show loading'} onClick={() => setLoading(value => !value)} data-gallery-action="skeleton-toggle" />
    {loading ? <Skeleton rows={['full', 'medium', 'short']} label="Loading member details" /> : <Callout tone="success" message="Member details are available." />}
    <Skeleton rows={2} />
  </Specimen>
}

function ProgressFixture() {
  const [value, setValue] = useState(45)
  return <Specimen title="Named bounded progress">
    <p id="gallery-progress-label">Member import: {value}% complete</p>
    <Progress value={value} labelledby="gallery-progress-label" />
    <div className="gallery-row"><Button label="Advance import" onClick={() => setValue(current => Math.min(100, current + 15))} data-gallery-action="progress-advance" /><Button label="Reset import" onClick={() => setValue(0)} /></div>
  </Specimen>
}

export const primitiveEntries = [
  componentEntry('glyph', 'Glyph', 'Glyph/Glyph.tsx', ['Glyph'], GlyphFixture, { states: ['named role glyphs', 'decorative semantics', 'icon-only action'] }),
  componentEntry('button', 'Button', 'Button/Button.tsx', ['Button'], ButtonFixture, { states: ['all eleven variants', 'solid/outline/ghost', 'disabled', 'busy', 'icon-only'], interactions: [{ id: 'button-save', label: 'Complete an action', selector: '[data-gallery-action="button-save"]' }, { id: 'button-busy', label: 'Toggle pending state', selector: '[data-gallery-action="button-busy"]' }, { id: 'button-reveal', label: 'Reveal the example secret inside its field', selector: '[data-gallery-action="button-reveal"]' }] }),
  componentEntry('app-link', 'AppLink', 'AppLink/AppLink.tsx', ['AppLink'], AppLinkFixture, { states: ['Inertia page', 'fragment', 'download', 'reload', 'external target'] }),
  componentEntry('avatar', 'Avatar', 'Avatar/Avatar.tsx', ['Avatar'], AvatarFixture, { states: ['image', 'failed image', 'initials', 'three sizes', 'round/square'], interactions: [{ id: 'avatar-fallback', label: 'Show the image fallback', selector: '[data-gallery-action="avatar-fallback"]' }] }),
  componentEntry('badge', 'Badge', 'Badge/Badge.tsx', ['Badge'], BadgeFixture, { states: ['neutral', 'info', 'success', 'warning', 'danger'] }),
  componentEntry('status', 'Status', 'Status/Status.tsx', ['Status'], StatusFixture, { states: ['inferred tone', 'explicit label and tone'] }),
  componentEntry('callout', 'Callout and feedback', 'Callout/Callout.tsx', ['Callout', 'FormFeedback', 'InlineFeedback', 'AuthFeedback'], CalloutFixture, { states: ['six tones', 'four variants', 'two actions', 'dismiss', 'field/auth feedback'] }),
  componentEntry('empty-state', 'EmptyState', 'EmptyState/EmptyState.tsx', ['EmptyState'], EmptyStateFixture, { states: ['full', 'compact', 'recovery success'], interactions: [{ id: 'empty-create', label: 'Recover from empty state', selector: '[data-gallery-action="empty-create"]' }] }),
  componentEntry('skeleton', 'Skeleton', 'Skeleton/Skeleton.tsx', ['Skeleton'], SkeletonFixture, { states: ['announced loading', 'decorative loading', 'loaded'], interactions: [{ id: 'skeleton-toggle', label: 'Finish loading', selector: '[data-gallery-action="skeleton-toggle"]' }] }),
  componentEntry('progress', 'Progress', 'Progress/Progress.tsx', ['Progress'], ProgressFixture, { states: ['partial', 'zero', 'complete'], interactions: [{ id: 'progress-advance', label: 'Advance progress', selector: '[data-gallery-action="progress-advance"]' }] }),
]
