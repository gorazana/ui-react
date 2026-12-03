import type { Plugin } from 'vite'
import type { InstallManifest, TypeRef } from './validation.mjs'

export type { InstallManifest, TypeRef, WorkspacePlugin } from './validation.mjs'

export interface ActiveReactModule {
  readonly path: string
  /** Optional original directory for a Core-validated testbench link. */
  readonly sourceRoot?: string
}

export interface SpecialPageBinding {
  readonly key: string
  readonly type: TypeRef
}

export function readInstallManifest(): InstallManifest
export function workspaceShim(entry: string): string
export function discoverReactSpecials(options: {
  root: string
  activeModules: readonly ActiveReactModule[]
  manifest: InstallManifest
  watch?: (file: string) => void
}): SpecialPageBinding[]
export function createRegistrySource(manifest: InstallManifest, bindings: readonly SpecialPageBinding[]): string
export function reactKit(options?: { activeModules?: readonly ActiveReactModule[] }): Plugin
