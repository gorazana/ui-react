import { createRoot } from 'react-dom/client'
import { createInertiaApp } from '@inertiajs/react'
import { useEffect, useState, type MouseEvent } from 'react'
import { Button, Glyph } from '../src/components'
import { setDefaultMessages, syncI18n } from '../src/lib/messages'
import { syncServerRoutes } from '../src/lib/server_routes'
import { syncTablePreferences } from '../src/lib/tablePreferences'
import { galleryShell } from './fixtures/layouts'
import { entries } from './catalog'
import english from '../src/lang/en.json'
import french from '../src/lang/fr.json'
import type { ClientRouteView, I18nView } from '../src/types/generated'
import type { SharedProps } from '../src/types/page'
import type { GalleryEntry } from './catalog-types'
import '../src/styles/kit.css'
import './gallery.css'

const search = new URLSearchParams(window.location.search)
const theme = search.get('theme') === 'dark' ? 'dark' : 'light'
const locale = search.get('locale') === 'fr' ? 'fr' : 'en'
document.documentElement.dataset.uiTheme = theme
document.documentElement.dataset.uiDensity = 'standard'
const messages = Object.fromEntries(Object.entries(locale === 'fr' ? french : english).map(([key, value]) => [`core.${key}`, value]))
setDefaultMessages(messages)
const i18n: I18nView = { locale, timeZone: 'UTC', dateFormat: 'medium', numberFormat: locale, weekStart: 1, locales: ['en', 'fr'], messages }
const roles: Record<string, [string, string]> = {
  'locale.update': ['post', '/locale'], 'auth.login': ['get', '/login'],
  'auth.logout': ['post', '/logout'], 'auth.account': ['get', '/account'],
  'auth.register': ['get', '/register'], 'auth.password_change': ['get', '/password/change'],
  'auth.password_update': ['post', '/account/password'], 'auth.password_recovery': ['get', '/forgot-password'],
  'help.checklist': ['get', '/api/help/checklist'], 'help.guide': ['get', '/api/help/guides/{key}'],
  'help.article': ['get', '/api/help/articles/{key}'], 'help.search': ['get', '/api/help/search'],
  'help.progress': ['post', '/api/help/progress'], 'help.article_page': ['get', '/help/{article}'],
  'search.page': ['get', '/search'], 'search.palette': ['get', '/api/search'],
}
const urls: Record<string, ClientRouteView> = Object.fromEntries(Object.entries(roles).map(([alias, [method, path]]) => [alias, { name: `gallery.${alias}`, method, path }]))
const props: SharedProps = {
  csrf_token: 'gallery-synthetic-csrf', shell: galleryShell(theme), crumbs: [],
  notice: null, errors: {}, message: '', old: {}, urls, title: 'Component gallery',
  product: { name: 'Gorazana', tenantLabel: 'Organisation', tenantLabelPlural: 'Organisations' }, i18n,
}
syncI18n(i18n, props.product)
syncServerRoutes(urls)
syncTablePreferences(props.shell)

declare global {
  interface Window {
    __GORAZANA_GALLERY__: { ready: boolean; fixture: string | null; theme: string; entries: Omit<GalleryEntry, 'render'>[] }
  }
}
window.__GORAZANA_GALLERY__ = { ready: false, fixture: search.get('fixture'), theme, entries: entries.map(({ render: _render, ...entry }) => entry) }

function fixtureURL(id: string, nextTheme = theme, mode = 'desktop') {
  return `/?fixture=${encodeURIComponent(id)}&theme=${nextTheme}&viewport=${mode}&locale=${locale}`
}

function openPreview(event: MouseEvent<HTMLAnchorElement>, viewport: string) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const dimensions = viewport === 'phone' ? 'width=390,height=844' : 'width=1366,height=900'
  const preview = window.open(event.currentTarget.href, `gorazana-gallery-${viewport}`, `popup,${dimensions}`)
  if (preview) {
    preview.opener = null
    preview.focus()
    event.preventDefault()
  }
}

function Gallery() {
  const selected = entries.find(entry => entry.id === search.get('fixture'))
  const [query, setQuery] = useState('')
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth)
  useEffect(() => {
    window.__GORAZANA_GALLERY__.ready = true
    document.body.dataset.galleryReady = 'true'
    const updateViewport = () => setViewportWidth(window.innerWidth)
    window.addEventListener('resize', updateViewport)
    return () => window.removeEventListener('resize', updateViewport)
  }, [])
  if (selected) {
    const Fixture = selected.render
    document.title = `${selected.label} · Gorazana gallery`
    if (selected.fullPage) return <><nav className="gallery-return" aria-label="Gallery navigation"><a href={`/?theme=${theme}`}>Component gallery</a></nav><Fixture /></>
    return <main className="gallery-specimen" data-fixture={selected.id}>
      <header className="gallery-specimen-head"><a href={`/?theme=${theme}`}>← Component gallery</a><span>{theme} · {viewportWidth} px viewport</span></header>
      <h1>{selected.label}</h1>
      {selected.description && <p className="gallery-caption">{selected.description}</p>}
      <Fixture />
    </main>
  }
  const shown = entries.filter(entry => `${entry.label} ${entry.exports.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
  return <>
    <header className="gallery-header">
      <a className="gallery-wordmark" href="/"><img src="/brand/identity/mark.svg" width="30" height="30" alt="" />Gorazana <span>UI kit</span></a>
      <nav aria-label="Gallery appearance"><a aria-current={theme === 'light' ? 'page' : undefined} href="/?theme=light">Light</a><a aria-current={theme === 'dark' ? 'page' : undefined} href="/?theme=dark">Dark</a></nav>
    </header>
    <main className="gallery-main">
      <div className="gallery-intro"><p className="gallery-kicker">COMPONENT LIBRARY · PHASE 2</p><h1>Component gallery</h1><p>The shared components and layouts that make Gorazana feel familiar. Explore each specimen in light and dark, at phone and desktop widths.</p></div>
      <div className="gallery-index-head"><div><strong>{entries.length} specimens</strong><span>{new Set(entries.flatMap(entry => entry.exports)).size} named exports and aliases</span></div><label className="gallery-search">Find a component<input className="ui-field" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Fields, tables, layouts…" /></label></div>
      <p className="gallery-caption" id="gallery-preview-help">Variants open a preview window: phone at 390 × 844, desktop at 1366 × 900. Your browser may use a tab; each specimen shows its actual viewport width.</p>
      <div className="gallery-catalog">
        {shown.map(entry => <article className="gallery-card" key={entry.id} data-gallery-entry={entry.id}>
          <div className="gallery-card-heading"><span className="gallery-card-mark"><Glyph name={entry.fullPage ? 'desktop' : 'grid'} /></span><h2>{entry.label}</h2></div>
          <p>{entry.description ?? (entry.states?.length ? entry.states.slice(0, 3).join(' · ') : entry.exports.join(' · '))}</p>
          <div className="gallery-variants" role="group" aria-label={`${entry.label} variants`}>
            {(['light', 'dark'] as const).flatMap(nextTheme => ['desktop', 'phone'].map(viewport => <a key={`${nextTheme}-${viewport}`} href={fixtureURL(entry.id, nextTheme, viewport)} onClick={event => openPreview(event, viewport)} aria-describedby="gallery-preview-help">{nextTheme} · {viewport}</a>))}
          </div>
          <details><summary>Included components</summary><ul>{entry.exports.map(name => <li key={name}>{name}</li>)}</ul></details>
        </article>)}
      </div>
      {!shown.length && <p role="status">No components match “{query}”. <Button variant="text" label="Clear search" onClick={() => setQuery('')} /></p>}
    </main>
    <footer className="gallery-footer">Canonical tokens · React 19 · Inertia 3 <span>Gorazana component gallery</span></footer>
  </>
}

// The external entry module supplies synthetic page props directly. No inline
// bootstrap script or JSON-in-HTML payload is needed under the production policy.
void createInertiaApp({
  page: { component: 'Gallery', props: { ...props, errors: {} }, url: window.location.pathname + window.location.search, version: 'phase2', clearHistory: false, encryptHistory: false, rescuedProps: [], flash: {}, rememberedState: {} },
  resolve: () => Gallery,
  title: () => search.has('fixture') ? `${entries.find(entry => entry.id === search.get('fixture'))?.label ?? 'Component'} · Gorazana gallery` : 'Gorazana · Component gallery',
  progress: false,
  setup({ el, App, props: appProps }) { createRoot(el).render(<App {...appProps} />) },
})
