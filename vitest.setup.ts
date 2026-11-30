import '@testing-library/jest-dom/vitest'
import { beforeEach } from 'vitest'
import { syncServerRoutes } from './src/lib/server_routes'

// Component unit tests provide synthetic server roles without booting Go.
const serverRoutes = {
  'locale.update': { name: 'test.locale.update', method: 'post', path: '/locale' },
  'auth.login': { name: 'test.auth.login', method: 'get', path: '/login' },
  'auth.logout': { name: 'test.auth.logout', method: 'post', path: '/logout' },
  'auth.account': { name: 'test.auth.account', method: 'get', path: '/account' },
  'auth.register': { name: 'test.auth.register', method: 'get', path: '/register' },
  'auth.password_change': { name: 'test.auth.password_change', method: 'get', path: '/password/change' },
  'auth.password_update': { name: 'test.auth.password_update', method: 'post', path: '/account/password' },
  'auth.password_recovery': { name: 'test.auth.password_recovery', method: 'get', path: '/forgot-password' },
  'help.checklist': { name: 'test.help.checklist', method: 'get', path: '/api/help/checklist' },
  'help.guide': { name: 'test.help.guide', method: 'get', path: '/api/help/guides/{key}' },
  'help.article': { name: 'test.help.article', method: 'get', path: '/api/help/articles/{key}' },
  'help.search': { name: 'test.help.search', method: 'get', path: '/api/help/search' },
  'help.progress': { name: 'test.help.progress', method: 'post', path: '/api/help/progress' },
  'help.article_page': { name: 'test.help.article_page', method: 'get', path: '/help/{article}' },
  'search.page': { name: 'test.search.page', method: 'get', path: '/search' },
  'search.palette': { name: 'test.search.palette', method: 'get', path: '/api/search' },
}
syncServerRoutes(serverRoutes)
beforeEach(() => syncServerRoutes(serverRoutes))

if (typeof window !== 'undefined') {
  if (!window.PointerEvent) {
    // @ts-expect-error jsdom lacks PointerEvent
    window.PointerEvent = class PointerEvent extends MouseEvent {
      pointerId: number
      pointerType: string
      constructor(type: string, params: PointerEventInit = {}) {
        super(type, params)
        this.pointerId = params.pointerId ?? 1
        this.pointerType = params.pointerType ?? 'mouse'
      }
    }
  }

  if (typeof HTMLCanvasElement !== 'undefined' && !HTMLCanvasElement.prototype.getContext) {
    HTMLCanvasElement.prototype.getContext = () => null
  }
}

// Unit tests render without a page: t() reads every module's English catalogue.
import { setDefaultMessages } from './src/lib/messages'
import english from './src/lang/en.json'
const defaults = Object.fromEntries(Object.entries(english).map(([key, value]) => [`core.${key}`, value]))
setDefaultMessages(defaults)

// Unit-only stand-in for the production same-origin external CSS file. Geometry
// code never creates a style element; jsdom does not load linked CSS itself.
const geometryStyle = document.createElement('style')
geometryStyle.textContent = '.ui-kit-geometry-sentinel { --ui-kit-geometry-ready: 1; }'
document.head.append(geometryStyle)
if (geometryStyle.sheet) Object.defineProperty(geometryStyle.sheet, 'href', { value: new URL('/test-kit.css', document.URL).href })
