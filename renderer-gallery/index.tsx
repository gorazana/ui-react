import { mount, params } from './mount'
import { kinds } from './host'
const kind = params.get('kind') ?? 'list'
function galleryURL(item: string, theme = document.documentElement.dataset.uiTheme) {
  const query = new URLSearchParams({ kind: item })
  if (theme) query.set('theme', theme)
  return '/?' + query
}
const title = (value: string) => value.replace(/_/g, ' ').replace(/^./, char => char.toUpperCase())
void mount(kind, <nav className="renderer-nav" aria-label="Renderer gallery"><details><summary>Renderer gallery</summary>
  {kinds.map(item => <a key={item} aria-current={item === kind ? 'page' : undefined} href={galleryURL(item)}>{title(item)}</a>)}
  {['light', 'dark'].map(theme => <a key={theme} href={galleryURL(kind, theme)}>{title(theme)} theme</a>)}
</details></nav>)
