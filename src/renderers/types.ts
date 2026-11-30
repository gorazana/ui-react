import type { ReactNode } from 'react'
import type * as Wire from './generated/wire'
import type { RequestTicket } from '../lib/ui/transport'

/** Type erasure occurs only AFTER the application's generated strict decoder.
 * This is the in-memory rendering interface, not another JSON decoder/schema.
 * A selected plugin supplies its own concrete options decoder and catalogue hash.
 */
type Extensible<T> = T extends { type: Wire.TypeRef; options: unknown }
  ? { [K in keyof T as K extends 'type' | 'options' ? never : K]: Extensible<T[K]> } & { type: Wire.TypeRef; options: unknown }
  : T extends readonly (infer Item)[] ? Extensible<Item>[]
    : T extends object ? { [K in keyof T]: Extensible<T[K]> } : T

export type RendererSchema = Extensible<Wire.PageSchema>
export type RendererPage = RendererSchema['page']
export type FieldDescription = Extensible<Wire.Field>
export type ColumnDescription = Extensible<Wire.Column>
export type FilterDescription = Extensible<Wire.Filter>
export type WidgetDescription = Extensible<Wire.Widget>
export type ContentDescription = Extensible<Wire.Content>
export type SectionDescription = Extensible<Wire.Section>
export type ActionControl = Extensible<Wire.ActionControl>
export type Controls = Extensible<Wire.Controls>
export type Binding = Wire.Binding
export type Message = Wire.Message
export type TypeRef = Wire.TypeRef
export type SchemaRef = Wire.SchemaRef
export type FieldAccess = Wire.FieldAccess
export type FieldError = Wire.FieldError
export type Sort = Wire.Sort
export type RelatedList = Wire.RelatedList

export interface RendererResponse<D = unknown> {
  schemaRef: SchemaRef
  data: D
  controls: Controls
  fieldErrors: FieldError[]
}

export interface RendererDocument<D = unknown> {
  schema: RendererSchema
  response: RendererResponse<D>
}

export interface BindingValue { binding: Binding; value: unknown }
export interface InputSubmission { model: string; values: readonly BindingValue[] }
export interface FilterValue { id: string; operator: Wire.Operator; value: string }
/** Host-facing presentation state, adapted explicitly from a generated DTO. */
export interface ListQuery {
  search: string
  filters: FilterValue[]
  sort: Sort[]
  page: number
  cursor?: string
  limit: number
  columns: string[]
}
export interface SavedView { id: string; name: string; query: ListQuery }
export interface ListPresentation {
  query: ListQuery
  pagination: { mode: Wire.PagingMode; limit: number; page?: number; nextCursor?: string | null; total?: number }
  views: readonly SavedView[]
}
export interface ActionInvocation {
  recordKey?: string
  keys?: readonly string[]
  /** Projection for an authorized page export. Omit keys to export the
   * committed server query; selected keys stay separate from bulk commands. */
  export?: { columns: readonly string[]; keys?: readonly string[] }
  input?: InputSubmission
  namedSlot?: string
}
export type ActionOutcome = { kind: 'response'; raw: string } | { kind: 'navigation' } | { kind: 'download' }
export interface ResolvedEndpoint { url: string; method: 'get' | 'post' | 'put' | 'patch' | 'delete' }
export interface RawDocument { schema: string; response: string; pageID: string }

/** One application-owned adapter. Every wire value passes concrete generated
 * decoders; neither arbitrary JSON nor inferred DTO/property names are accepted.
 * Server policy/CSRF remain mandatory in every implementation of these methods.
 */
export interface RendererHost {
  decodeSchema(raw: string): RendererSchema
  decodeResponse(raw: string, pageID: string): RendererResponse
  /** Resolve an authorized schema reference to its generated page/variant map. */
  loadSchema(ref: SchemaRef, signal: AbortSignal): Promise<{ raw: string; pageID: string }>
  resolveRoute(target: Wire.ResolvedRoute): ResolvedEndpoint
  execute(request: ActionInvocation & RendererDocument & {
    action: ActionControl; endpoint: ResolvedEndpoint; ticket: RequestTicket
  }): Promise<ActionOutcome>
  /** Queries are bounded server requests. The adapter owns URL parameter names. */
  list?: {
    state(document: RendererDocument): ListPresentation
    query(query: ListQuery, document: RendererDocument, ticket: RequestTicket): Promise<string>
    saveView?(view: { name: string; query: ListQuery }, document: RendererDocument, ticket: RequestTicket): Promise<string>
    deleteView?(id: string, document: RendererDocument, ticket: RequestTicket): Promise<string>
  }
  openDrawer?(action: ActionControl, document: RendererDocument, ticket: RequestTicket): Promise<RawDocument>
  related?(list: RelatedList, document: RendererDocument, ticket: RequestTicket): Promise<RawDocument>
  /** Binary uploads are host operations; the result is a concrete, validated
   * FileValue (or array) from the application's generated upload DTO decoder. */
  upload?(files: readonly File[], field: FieldDescription, document: RendererDocument, ticket: RequestTicket): Promise<unknown>
  translate?(message: Message): string
  locale?: string
  locales?: readonly string[]
  timeZone?: string
  /** Optional shell only; modules cannot inject markup through descriptions. */
  layout?(kind: Wire.LayoutKind, children: ReactNode): ReactNode
}

export interface FieldRenderProps<O = unknown> {
  field: FieldDescription
  options: O
  id: string
  value: unknown
  label: string
  error?: string
  disabled: boolean
  required: boolean
  displayOnly?: boolean
  onUploadBusy?(busy: boolean): void
  onChange(value: unknown): void
}
export interface ColumnRenderProps<O = unknown> {
  column: ColumnDescription; options: O; value: unknown; label: string; locale: string; timeZone: string
}
export interface FilterRenderProps<O = unknown> {
  filter: FilterDescription; options: O; value: string; label: string; id: string; onChange(value: string): void
}
export interface WidgetRenderProps<O = unknown> {
  widget: WidgetDescription; options: O; label: string; data: unknown
}
export interface WorkspaceRenderProps<O = unknown> {
  options: O; data: unknown; label: string
}
