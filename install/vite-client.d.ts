declare module 'virtual:gorazana/react-specials' {
  type WorkspaceComponent = typeof import('@gorazana/ui-react/workspaces/scheduling').default

  export type WorkspaceLoader = () => Promise<{ readonly default: WorkspaceComponent }>

  export const workspaceLoaders: Readonly<Record<string, WorkspaceLoader | undefined>>
  export const specialPages: Readonly<Record<string, {
    readonly type: { readonly id: string; readonly version: number }
    readonly load: WorkspaceLoader
  } | undefined>>
}
