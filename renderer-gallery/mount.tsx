import { createRoot } from 'react-dom/client'
import type { ReactNode } from 'react'
import { RendererRuntime } from '../src/renderers/runtime'
import { createReactRegistry } from '../src/renderers/default-registry'
import { RendererSurface } from '../src/renderers/DescribedPage'
import { setDefaultMessages } from '../src/lib/messages'
import english from '../src/lang/en.json'
import { host, openDocument } from './host'
import '../src/styles/kit.css'
import './gallery.css'

export const params = new URLSearchParams(location.search)
const theme = params.get('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
document.documentElement.dataset.uiTheme = theme === 'dark' ? 'dark' : 'light'
document.documentElement.dataset.uiDensity = 'standard'
setDefaultMessages(Object.fromEntries(Object.entries(english).map(([key, value]) => ['core.' + key, value])))
export async function mount(kind: string, navigation?: ReactNode) {
  const root = createRoot(document.getElementById('root')!)
  try {
    const session = new RendererRuntime(createReactRegistry(), host).acceptDocument(await openDocument(kind, params))
    document.title = session.schema.page.title.key + ' · Gorazana'
    root.render(<>{navigation}<main className="renderer-frame"><RendererSurface session={session} withLayout={false} /></main></>)
  } catch (error) {
    root.render(<main><h1>Page unavailable</h1><p role="alert">{error instanceof Error ? error.message : 'Unable to load the described page'}</p></main>)
  }
}
