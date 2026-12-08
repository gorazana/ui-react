# Described module installation fixture

This standalone Go module registers the test-only `described_fixture` module,
an authenticated read-only records list with named route
`described_fixture.records.list`. Its Core UI provider describes concrete
rows, search and page-number controls using the kit Go contract. The package
has no page-specific TypeScript or CSS. Its schema-2 manifest declares
`"ui": { "pages": true }` without kit-specific special pages.

The Core compatibility range is `core: "^0.9.0"`, matching the kit
installer. `Module()` embeds these exact manifest bytes in `module.New`.
The provider contributes pages, permission declarations, routes, route keys
and the owner catalogue through their typed points with `module.For(app, Key)`.
The schema-1 metadata and duplicate Go catalogue declarations are removed.
The cohort's published Go dependency pin and full generated-application
acceptance are tracked in [the Step-5 handoff](../../docs/phase4/A4-STEP5.md).

## Install into a C1 proof application

Use [the C1 integration guide](../../docs/phase4/C1-HANDOFF.md) and its pinned
CLI, Core and kit revisions. The nested fixture requires
`github.com/gorazana/ui-react v0.2.2-0.20261207075022-d45370263ce1`, a published
kit revision of the Core v0.9 cohort (the older contract foundation pin
`cfce4e0` fails with "@gorazana/ui-react requires ^0.8.0; selected 0.9.0"). The selected kit installer must resolve the root Go module
to its newer selected kit commit and record that exact commit alongside the
JavaScript dependency lock. Verify both resolved revisions are identical; the
fixture’s minimum dependency does not override the selected kit revision. To install this module from the
same verified Git revision, run the ordinary app package command from the
generated app.

```sh
gorazana add "github.com/gorazana/ui-react/fixtures/described-module@$KIT_SHA"
```

The package's `Module()` is the explicit bootstrap descriptor. Use the app's
approved test identity provider and grant its test actor
`described_fixture.records.view`. The module only declares the permission
(`security.Declarations`); the host's `security.Permissions` port decides
access. It registers no Gate ability and performs no grant or identity bootstrap.

Visit `/described_fixture/records` as the test actor. The Inertia page uses
`kit/DescribedPage` and sends the complete response under `props.ui`. The host
adapter can query the same route's authorized JSON mode at
`/described_fixture/records?format=data`. Use `q` for a search term and `page`
for an integer page number. Project the list state from the generated DTO's
`query.search`, `state.pagination`, `state.sort` and
`state.visibleColumns`. The first page has two of the three synthetic rows.
Search `Operations` to exercise a bounded result and reset to page one.
Both transport modes remain subject to the same Core permission.

## Source-level verification

`TestManifestPassesSelectedCorePreflight` uses Core's strict schema-2 decoder,
checks complete agreement with the embedded descriptor and the Go module
identity, and constructs the real registry to validate the selected Core
compatibility. The full CLI installation proof follows the coordinated
published Core candidate; a focused source test does not claim that proof.

`TestInstalledModuleBootCompilesDescribedList` creates an application with
the fixture's published Core CLI, installs the Core-selected React kit, adds
this fixture from its committed Git archive and runs
`testdata/generated_host_test.go` inside that application: the real
providers, router, `Finalize` and `Boot`, then the Core compiler and
`uihttp.Adapter` on the selected kit's client manifest. That manifest is
`src/renderers/generated/manifest.json` of the kit Go module at the commit
recorded in the application's UI lock; the npm package publishes these bytes
as `client-manifest.json`. Set `GORAZANA_UI_REACT_CLIENT_MANIFEST` to the
absolute path of an installed package's manifest to require that it is
byte-identical (CI passes the package it just built).
`TestHostSecurityPermissionsDecideFixtureAccess` verifies independent
host grants through Core's security fake (`fakes.Security`).

For source-only development checks, use a disposable Go workspace replacement
pointing at the same kit candidate source. The generated-app acceptance proof
must use the authenticated, immutable published revisions without replacements.
