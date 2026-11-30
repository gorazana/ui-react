import { parseStrictJSON } from '../lib/ui/contract'
import { UITransport, UINavigationHistory, type RequestTicket } from '../lib/ui/transport'
import { fieldAccess, sameBinding, safeLocalURL } from './bindings'
import { pageFields } from './content-model'
import type { RendererRegistry } from './registry'
import type { ActionControl, ActionInvocation, ActionOutcome, ListQuery, RawDocument, RendererDocument, RendererHost, RendererResponse, RendererSchema, SchemaRef } from './types'

export class RendererRequestError extends Error {
  constructor(message: string, readonly status?: number) { super(message); this.name = 'RendererRequestError' }
}
export interface SessionSnapshot {
  document: RendererDocument | null
  pending: readonly string[]
  error: string | null
}

function equalRef(a: SchemaRef, b: SchemaRef) { return a.id === b.id && a.version === b.version }
function refFromEnvelope(raw: string): SchemaRef {
  const value = parseStrictJSON(raw)
  if (value === null || typeof value !== 'object' || !('schemaRef' in value)) throw new Error('Missing UI response identity')
  const ref = value.schemaRef
  if (!ref || typeof ref !== 'object' || !('id' in ref) || typeof ref.id !== 'string' || !ref.id ||
    !('version' in ref) || (ref.version !== 1 && ref.version !== 2)) throw new Error('Invalid UI response identity')
  return ref as SchemaRef
}

/** One coordinator per browsing context; host hooks are trusted application code. */
export class RendererRuntime {
  readonly transport = new UITransport<RendererResponse>(() => { throw new Error('Use the application concrete decoder') })
  readonly history = new UINavigationHistory()
  private readonly sessions = new Map<string, RendererSession>()
  private readonly listeners = new Set<() => void>()
  private children: readonly RendererSession[] = []
  private navigation?: AbortController
  private serial = 0
  private scope: string | null = null

  constructor(readonly registry: RendererRegistry, readonly host: RendererHost) {}
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  drawers = () => this.children
  private emit() { for (const listener of this.listeners) listener() }

  /** Call on an accepted server navigation, including the initial document.
   * A response still awaiting router acceptance must not call this entry point.
   */
  async acceptNavigation(raw: string): Promise<RendererSession> {
    this.invalidate()
    const controller = new AbortController()
    this.navigation = controller
    const ref = refFromEnvelope(raw)
    const loaded = await this.host.loadSchema(ref, controller.signal)
    if (controller.signal.aborted) throw new DOMException('Superseded navigation', 'AbortError')
    const document = this.decode({ schema: loaded.raw, response: raw, pageID: loaded.pageID })
    if (!equalRef(document.response.schemaRef, ref)) throw new Error('Navigation response identity changed')
    return this.installNavigation(document)
  }

  /** Useful for an application SSR/bootstrap adapter that already fetched the
   * authorized schema. Both raw values still pass generated strict decoders. */
  acceptDocument(raw: RawDocument): RendererSession {
    this.invalidate()
    return this.installNavigation(this.decode(raw))
  }

  private installNavigation(document: RendererDocument): RendererSession {
    const context = document.response.controls.context
    // Clear all previous page and overlay state before publishing the next one.
    for (const session of this.sessions.values()) session.dispose()
    this.sessions.clear()
    this.children = []
    // Pending overlays have tickets before their sessions exist. Even a
    // same-scope navigation must cancel those previous page incarnations.
    this.transport.invalidate()
    this.transport.activate(context.scope)
    this.scope = context.scope
    this.transport.close(context.instance)
    const session = this.createSession(document.schema, context.instance)
    this.transport.seedNavigation(document.response)
    // Only valid server scope hints are eligible for Inertia history headers.
    if (/^s1\.[0-9a-f]{64}$/.test(context.scope)) this.history.acceptNavigation(context.scope)
    this.emit()
    return session
  }

  decode(raw: RawDocument): RendererDocument {
    const schema = this.host.decodeSchema(raw.schema)
    const response = this.host.decodeResponse(raw.response, raw.pageID)
    if (schema.page.id !== raw.pageID || !equalRef(schema.ref, response.schemaRef)) throw new Error('UI schema/response mismatch')
    this.registry.verify(schema)
    this.validateResponse(response)
    return { schema, response }
  }

  validateResponse(response: RendererResponse) {
    for (const action of [...response.controls.page, ...response.controls.bulk,
      ...response.controls.records.flatMap(row => row.actions), ...response.controls.named.map(item => item.action)]) {
      this.registry.options('action', action.type, action.options)
    }
  }

  private createSession(schema: RendererSchema, instance: string): RendererSession {
    if (this.sessions.has(instance)) throw new Error(`Duplicate page instance: ${instance}`)
    const session = new RendererSession(this, schema, instance)
    this.sessions.set(instance, session)
    return session
  }

  invalidate() {
    this.navigation?.abort()
    this.navigation = undefined
    this.scope = null
    this.transport.invalidate()
    for (const session of this.sessions.values()) session.dispose()
    this.sessions.clear()
    this.children = []
    this.emit()
  }

  async permitNavigation(): Promise<boolean> {
    for (const session of this.sessions.values()) if (!await session.permitNavigation()) return false
    return true
  }

  async openDrawer(parent: RendererSession, action: ActionControl): Promise<boolean> {
    if (!this.host.openDrawer) throw new Error('Drawer host adapter is unavailable')
    const document = parent.requireDocument()
    const instance = `drawer:${++this.serial}`
    const ticket = this.transport.begin(instance)
    let adopted = false
    try {
      const raw = await this.host.openDrawer(action, document, ticket)
      if (ticket.signal.aborted || this.scope !== document.response.controls.context.scope || parent.getSnapshot().document !== document) return false
      const decoded = this.decode(raw)
      if (decoded.schema.page.id !== action.destination?.page) throw new Error('Drawer destination mismatch')
      const child = this.createSession(decoded.schema, instance)
      const result = this.transport.accept(ticket, decoded.response, decoded.schema.ref.id)
      if (result !== 'accepted') { child.dispose(); this.sessions.delete(instance); throw new Error(`Drawer response rejected: ${result}`) }
      this.children = [...this.children, child]
      adopted = true
      this.emit()
      return true
    } finally { this.transport.finish(ticket); if (!adopted) this.transport.close(instance) }
  }

  async closeDrawer(instance: string, force = false): Promise<boolean> {
    const session = this.sessions.get(instance)
    if (!session || (!force && !await session.permitNavigation())) return false
    session.dispose()
    this.sessions.delete(instance)
    this.transport.close(instance)
    this.children = this.children.filter(child => child.instance !== instance)
    this.emit()
    return true
  }

  async loadRelated(parent: RendererSession, related: Parameters<NonNullable<RendererHost['related']>>[0], signal?: AbortSignal): Promise<RendererSession> {
    if (!this.host.related) throw new Error('Related-list host adapter is unavailable')
    const document = parent.requireDocument()
    const instance = `related:${++this.serial}`
    const ticket = this.transport.begin(instance)
    const abort = () => this.transport.close(instance)
    signal?.addEventListener('abort', abort, { once: true })
    if (signal?.aborted) abort()
    let adopted = false
    try {
      const raw = await this.host.related(related, document, ticket)
      if (ticket.signal.aborted || parent.getSnapshot().document !== document) throw new DOMException('Related list superseded', 'AbortError')
      const decoded = this.decode(raw)
      if (decoded.schema.page.id !== related.page || decoded.schema.page.resource !== related.resource || decoded.schema.page.kind !== 'list') throw new Error('Related list mismatch')
      const child = this.createSession(decoded.schema, instance)
      const result = this.transport.accept(ticket, decoded.response, decoded.schema.ref.id)
      if (result !== 'accepted') { child.dispose(); this.sessions.delete(instance); throw new Error(`Related response rejected: ${result}`) }
      adopted = true
      return child
    } finally {
      signal?.removeEventListener('abort', abort)
      this.transport.finish(ticket)
      if (!adopted) this.transport.close(instance)
    }
  }

  closeRelated(child: RendererSession): void {
    if (this.sessions.get(child.instance) !== child) return
    child.dispose()
    this.sessions.delete(child.instance)
  }
}

export class RendererSession {
  private snapshot: SessionSnapshot = { document: null, pending: [], error: null }
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void
  private guard: (() => Promise<boolean>) | null = null
  private queryTicket?: RequestTicket
  private disposed = false
  constructor(readonly runtime: RendererRuntime, readonly schema: RendererSchema, readonly instance: string) {
    this.unsubscribe = runtime.transport.subscribe((id, response) => {
      if (id !== instance) return
      this.snapshot = { document: response ? { schema, response } : null, pending: response ? this.snapshot.pending : [], error: null }
      this.emit()
    })
  }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  getSnapshot = () => this.snapshot
  private emit() { for (const listener of this.listeners) listener() }
  private update(change: Partial<SessionSnapshot>) { if (!this.disposed) { this.snapshot = { ...this.snapshot, ...change }; this.emit() } }
  requireDocument() { if (!this.snapshot.document) throw new Error('Page is no longer available'); return this.snapshot.document }
  setGuard(guard: (() => Promise<boolean>) | null): () => void { this.guard = guard; return () => { if (this.guard === guard) this.guard = null } }
  permitNavigation(): Promise<boolean> { return this.guard?.() ?? Promise.resolve(true) }
  dispose() {
    if (this.disposed) return
    this.runtime.transport.close(this.instance)
    this.unsubscribe()
    this.guard = null
    this.snapshot = { document: null, pending: [], error: null }
    this.emit()
    this.disposed = true
  }

  private adopt(ticket: RequestTicket, raw: string): boolean {
    if (ticket.signal.aborted || this.disposed) return false
    const response = this.runtime.host.decodeResponse(raw, this.schema.page.id)
    if (!equalRef(response.schemaRef, this.schema.ref)) {
      this.runtime.transport.close(this.instance)
      const message = 'Page definition changed; reload the page'
      this.update({ error: message })
      throw new Error(message)
    }
    this.runtime.validateResponse(response)
    const result = this.runtime.transport.accept(ticket, response, this.schema.ref.id)
    if (result === 'context_mismatch') throw new Error('UI response context mismatch')
    return result === 'accepted'
  }
  private failure(error: unknown, ticket?: RequestTicket) {
    if (ticket?.signal.aborted || this.disposed) return
    if (error instanceof RendererRequestError && [401, 403].includes(error.status ?? 0)) this.runtime.invalidate()
    else this.update({ error: error instanceof Error ? error.message : 'The request failed. Try again.' })
  }

  async query(query: ListQuery): Promise<boolean> {
    const adapter = this.runtime.host.list
    if (!adapter) throw new Error('List host adapter is unavailable')
    const document = this.requireDocument()
    if (this.queryTicket) this.runtime.transport.cancel(this.queryTicket)
    const ticket = this.runtime.transport.begin(this.instance)
    this.queryTicket = ticket
    this.update({ pending: [...this.snapshot.pending.filter(key => key !== 'query'), 'query'], error: null })
    try { return this.adopt(ticket, await adapter.query(query, document, ticket)) }
    catch (error) { this.failure(error, ticket); return false }
    finally {
      this.runtime.transport.finish(ticket)
      if (this.queryTicket === ticket) { this.queryTicket = undefined; this.update({ pending: this.snapshot.pending.filter(key => key !== 'query') }) }
    }
  }

  async saveView(name: string, query: ListQuery): Promise<boolean> {
    const adapter = this.runtime.host.list
    if (!adapter?.saveView || !name.trim()) throw new Error('Saved view adapter is unavailable')
    if (this.snapshot.pending.includes('view')) return false
    const ticket = this.runtime.transport.begin(this.instance)
    this.update({ pending: [...this.snapshot.pending, 'view'], error: null })
    try { return this.adopt(ticket, await adapter.saveView({ name: name.trim(), query }, this.requireDocument(), ticket)) }
    catch (error) { this.failure(error, ticket); return false }
    finally { this.runtime.transport.finish(ticket); this.update({ pending: this.snapshot.pending.filter(key => key !== 'view') }) }
  }

  async deleteView(id: string): Promise<boolean> {
    const adapter = this.runtime.host.list
    const document = this.requireDocument()
    if (!adapter?.deleteView || !adapter.state(document).views.some(view => view.id === id)) throw new Error('Saved view is unavailable')
    if (this.snapshot.pending.includes('view')) return false
    const ticket = this.runtime.transport.begin(this.instance)
    this.update({ pending: [...this.snapshot.pending, 'view'], error: null })
    try { return this.adopt(ticket, await adapter.deleteView(id, document, ticket)) }
    catch (error) { this.failure(error, ticket); return false }
    finally { this.runtime.transport.finish(ticket); this.update({ pending: this.snapshot.pending.filter(key => key !== 'view') }) }
  }

  currentAction(action: ActionControl, invocation: ActionInvocation = {}): ActionControl | undefined {
    const document = this.snapshot.document
    if (!document) return undefined
    const controls = document.response.controls
    const actions = invocation.namedSlot ? controls.named.filter(item => item.slot === invocation.namedSlot && item.key === invocation.recordKey).map(item => item.action)
      : invocation.keys ? controls.bulk
        : invocation.recordKey ? controls.records.find(record => record.key === invocation.recordKey)?.actions ?? []
          : controls.page
    return actions.find(current => current.id === action.id && current.type.id === action.type.id && current.type.version === action.type.version)
  }

  async execute(action: ActionControl, invocation: ActionInvocation = {}): Promise<ActionOutcome | null> {
    if (this.snapshot.pending.includes('action')) return null
    const document = this.snapshot.document
    const current = this.currentAction(action, invocation)
    if (!document || !current?.enabled || !current.target) return null
    if (current.destination) {
      const permitted = await this.runtime.permitNavigation()
      if (!permitted || this.snapshot.document !== document || this.snapshot.pending.includes('action')) return null
    }
    const latest = this.currentAction(current, invocation)
    if (!latest?.enabled || !latest.target) return null
    const endpoint = this.runtime.host.resolveRoute(latest.target)
    safeLocalURL(endpoint.url)
    if (invocation.keys) {
      const keys = new Set(invocation.keys)
      const visible = new Set(document.response.controls.records.map(row => row.key))
      if (!keys.size || keys.size !== invocation.keys.length || keys.size > (latest.maxIds ?? 0) || [...keys].some(key => !visible.has(key))) throw new Error('Invalid bulk selection')
    }
    if (invocation.export) {
      if (latest.type.id !== 'react.action.export' || document.schema.page.kind !== 'list' || invocation.keys || invocation.recordKey || invocation.namedSlot) throw new Error('Invalid export invocation')
      const allowed = new Set((document.schema.page.list.columns ?? []).map(column => column.id))
      const columns = new Set(invocation.export.columns)
      if (!columns.size || columns.size !== invocation.export.columns.length || [...columns].some(column => !allowed.has(column))) throw new Error('Invalid export columns')
      if (invocation.export.keys) {
        const keys = new Set(invocation.export.keys)
        const visible = new Set(document.response.controls.records.map(row => row.key))
        if (!keys.size || keys.size > 1000 || keys.size !== invocation.export.keys.length || [...keys].some(key => !visible.has(key))) throw new Error('Invalid export selection')
      }
      invocation = { ...invocation, export: { columns: [...columns], ...(invocation.export.keys ? { keys: [...invocation.export.keys] } : {}) } }
    }
    if (invocation.input) {
      const fields = pageFields(this.schema)
      invocation = { ...invocation, input: { model: invocation.input.model, values: invocation.input.values.filter(item => {
        const field = fields.find(field => field.input && sameBinding(field.input, item.binding))
        if (!field || item.binding.model !== invocation.input!.model) return false
        const access = fieldAccess(document, field.id)
        return access.visible && access.writable
      }) } }
    }
    if (latest.destination?.surface === 'drawer') {
      try { return await this.runtime.openDrawer(this, latest) ? { kind: 'navigation' } : null }
      catch (error) { this.failure(error); return null }
    }
    const ticket = this.runtime.transport.begin(this.instance)
    this.update({ pending: [...this.snapshot.pending, 'action'], error: null })
    try {
      const result = await this.runtime.host.execute({ ...document, ...invocation, action: latest, endpoint, ticket })
      if (ticket.signal.aborted || this.disposed) return null
      if (result.kind === 'response') return this.adopt(ticket, result.raw) ? result : null
      if (result.kind === 'download' && latest.type.id !== 'react.action.export') throw new Error('Unexpected command download')
      return result
    } catch (error) { this.failure(error, ticket); return null }
    finally { this.runtime.transport.finish(ticket); this.update({ pending: this.snapshot.pending.filter(key => key !== 'action') }) }
  }
}
