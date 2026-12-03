# React kit installer handoff to Core C1

The React selector is `react`. The kit contract is `gorazana.react`, build
`0.2.0`, with Core schema majors 1 and 2. Pin the npm and Go modules to the
same full Git commit. The publication commit is a release input and belongs
in the host lock. Use the commit containing this handoff and select the revision
by its verified build and contract identity.

## Distribution contract

| Purpose | Interface |
| --- | --- |
| Installer data and structural schema | `@gorazana/ui-react/install.json`, `@gorazana/ui-react/install.schema.json` |
| Client contract shipped with the built package | `@gorazana/ui-react/client-manifest.json` |
| Module binding schema | `@gorazana/ui-react/module-binding.schema.json` |
| Vite wrapper and validation | `@gorazana/ui-react/vite` exports `reactKit({ activeModules })`, `readInstallManifest()`, `discoverReactSpecials({ root, activeModules, manifest })`, and `workspaceShim(entry)` |
| App renderer | `@gorazana/ui-react/renderers` exports `createDescribedPage({ registry, host })` |
| Virtual module types | `@gorazana/ui-react/vite-client` |
| Compiled CSS | `@gorazana/ui-react/styles.css` |
| Go types | `github.com/gorazana/ui-react/contract` exports `KitID`, `BuildID` and `Types() []ui.TypeDefinition` |
| Shared Inertia component | `kit/DescribedPage` |

The neutral Core API minimum is `>=0.3.0`. The Core contract files were checked
against Core main `21b239ec37b683a52260c3e06f385674b625bfdb`, the v0.5.0
baseline. Before publishing a supported CLI combination, use B2's Core version
policy, compile the selected Go types against that release and compare the
installed client manifest to the Go registry. Record the exact combinations the
CLI proof covers.

## Wire the two commands through one service

1. Add `gorazana new <dir> --ui react` and `gorazana ui use react` to B2's
   command structure. Use the same staged installer for both. Preflight the
   selected revisions, host compatibility, active modules and managed files
   before writes. Reuse B2's publication and transaction machinery.
2. Add `@gorazana/ui-react` to `package.json` with the dependency value
   `git+https://github.com/gorazana/ui-react.git#<full-40-character-sha>`.
   Use the app’s recorded npm or pnpm manager (npm by default; Bun is not
   supported), normal Git authentication, and its existing dependency lock.
   Verify the resolved Git revision in `package-lock.json` or `pnpm-lock.yaml`.
   Permit the package’s normal `prepare` build only under the host manager’s
   lifecycle policy; if policy prevents required artifacts, fail with the
   missing-artifact diagnostic instead of silently weakening policy. Synchronize
   the selected lock before its frozen install (`npm ci` or
   `pnpm install --frozen-lockfile`). Resolve the Go
   module at the same commit and record its resolved revision separately
   from its Go version string.
3. Validate the installed manifest and all active module bindings using
   `readInstallManifest()` and `discoverReactSpecials()` in the staging tree.
   Carry forward the exact staged JavaScript package artifact. This keeps the contract digest
   tied to the client code that will be deployed. Copy its client manifest to
   `internal/uiassets/client-manifest.json`, and write the managed files in
   [installation-format.md](installation-format.md).
4. In Core's `stubs/bootstrap/app.go.stub`, call the generated
   `configureUI() error` after `uihttp.Reset()` and active module
   collection/configuration, before `module.RegisterRoutes()`. Keep
   `uihttp.Finalize()` after `module.Finalize()`. The supplied Go template
   configures the kit types and the embedded shipped client manifest.
5. Preserve `core/resources/js/app.tsx` as the Vite input and the Inertia
   template/feature-test entry. Generate the module list from the active
   installation or bench metadata and add `reactKit({ activeModules })` to
   the existing Vite plugins. Preserve Core's dev-server and hot file,
   same-origin asset routing and strict CSP. Add the `vite-client` type
   reference and include `ui/generated` in the app's TypeScript configuration.
6. Own the generated `ui/generated/application.ts` or `.tsx` integration
   that exports `startReactKit({ workspaceLoaders, specialPages })`. This
   path is the dependency of the kit's stable app-entry shim. Call
   `createDescribedPage({ registry, host })` once and resolve
   `kit/DescribedPage` to that component in the existing Inertia bootstrap.
   Retain the app's resolver for other existing components, initial shared
   props, providers, request hooks and approved CSP behavior. Route described
   special pages by their trusted TypeRef.
7. Reuse the same module binding validation for the Core catalogue, app
   package installation and testbench, before publication or linking.
   Regenerate the active module inputs when the normal module sync runs.
   The stable generated outputs and the Core install baseline must agree on
   ownership before B2 upgrades or replays the selected kit.

## Host adapter and generated application contracts

The shared Inertia component consumes the complete authoritative response at
`props.ui`. Generate concrete app-specific DTO types and decoders with Core's
`ui/codegen` against the compiled application, including the active descriptions.
Use the kit's generated contract/types for kit implementations and the app
decoders for application model payloads.

The runtime host supplies `decodeSchema(raw)`,
`decodeResponse(raw, pageID)` and
`loadSchema(ref, signal) -> Promise<{ pageID, raw }>`. The decoders take raw
JSON strings. See the `RendererHost` type for the full adapter contract,
including `resolveRoute`, `execute`, and the list, drawer and related-list hooks. Generate a trusted finite
lookup from schema ID/major to the Core page ID, page variant and schema route,
as well as the schema ID/major to appropriate response decoder. The response
carries a schema reference and the Core schema endpoint is
`/__gorazana/ui/schema/{page}`. Resolve the route and variant from the lookup,
propagate cancellation and preserve Core authorization. Load a schema only
after receipt of the authoritative response requiring it. Use the
`workspaceLoaders` map to register the kit's lazy page-family implementations
by TypeRef and the named bindings for any explicit special-name lookup. The app adapter owns
all pagination, action routes and CSRF behavior not encoded in Core's neutral
contract. Keep the application DTO decoders separate from the kit's install
manifest and embed only the shipped client manifest for startup.

The [named-variants decision](NAMED-VARIANTS.md) records the additive accessor
and optional-interface consumer agreed by C1 and A3 on 2026-12-01. It preserves
the neutral Core floor while keeping unsupported named references fail-closed.

## Core ownership

| Area | Core paths |
| --- | --- |
| Commands and creation | `cmd/gorazana/main.go`, `cmd/gorazana/new.go`, `internal/appinit/create.go`, `installer/installer.go` |
| Bootstrap | `stubs/bootstrap/app.go.stub`, the generated `bootstrap/ui.go` and `internal/uiassets/*` |
| Frontend and module sync | `stubs/vite.config.ts`, `stubs/tsconfig.json`, `stubs/scripts/module-discovery.mjs`, `stubs/scripts/modules-sync.mjs`, `resources/js/app.tsx` |
| Catalogues and bench | `console/moduletools/catalogue/ui.go`, `internal/apppackages/package.go`, `testbench/packages.go` |
| Stable entry/asset integration | `resources/inertia/app.gohtml`, `http/featuretest/vite.go`, `http/static.go`, `routes/web.go`, `http/brand_icons.go` |

Use B2's `internal/corecompat` policy and
`internal/corepublication`/`internal/appupgrade` published-file ownership
model. Coordinate the app shim and canonical asset overlaps with B2 before
changing Core's baseline hashes. Preserve B2's all-packages-before-link
preflight and file ownership conflict rules.

## Reproduction and acceptance

1. In this repository at the candidate Git SHA, use Node 22.12+ and record
   `node --version`, `npm --version`, `go version` and the candidate Core,
   CLI, kit and fixture Git SHAs (also record `pnpm --version` when selected). Run `npm ci`, `npm test`,
   `npm run verify:package` and `node scripts/verify-git-install.mjs HEAD`.
   The Git verifier mirrors a commit into a temporary local remote by default.
   Add `--remote` to fetch and install the published Git source with a fresh npm
   cache. The public repositories need no token; private forks may use normal
   Git credentials. Both modes verify npm preparation and Go 1.26.11 consumer
   compatibility with `go mod tidy` and `go build ./...`.
2. Run `gorazana new <empty-app> --ui react` with the selected installer
   implementation. Confirm package lock and UI lock revisions and hashes.
   Install and register the [described fixture](../../fixtures/described-module/README.md)
   through the existing package workflow. Use
   `gorazana add "github.com/gorazana/ui-react/fixtures/described-module@$KIT_SHA"`.
   Resolve the root kit Go module to the selected kit commit after adding the
   fixture (its minimum dependency is the published contract foundation).
   Verify the selected Go and npm Git commits agree. The Step-5 fixture declares schema 2 with `"ui": { "pages": true }` and uses Go descriptions
   without page-specific TSX or CSS.
3. Run the generated app's normal contract generation, typecheck, production
   build and Go startup. Verify the shared Vite entry, brand asset URLs and
   exact startup client-manifest/Go type agreement. Exercise the fixture list
   through the real Core response transport and exercise search and paging.
   Check light/dark on phone and desktop, strict CSP, console, axe and
   keyboard behavior. Use an app-owned described drawer form to extend that
   proof to form validation and control replacement.
4. Run a declared special workspace using an exact binding and shim, and
   verify it appears in a lazy Vite chunk. Exercise missing/incompatible
   plugins, bad digests, invalid paths or links, undeclared files, arbitrary
   code, unknown kit selectors and managed-file conflicts.
5. Run `gorazana ui use react` twice on an existing disposable plain app.
   Verify same-revision idempotency and that a preflight failure leaves tracked
   files and dependency locks intact. Record outputs and CI for the exact
   published revisions.

The kit workspace entries are skeletons providing typed previews and authorized
named actions. Production language and claims should reflect which workflow each
proof exercises. This handoff is durably available in the kit revision. The CLI lane’s delivery and evidence thread is
[ui-react issue 1](https://github.com/gorazana/ui-react/issues/1), for
`cli/modern-command-surface`. The Git verifier proves npm preparation and the
installed package's compatibility with Go module discovery. Actual published
CLI creation, UI selection and package add/remove with npm and pnpm are separate
generated-application gates, recorded in [STATUS.md](STATUS.md). Do not treat
a local consumer or an unmerged CLI rehearsal as final application acceptance.
