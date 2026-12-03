import { workspaceComponent, workspacePlugin } from './workspaces'

/** Canonical brand asset and semantic-role previews. Editing workflows follow in a later plugin version. */
export const BrandingEditor = workspaceComponent('branding')
export const plugin = workspacePlugin('branding')
export type { WorkspacePlugin } from './workspaces'
export type { WorkspaceRenderProps } from '../renderers/types'
export type { WorkspaceOptions, WorkspaceItem } from '../renderers/generated/wire'
export default BrandingEditor
