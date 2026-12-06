# React kit installation format v1

The installer manifest, Core client manifest and per-module bindings each have
their own schema. Validate all three before any host mutation.

## Release artifacts

A successful npm build adds `dist/install.json` to the package. The build
combines [the install catalogue](../../install/manifest.base.json) with the
shipped generated Core client manifest and verifies npm metadata, packed entry
points, brand paths and token provenance. Both the client and installer
manifests carry the Core contract digest. The catalogued workspace entries
carry that same digest and are released together. They have no separate
installation dependencies. The v1 reader rejects extra plugins, unsupported
schema majors, unknown fields, duplicate JSON properties, inconsistent package
metadata, duplicate type references and mismatched workspace implementations.

`@gorazana/ui-react/install.schema.json` describes the JSON shape. Validate the
installed relationships with the kit's `readInstallManifest()` from
`@gorazana/ui-react/vite`. This helper reads and compares the prepared package's
data only. It reports a missing build artifact if the selected package-manager policy prevented
preparation. The installed Core `ui.Manifest` is available through the
`@gorazana/ui-react/client-manifest.json` export. Its contract digest is computed
by Core from the complete metadata. Core validates it again against the Go
types during startup. C1 should carry forward those exact npm artifact bytes.

## Module workspace bindings

Core module metadata uses schema 2. Ordinary described pages declare
`"ui": { "pages": true }` and need no special files. A module with no UI may
omit `ui`. For a React workspace named `admin/Board`, declare
`"ui": { "special": { "react": ["admin/Board"] } }`, then generate these
two files relative to the module root. `pages` and `special` may coexist.
Specials for another kit do not select a React workspace. Schema 1 and the
replaced `ui.react` shape are rejected; there is no alternate reader.

The installer manifest and per-module binding formats retain their independent
schema 1. The Core schema-2 migration does not change the UI wire schemas,
plugin identities or binding digests.

- `ui/react/manifest.json` matches `@gorazana/ui-react/module-binding.schema.json`.
  It has schema `1`, kit `react` and a `pages` object with exactly the declared
  logical names.
- `ui/react/admin/Board.tsx` is the literal line
  `export { default } from "@gorazana/ui-react/workspaces/task_board"`,
  followed by a newline. Generate its entire content using
  `workspaceShim(plugin.entry)`. CRLF line endings are accepted.

Generate each binding using the selected package's `plugins` descriptors, for
example using these values from the task board entry.

| Binding property | Value |
| --- | --- |
| `plugin` | `react.workspace.task_board` |
| `version` | `1` |
| `type` | `{"id":"react.workspace.task_board","version":1}` |
| `entry` | `@gorazana/ui-react/workspaces/task_board` |
| `contractDigest` | The entry's exact 64-character lowercase SHA-256 digest |

Each module introduces only named bindings to precompiled kit workspaces.
Every file under `ui/react` must be the binding manifest or an exact declared
shim. The resolver checks every path component, rejects symlinks and traversal,
and rejects references into the examples and catalogue trees. It walks only
the flat or grouped active module roots supplied by Core. For a bench link,
Core can pass the independently preflighted original absolute path as
`sourceRoot` alongside the module's regular `path`. Consumers must take that
value from trusted bench metadata. Any different spelling of a logical path
that only differs in case also conflicts.

`reactKit({ activeModules })` accepts an array of
`{ path: 'modules/<key>' }` or `{ path: 'modules/<group>/<key>' }` inputs and
registers `virtual:gorazana/react-specials`. Its `workspaceLoaders` is a map
from `id@version` to a lazy loader returning the public workspace module.
`specialPages` maps `modules/<group>/<key>/<logical-name>` (or the flat
equivalent) to a `{ type, load }` record. Imports use literal package exports
chosen from the shipped catalogue. No module source file participates in the
bundle. Pass the Vite plugin the current Core-generated active list after each
module sync. Its resolver deduplicates React, React DOM and Inertia.

## Managed app files

| Host path | Owner and source |
| --- | --- |
| `gorazana.ui.lock.json` | C1. Selected kit and plugin identities, exact immutable npm/Go revisions and file hashes. |
| `package.json`, `package-lock.json` or `pnpm-lock.yaml`, `go.mod`, `go.sum` | C1 updates the dependency records while preserving host-owned content. |
| `core/resources/js/app.tsx` | Managed entry copied from `install/templates/app.tsx`. |
| `bootstrap/ui.go` | Render `install/templates/ui.go.tmpl` with the host Go module path as `ModulePath`. |
| `internal/uiassets/client-manifest.go` | Copy `install/templates/client-manifest.go.tmpl`. |
| `internal/uiassets/client-manifest.json` | Copy bytes from the installed kit's client manifest and use Go embed. |
| `ui/generated/application.ts` or `.tsx` | C1-generated Inertia application bootstrap, host adapter and app decoder composition. |
| `ui/generated/*` and `internal/uiassets/*` contract outputs | C1-generated concrete app wire contracts and lookup used by the host adapter. |
| Each path in `install.json`'s `assets` | Installed package assets mapped to the existing `/brand/icons/` or `/brand/identity/` Go static routes. |

The generated bootstrap calls `configureUI(app)` after binding that
application's module registry and before executing its contributed routes.
The helper calls `uihttp.Configure(app, ...)`; module finalization precedes
`uihttp.Finalize(app)`. The cohort bootstrap owner supplies these calls and the
final provider-selection sequence.

The UI lock should be a one-document versioned record with these fields.

| Field | Contract |
| --- | --- |
| `schema` | Integer `1` |
| `kit` | `{ id, kitId, buildId, version, clientContractDigest }` from the validated install manifest |
| `packageManager` | `npm` or `pnpm`, preserving the app’s recorded manager and matching lockfile; npm is the default. Bun is unsupported. |
| `npm` | `{ package, repository, commit }` derived from the resolved Git package lock |
| `go` | `{ module, version, commit }` from resolved Go module metadata, with the same 40-character commit as npm |
| `plugins` | Ordered array of `{ id, version, contractDigest }` from the validated manifest |
| `managedFiles` | Map of slash-separated host-relative paths to `sha256:<lowercase-hex>` hashes of the exact installed content |

Use the B2 publication baseline to detect stock Core bytes and the previous UI
lock to detect kit-managed bytes. Perform ownership and conflict checks before
application. The shared shim and any copied asset paths overlapping B2's Core
baseline require coordinated ownership across replay and upgrades. Preserve the
existing origin-relative icons and identity paths, Core module icon aggregation
and the app's ordinary Vite build and CSP settings. Bundled kit CSS is loaded via
`@gorazana/ui-react/styles.css`.
