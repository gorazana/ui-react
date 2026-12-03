import { workspaceComponent, workspacePlugin } from './workspaces'

/** Document previews and an outline. Editing workflows follow in a later plugin version. */
export const DocumentDesigner = workspaceComponent('document')
export const plugin = workspacePlugin('document')
export type { WorkspacePlugin } from './workspaces'
export type { WorkspaceRenderProps } from '../renderers/types'
export type { WorkspaceOptions, WorkspaceItem } from '../renderers/generated/wire'
export default DocumentDesigner
