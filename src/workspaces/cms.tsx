import { workspaceComponent, workspacePlugin } from './workspaces'

/** Page previews and publishing-status inspection. Editing workflows follow in a later plugin version. */
export const CMSEditor = workspaceComponent('cms')
export const plugin = workspacePlugin('cms')
export type { WorkspacePlugin } from './workspaces'
export type { WorkspaceRenderProps } from '../renderers/types'
export type { WorkspaceOptions, WorkspaceItem } from '../renderers/generated/wire'
export default CMSEditor
