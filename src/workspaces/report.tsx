import { workspaceComponent, workspacePlugin } from './workspaces'

/** Column projection and report-source inspection. Editing workflows follow in a later plugin version. */
export const ReportBuilder = workspaceComponent('report')
export const plugin = workspacePlugin('report')
export type { WorkspacePlugin } from './workspaces'
export type { WorkspaceRenderProps } from '../renderers/types'
export type { WorkspaceOptions, WorkspaceItem } from '../renderers/generated/wire'
export default ReportBuilder
