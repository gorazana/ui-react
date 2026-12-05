import { type ReactNode } from 'react'
import { Button } from '../../src/components'
import { HelpProvider, useHelp } from '../../src/components/Help/HelpProvider'
import { HelpSearch } from '../../src/components/Help/HelpSearch'
import { HelpLink } from '../../src/components/Help/HelpLink'
import { HelpArticleContent } from '../../src/components/Help/HelpArticleContent'
import type { GalleryEntry } from '../catalog-types'
import { componentEntry, Specimen } from './shared'

const articles = [
  { key: 'gallery.start', title: 'Getting started', route: '' },
  { key: 'gallery.shortcuts', title: 'Keyboard shortcuts', route: '' },
]

function WithHelp({ children }: { children: ReactNode }) {
  return <HelpProvider scope="gallery:member:north:session">{children}</HelpProvider>
}
function HelpControls() {
  const help = useHelp()
  return <div className="gallery-row">
    <Button label="Open Help panel" onClick={() => help?.openPanel()} data-gallery-action="help-panel-open" />
    <Button label="Read an article" onClick={() => help?.openPanel('gallery.start')} data-gallery-action="help-article-open" />
    <HelpLink article="gallery.start">Getting started</HelpLink>
  </div>
}
function ProviderFixture() {
  return <WithHelp><Specimen title="Scoped Help provider">
    <p>Help opens only authorized content, cancels stale reads and does not record checklist or guide progress.</p>
    <HelpControls />
  </Specimen></WithHelp>
}
function PanelFixture() {
  return <WithHelp><Specimen title="Help article drawer">
    <p>The content-only drawer renders safe article HTML, a table of contents and retry controls.</p>
    <HelpControls />
  </Specimen></WithHelp>
}
function SearchFixture() {
  return <WithHelp><Specimen title="Authorized Help list">
    <HelpSearch items={articles} />
  </Specimen></WithHelp>
}
function LinkFixture() {
  return <WithHelp><Specimen title="Contextual Help links">
    <HelpLink article="gallery.start">Getting started</HelpLink>
    <HelpLink article="gallery.start" authorizedOnly>Server-authorized article</HelpLink>
  </Specimen></WithHelp>
}
function ArticleFixture() {
  return <Specimen title="First-party article content"><HelpArticleContent idPrefix="gallery-article-" html={'<h2 id="start">Getting started</h2><p>Use the <strong>workspace</strong> to find people and teams.</p><ol><li>Open the directory.</li><li>Choose a team.</li></ol><h3 id="shortcuts">Keyboard shortcuts</h3><p>Press <code>Control K</code> to search. <a href="#start">Return to the beginning</a>.</p><script>unsafe()</script>'} /></Specimen>
}

export const helpEntries: GalleryEntry[] = [
  componentEntry('help-provider', 'Help provider', 'Help/HelpProvider.tsx', ['HelpProvider'], ProviderFixture,
    { interactions: [{ id: 'provider-panel', label: 'Open content-only Help panel', selector: '[data-gallery-action="help-panel-open"]' }] }),
  componentEntry('help-panel', 'Help panel', 'Help/HelpPanel.tsx', ['HelpPanel'], PanelFixture,
    { interactions: [{ id: 'help-panel-open', label: 'Open Help article', selector: '[data-gallery-action="help-article-open"]' }] }),
  componentEntry('help-search', 'Authorized Help search', 'Help/HelpSearch.tsx', ['HelpSearch'], SearchFixture),
  componentEntry('help-link', 'Contextual Help link', 'Help/HelpLink.tsx', ['HelpLink'], LinkFixture),
  componentEntry('help-article-content', 'Help article content', 'Help/HelpArticleContent.tsx', ['HelpArticleContent'], ArticleFixture),
]
