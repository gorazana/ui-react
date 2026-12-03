export interface TypeRef {
  readonly id: string
  readonly version: number
}

export interface WorkspacePlugin {
  readonly id: string
  readonly version: 1
  readonly typeRefs: readonly [TypeRef]
  readonly entry: string
  readonly goPackage: 'github.com/gorazana/ui-react/contract'
  readonly dependencies: readonly []
  readonly contractDigest: string
}

export interface InstallManifest {
  readonly schema: 1
  readonly id: 'react'
  readonly kitId: 'gorazana.react'
  readonly version: string
  readonly buildId: string
  readonly package: '@gorazana/ui-react'
  readonly source: { readonly repository: 'https://github.com/gorazana/ui-react.git' }
  readonly core: string
  readonly node: string
  readonly peerDependencies: Readonly<Record<'@inertiajs/react' | 'react' | 'react-dom', string>>
  readonly schemaVersions: readonly [1, 2]
  readonly clientManifest: string
  readonly clientManifestDestination: string
  readonly clientContractDigest: string
  readonly renderers: '@gorazana/ui-react/renderers'
  readonly vite: '@gorazana/ui-react/vite'
  readonly inertiaComponent: 'kit/DescribedPage'
  readonly stylesheet: '@gorazana/ui-react/styles.css'
  readonly go: {
    readonly module: 'github.com/gorazana/ui-react'
    readonly package: 'github.com/gorazana/ui-react/contract'
  }
  readonly tokens: Readonly<Record<'repository' | 'commit' | 'path' | 'sha256', string>>
  readonly assets: readonly { readonly source: string; readonly destination: string; readonly publicURL: string }[]
  readonly discovery: {
    readonly directory: 'ui/react'
    readonly manifest: 'manifest.json'
    readonly extension: '.tsx'
    readonly namedOnly: true
    readonly virtualModule: 'virtual:gorazana/react-specials'
  }
  readonly plugins: readonly WorkspacePlugin[]
  readonly templates: readonly { readonly source: string; readonly destination: string }[]
}

export function parseUniqueJSON(text: string, location: string): unknown
export function materializeInstallManifest(client: unknown): InstallManifest
export function validateInstallManifest(manifest: unknown, client: unknown): InstallManifest
