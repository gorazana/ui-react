# Workspace plugin API, version 1

All seven entries are shipped by `@gorazana/ui-react@0.2.0` and selected by a
strict Core `TypeRef` at version 1. Their concrete Go options are registered by
`contract.Types()` and match the package’s generated client manifest. Discovery
uses the exact installation bindings documented in `docs/phase4`.

| Plugin suffix | Public named component | Working skeleton |
| --- | --- | --- |
| `scheduling` | `SchedulingDesigner` | Appointment block list, status filtering and selected-block inspector. |
| `timetable` | `TimetableDesigner` | Session table, status filtering and selected-session inspector. |
| `task_board` | `TaskBoard` | Status columns, task selection and shared item inspector. |
| `cms` | `CMSEditor` | Page preview, publishing-status filter and page selection. |
| `document` | `DocumentDesigner` | Document preview, outline and selected-section inspection. |
| `report` | `ReportBuilder` | Local report column projection, source table and selected-source inspection. |
| `branding` | `BrandingEditor` | Canonical brand mark, semantic color roles, asset selection and status. |

Import the default component or the named export from
`@gorazana/ui-react/workspaces/<suffix>`. Each entry also exports `plugin`,
`WorkspacePlugin`, `WorkspaceRenderProps`, `WorkspaceOptions` and `WorkspaceItem`.
The immutable plugin descriptor supplies `id`, `version`, the two supported
named slots and a component loader. The Vite integration imports the separate
entry lazily. Full editing, persistence, drag-and-drop design and production
workflow features are deferred; the previews do not simulate saved edits.

## Inputs and actions

The Core page’s `special.data` model and the concrete `WorkspaceOptions.title`
and `.items` bindings select the typed payload. Items have a string `key`,
`title`, `description` and `status`. A nil Go slice is an empty list. Duplicate
keys and more than 500 items fail before exposing workspace actions. Unknown
options, types, versions and contract hashes fail before loading the plugin.

The renderer displays only current controls in `workspace.refresh` and
`workspace.primary`. The shared action coordinator rechecks the current
slot/key/action after asynchronous confirmation or navigation guards. The host
owns routes, authentication, authorization, CSRF and durable mutations. A new
accepted response replaces all data and controls. Removing a status resets an
unavailable local filter; removing an action hides it. A fresh browsing session
cannot retain an earlier session’s local selection.

The browser host demonstrates Refresh through an actual correlated HTTP
replacement and Open directory through the declared navigation control. The
shared unit suite verifies all seven public lazy entries, current slot controls,
filtering, selection, removal, bounds, nil slices and strict options. The shared
production suite adds both themes and viewports, keyboard reach, axe and enforced
CSP. Their measured outcomes are recorded separately in the Phase 3 evidence.
