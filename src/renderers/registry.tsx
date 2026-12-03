import { createElement, lazy, Suspense, type ComponentType } from 'react'
import type { ActionControl, ColumnRenderProps, FieldRenderProps, FilterRenderProps, RendererSchema, TypeRef, WidgetRenderProps, WorkspaceRenderProps } from './types'

export type RendererFamily = 'field' | 'column' | 'filter' | 'widget' | 'action' | 'page'
export interface RendererTypeMetadata {
  ref: TypeRef
  family: string
  optionsContract: string
  minimumSchema: number
  secret?: boolean
}
export interface RendererManifest { kitId: string; buildId: string; contractDigest: string; schemaVersions: readonly number[]; types: readonly RendererTypeMetadata[] }
type Props = { field: FieldRenderProps; column: ColumnRenderProps; filter: FilterRenderProps; widget: WidgetRenderProps; page: WorkspaceRenderProps; action: { action: ActionControl } }
interface Entry {
  metadata: RendererTypeMetadata
  decodeOptions(raw: string): unknown
  component?: ComponentType<never>
}
const key = (ref: TypeRef) => `${ref.id}@${ref.version}`

/** Installed code is selected explicitly. Schemas never name an import path. */
export class RendererRegistry {
  private readonly entries = new Map<string, Entry>()
  private sealed = false
  constructor(readonly manifest: RendererManifest) {}

  register<F extends RendererFamily, O>(family: F, ref: TypeRef, optionsContract: string,
    decodeOptions: (raw: string) => O,
    renderer?: ComponentType<Omit<Props[F], 'options'> & { options: O }>,
  ): this {
    if (this.sealed) throw new Error('Renderer registry is frozen')
    const selected = this.manifest.types.find(type => key(type.ref) === key(ref))
    if (!selected || selected.family !== family || selected.optionsContract !== optionsContract) throw new Error(`Unselected renderer contract: ${key(ref)}`)
    if (this.entries.has(key(ref))) throw new Error(`Duplicate renderer: ${key(ref)}`)
    if (family !== 'action' && !renderer) throw new Error(`Missing renderer: ${key(ref)}`)
    this.entries.set(key(ref), { metadata: selected, decodeOptions, component: renderer as ComponentType<never> | undefined })
    return this
  }

  registerLazy<F extends Exclude<RendererFamily, 'action'>, O>(family: F, ref: TypeRef, optionsContract: string,
    decodeOptions: (raw: string) => O,
    load: () => Promise<{ default: ComponentType<Omit<Props[F], 'options'> & { options: O }> }>,
  ): this {
    return this.register(family, ref, optionsContract, decodeOptions, lazy(load))
  }

  freeze(): this {
    for (const type of this.manifest.types) if (!this.entries.has(key(type.ref))) throw new Error(`Missing installed renderer: ${key(type.ref)}`)
    this.sealed = true
    return this
  }

  metadata(ref: TypeRef): RendererTypeMetadata {
    const entry = this.entries.get(key(ref))
    if (!entry) throw new Error(`Unavailable renderer: ${key(ref)}`)
    return entry.metadata
  }

  options<O = unknown>(family: RendererFamily, ref: TypeRef, options: unknown): O {
    const entry = this.entries.get(key(ref))
    if (!entry || entry.metadata.family !== family) throw new Error(`Unavailable ${family} renderer: ${key(ref)}`)
    return entry.decodeOptions(JSON.stringify(options)) as O
  }

  render<F extends Exclude<RendererFamily, 'action'>>(family: F, ref: TypeRef, props: Props[F]) {
    const entry = this.entries.get(key(ref))
    const options = this.options(family, ref, props.options)
    if (!entry?.component) throw new Error(`Unavailable renderer: ${key(ref)}`)
    return <Suspense fallback={<span role="status" className="ui-help">Loading…</span>}>
      {createElement(entry.component as ComponentType<{ options: unknown }>, { ...props, options })}
    </Suspense>
  }

  verify(schema: RendererSchema): void {
    if (!this.sealed) throw new Error('Freeze renderer registry before rendering')
    if (schema.kitContract !== this.manifest.contractDigest || !this.manifest.schemaVersions.includes(schema.ref.version)) throw new Error('Incompatible renderer contract')
    for (const ref of schema.dependencies ?? []) {
      const metadata = this.metadata(ref)
      if (metadata.minimumSchema > schema.ref.version) throw new Error(`Unsupported renderer version: ${key(ref)}`)
    }
  }
}
