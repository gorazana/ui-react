import type { ComponentType } from 'react'
import * as wire from './generated/wire'
import manifest from './generated/manifest.json'
import { RendererRegistry, type RendererFamily, type RendererManifest } from './registry'
import { ColumnRenderer } from './columns'
import { FilterRenderer } from './filters'
import { WidgetRenderer } from './widgets'
import type { WorkspaceRenderProps } from './types'

const decoders: Readonly<Record<string, (raw: string) => unknown>> = {
  'react.field.text': wire.decodeTextOptions,
  'react.field.secret': wire.decodeSecretOptions,
  'react.field.number': wire.decodeNumberOptions,
  'react.field.boolean': wire.decodeBooleanOptions,
  'react.field.choice': wire.decodeChoiceOptions,
  'react.field.multichoice': wire.decodeChoiceOptions,
  'react.field.date': wire.decodeDateOptions,
  'react.field.reference': wire.decodeReferenceOptions,
  'react.field.file': wire.decodeFileOptions,
  'react.field.multifile': wire.decodeFileOptions,
  'react.field.money': wire.decodeMoneyOptions,
  'react.field.document': wire.decodeDocumentOptions,
  'react.field.regional': wire.decodeRegionalOptions,
  'react.field.custom': wire.decodeCustomOptions,
  'react.column.text': wire.decodeTextColumnOptions,
  'react.column.number': wire.decodeNumberColumnOptions,
  'react.column.status': wire.decodeStatusColumnOptions,
  'react.column.date': wire.decodeDateColumnOptions,
  'react.column.boolean': wire.decodeBooleanColumnOptions,
  'react.column.money': wire.decodeMoneyColumnOptions,
  'react.filter.text': wire.decodeTextFilterOptions,
  'react.filter.choice': wire.decodeChoiceFilterOptions,
  'react.filter.date': wire.decodeDateFilterOptions,
  'react.filter.boolean': wire.decodeBooleanFilterOptions,
  'react.widget.stat': wire.decodeStatOptions,
  'react.widget.chart': wire.decodeChartOptions,
  'react.widget.list': wire.decodeListWidgetOptions,
  'react.widget.timeline': wire.decodeTimelineOptions,
  'react.widget.status': wire.decodeStatusOptions,
  'react.action.command': wire.decodeCommandOptions,
  'react.action.open_page': wire.decodeOpenPageOptions,
  'react.action.export': wire.decodeExportOptions,
  'react.action.setup': wire.decodeSetupOptions,
}
export type WorkspaceLoader = () => Promise<{ default: ComponentType<WorkspaceRenderProps> }>
export type WorkspaceLoaders = Readonly<Record<string, WorkspaceLoader | undefined>>

export function createReactRegistry(options: {
  manifest?: RendererManifest
  workspaceLoaders?: WorkspaceLoaders
  extend?(registry: RendererRegistry): void
} = {}): RendererRegistry {
  const registry = new RendererRegistry(options.manifest ?? manifest)
  registerReactRenderers(registry, options.workspaceLoaders)
  options.extend?.(registry)
  return registry.freeze()
}

export function registerReactRenderers(registry: RendererRegistry, workspaceLoaders: WorkspaceLoaders = {}): void {
  for (const selected of registry.manifest.types) {
    const installed = manifest.types.find(type => type.ref.id === selected.ref.id && type.ref.version === selected.ref.version)
    if (!installed) continue // An explicitly installed external plugin registers itself.
    const ref = installed.ref
    const decode = decoders[ref.id]
    const family = installed.family as RendererFamily
    if (family === 'page') {
      const name = ref.id.slice('react.workspace.'.length)
      const load = workspaceLoaders[`${ref.id}@${ref.version}`] ?? (() => import('../workspaces/workspaces').then(module => ({ default: module.workspaceComponent(name) })))
      registry.registerLazy('page', ref, installed.optionsContract, wire.decodeWorkspaceOptions, load)
    } else if (!decode) throw new Error(`Missing built-in options decoder: ${ref.id}`)
    else if (family === 'field') registry.registerLazy('field', ref, installed.optionsContract, decode,
      () => import('./fields').then(module => ({ default: module.FieldRenderer })))
    else if (family === 'column') registry.register('column', ref, installed.optionsContract, decode, ColumnRenderer)
    else if (family === 'filter') registry.register('filter', ref, installed.optionsContract, decode, FilterRenderer)
    else if (family === 'widget') registry.register('widget', ref, installed.optionsContract, decode, WidgetRenderer)
    else if (family === 'action') registry.register('action', ref, installed.optionsContract, decode)
  }
}
