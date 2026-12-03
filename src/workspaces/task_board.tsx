import { workspaceComponent, workspacePlugin } from './workspaces'

/** Status columns and a selected-task inspector. Editing workflows follow in a later plugin version. */
export const TaskBoard = workspaceComponent('task_board')
export const plugin = workspacePlugin('task_board')
export type { WorkspacePlugin } from './workspaces'
export type { WorkspaceRenderProps } from '../renderers/types'
export type { WorkspaceOptions, WorkspaceItem } from '../renderers/generated/wire'
export default TaskBoard
