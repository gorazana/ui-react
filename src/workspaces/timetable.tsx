import { workspaceComponent, workspacePlugin } from './workspaces'

/** Session rows and a selected-session inspector. Editing workflows follow in a later plugin version. */
export const TimetableDesigner = workspaceComponent('timetable')
export const plugin = workspacePlugin('timetable')
export type { WorkspacePlugin } from './workspaces'
export type { WorkspaceRenderProps } from '../renderers/types'
export type { WorkspaceOptions, WorkspaceItem } from '../renderers/generated/wire'
export default TimetableDesigner
