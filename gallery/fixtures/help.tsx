import { useEffect, useState, type ReactNode } from 'react'
import { Button, Callout, Field } from '../../src/components'
import { HelpProvider, useHelp } from '../../src/components/Help/HelpProvider'
import { HelpSearch } from '../../src/components/Help/HelpSearch'
import { HelpFeedback } from '../../src/components/Help/HelpFeedback'
import { ChecklistCard, HelpProgressError, HelpUnavailable } from '../../src/components/Help/ChecklistCard'
import { WelcomeChip } from '../../src/components/Help/WelcomeDialog'
import { HelpLink } from '../../src/components/Help/HelpLink'
import { HelpArticleContent } from '../../src/components/Help/HelpArticleContent'
import type { GalleryEntry } from '../catalog-types'
import { componentEntry, Specimen } from './shared'

function WithHelp({ children }: { children: ReactNode }) {
  return <HelpProvider scope="gallery:member:north:session" welcome={{ account: 'gallery-member', session: 'gallery-session' }}>{children}</HelpProvider>
}

function HelpControls() {
  const help = useHelp()
  return <div className="gallery-row"><Button label="Open Help panel" onClick={() => help?.openPanel()} data-gallery-action="help-panel-open" />
    <Button label="Open welcome" onClick={() => help?.welcome.show()} data-gallery-action="welcome-open" />
    <HelpLink article="gallery.start">Read the getting-started article</HelpLink>
  </div>
}

function ProviderFixture() { return <WithHelp><Specimen title="Scoped Help provider"><p>The provider owns checklist requests, progress writes, panel, guide, welcome and cancellation.</p><HelpControls /><ChecklistCard home /></Specimen></WithHelp> }
function PanelFixture() { return <WithHelp><Specimen title="Help panel"><p>Open the panel to explore checklist, guide and search tabs.</p><HelpControls /></Specimen></WithHelp> }
function ChecklistFixture() { return <WithHelp><ChecklistCard home /></WithHelp> }
function SearchFixture() { return <WithHelp><HelpSearch /></WithHelp> }
function FeedbackFixture() { return <WithHelp><Specimen title="Article feedback"><HelpFeedback article="gallery.start" initial={null} /></Specimen></WithHelp> }

function FailureControl() {
  const help = useHelp()
  return <><Button label="Simulate failed progress save" onClick={() => { void help?.save({ kind: 'article', key: 'gallery.fail', state: 'read', step: '', feedback: false }) }} data-gallery-action="help-progress-fail" /><HelpProgressError /></>
}
function ProgressErrorFixture() { return <WithHelp><Specimen title="Recoverable Help progress error"><p>This specimen intentionally asks the local gallery API to reject a synthetic write. Retry remains available.</p><FailureControl /></Specimen></WithHelp> }

function UnavailableFixture() {
  const [retried, setRetried] = useState(false)
  return <Specimen title="Help unavailable">{retried ? <Callout tone="success" message="The gallery retry completed." /> : <HelpUnavailable retry={() => setRetried(true)} centre />}</Specimen>
}

function WelcomeControls() {
  const help = useHelp()
  const watch = help?.watch
  useEffect(() => watch?.(), [watch])
  return <><Button label="Show welcome dialog" onClick={() => help?.welcome.show()} data-gallery-action="welcome-open" /><WelcomeChip /></>
}
function WelcomeFixture() { return <WithHelp><Specimen title="Welcome and setup progress"><WelcomeControls /></Specimen></WithHelp> }

function GuideControls() {
  const help = useHelp()
  return <Specimen title="Guided workspace action"><Button label="Start the gallery guide" onClick={() => { void help?.start('gallery.start') }} data-gallery-action="coach-start" />
    <div data-ui-guide="gallery.start.welcome"><Field id="gallery-workspace-name" label="Workspace name" name="workspace" defaultValue="Northwind Studio" help="The coach points to this real field without covering its control." /></div>
  </Specimen>
}
function CoachFixture() { return <WithHelp><GuideControls /></WithHelp> }

function LinkFixture() { return <WithHelp><Specimen title="Authorized contextual Help"><HelpLink article="gallery.start">Getting started</HelpLink><HelpLink article="gallery.start" authorizedOnly>Authorized article</HelpLink></Specimen></WithHelp> }
function ArticleFixture() {
  return <Specimen title="First-party article content"><HelpArticleContent idPrefix="gallery-article-" html={'<h2 id="start">Getting started</h2><p>Use the <strong>workspace</strong> to find people and teams.</p><ol><li>Open the directory.</li><li>Choose a team.</li></ol><h3 id="shortcuts">Keyboard shortcuts</h3><p>Press <code>Control K</code> to search. <a href="#start">Return to the beginning</a>.</p>'} /></Specimen>
}

export const helpEntries: GalleryEntry[] = [
  componentEntry('help-provider', 'Help provider', 'Help/HelpProvider.tsx', ['HelpProvider'], ProviderFixture, { interactions: [{ id: 'provider-panel', label: 'Open provider-owned panel', selector: '[data-gallery-action="help-panel-open"]' }] }),
  componentEntry('help-panel', 'Help panel', 'Help/HelpPanel.tsx', ['HelpPanel'], PanelFixture, { interactions: [{ id: 'help-panel-open', label: 'Open Help panel', selector: '[data-gallery-action="help-panel-open"]' }] }),
  componentEntry('help-checklist', 'Getting-started checklist', 'Help/ChecklistCard.tsx', ['ChecklistCard'], ChecklistFixture),
  componentEntry('help-search', 'Help article search', 'Help/HelpSearch.tsx', ['HelpSearch'], SearchFixture),
  componentEntry('help-feedback', 'Help article feedback', 'Help/HelpFeedback.tsx', ['HelpFeedback'], FeedbackFixture),
  componentEntry('help-progress-error', 'Help progress retry', 'Help/ChecklistCard.tsx', ['HelpProgressError'], ProgressErrorFixture, { interactions: [{ id: 'help-progress-fail', label: 'Show recoverable progress error', selector: '[data-gallery-action="help-progress-fail"]' }] }),
  componentEntry('help-unavailable', 'Help unavailable state', 'Help/ChecklistCard.tsx', ['HelpUnavailable'], UnavailableFixture),
  componentEntry('welcome-dialog', 'Welcome dialog and progress chip', 'Help/WelcomeDialog.tsx', ['WelcomeDialog', 'WelcomeChip'], WelcomeFixture, { interactions: [{ id: 'welcome-open', label: 'Open welcome dialog', selector: '[data-gallery-action="welcome-open"]' }] }),
  componentEntry('coach-mark', 'Guided coach mark', 'Help/CoachMark.tsx', ['CoachMark'], CoachFixture, { interactions: [{ id: 'coach-start', label: 'Start guide', selector: '[data-gallery-action="coach-start"]' }] }),
  componentEntry('help-link', 'Contextual Help link', 'Help/HelpLink.tsx', ['HelpLink'], LinkFixture),
  componentEntry('help-article-content', 'Help article content', 'Help/HelpArticleContent.tsx', ['HelpArticleContent'], ArticleFixture),
]
