# Described module installation fixture

This standalone Go module registers the test-only `described_fixture` module,
an authenticated read-only records list with named route
`described_fixture.records.list`. Its Core UI provider describes concrete
rows, search and page-number controls using the kit Go contract. The package
has no page-specific TypeScript or CSS. It declares `"ui": { "react": [] }`.

The supported Core release range is `core: "^0.7.0"`, matching the kit installer
and the fixture's Go requirement. Schema 1 also requires the existing
`starter: ">=0.3.0"` declaration. That field compares against Core's separate
`module.StarterVersion` compatibility value, not its Git release tag; it uses
comparison syntax and cannot hold the caret Core range. The descriptor and
the checked-in manifest declare both fields consistently. Step 5 replaces
this schema-1 metadata with the approved schema-2 manifest.

## Install into a C1 proof application

Use [the C1 integration guide](../../docs/phase4/C1-HANDOFF.md) and its pinned
CLI, Core and kit revisions. The nested fixture requires
`github.com/gorazana/ui-react v0.0.0-20261130181142-cfce4e09611b`, the published
contract foundation. The selected kit installer must resolve the root Go module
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
`described_fixture.records.view`. The module registers the permission through
Core Gate and performs no grant or identity bootstrap.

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

`TestManifestPassesReleasedCorePreflight` runs the real catalogue preflight
against the selected Core's `module.StarterVersion` and checks that the
descriptor and manifest agree on their Core and starter ranges. It catches
metadata that decodes successfully but would make the ordinary CLI `add` fail.

`TestInstalledModuleBootCompilesDescribedList` registers the module's provider
and exact route with the Core registry, finalizes Core startup inputs and
compiles the installed React client manifest against its Go descriptions.
The test uses framework registration doubles, then the real Core compiler and
`uihttp.Adapter`. It loads the kit's generated source manifest relative to
this repository by default. Set `GORAZANA_UI_REACT_CLIENT_MANIFEST` to an
absolute path to exercise the bytes from an installed npm package.

For source-only development checks, use a disposable Go workspace replacement
pointing at the same kit candidate source. The generated-app acceptance proof
must use the authenticated, immutable published revisions without replacements.
