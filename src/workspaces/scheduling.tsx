import { workspaceComponent, workspacePlugin } from './workspaces'

/** Appointment blocks and a selected-block inspector. Editing workflows follow in a later plugin version. */
export const SchedulingDesigner = workspaceComponent('scheduling')
export const plugin = workspacePlugin('scheduling')
export type { WorkspacePlugin } from './workspaces'
export type { WorkspaceRenderProps } from '../renderers/types'
export type { WorkspaceOptions, WorkspaceItem } from '../renderers/generated/wire'
export default SchedulingDesigner
