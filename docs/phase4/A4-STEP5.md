# A4 Step-5 companion — Core v0.8.0

**PENDING — coordinated cohort acceptance and merge.** This branch follows the
initial UI v0.1.0 release at `5db838be3d68dee3cf6bb63d7ed4d39785677100`.
Its candidate/main application proof against released Core v0.7.2 is preserved
in [Records](https://github.com/gorazana/records/blob/a9e427b5cf048ee8451a136fa883127f0bfd9b4c/ui-react/phase4/core-v0.7.2-2026-12-03/README.md),
including the separately completed five-job tag verification.

The governing owner decisions, ADR-14/15/19/20, migration plan, applicable
implementation prompts and restart README were reread on Core main
`30b23902d6eeb6f0afcb08ffcc2bb8824f2a2e6e`, including merged ADR-21. The
specified historical UI integration checkpoint was reread separately.

## Changed and removed

- Both Go fixture paths construct schema-2 descriptors with `module.New` and
  contribute through `module.For`: `ui.Pages`, `security.Declarations` and
  explicit `ui.RouteKeys`. The described module also contributes routes and
  its owner catalogue. Duplicate schema-1 metadata, `module.Definition`,
  `UIDescriptionProvider` and process-wide registry access are removed.
- The described handler captures its application and resolves `uihttp.Of(app)`.
  Its permission checker resolves the same application's existing permission
  service; the four-port conversion remains steps 14–15.
- `security.Permission` carries a translation label. Gate registration and
  persisted catalogue seeding use the explicit owner signatures. The ordinary
  Defender grants and sign-in requirements remain in the application proof;
  `Installation: true` classifies the fixture's existing grant outside any tenant.
  Invalid and typed-nil host permission services fail closed with a typed
  unavailable error.
- The kit requires Core `^0.8.0`. Its Vite reader accepts schema-2 `ui.pages`
  and `ui.special.react`, removes the old `ui.react` reader, and preserves
  duplicate, case, path, symlink, file ownership and exact binding checks.
- The installer emits `configureUI(app)` using `uihttp.Configure(app, ...)`.
  The application harness also supplies its own `app` to the published
  `featuretest.ModuleInstalled(app, key)` API from Core #81.
  Installer/binding schema 1, UI wire schemas, renderer type identities,
  package/build identity 0.2.0 and generated contract bytes stay intact.

The renderer fixture remains a neutral compiler proof. Its real application
container exercises descriptor and point registration; its static route
definitions do not claim an HTTP boot, Gate or generated-host acceptance.

## Verification scope

Focused Go checks use the unchanged published UI-transport source from
[Core #74](https://github.com/gorazana/core/pull/74),
`f707e3a1c2d8c59fc9f8a5a530fb0e86d3a7b38a`, through external temporary
modfiles. These are prerelease source checks, with no replacement committed.
The companion PR records exact test counts; hosted cohort checks remain pending.

The installer regressions first reject the old reader, then pass with both
npm and pnpm. The Go checks retain all existing descriptions and compiler
negatives, add application isolation and registration-owner assertions, and
verify the unchanged 13-page / 40-type generated contract. Node 22.23.5,
Go 1.26.11 and Goravel 1.18.0 remain exact.

## Cohort integration

[Core #54](https://github.com/gorazana/core/pull/54) coordinates all four
companions and the Core slices. A4 owns the UI PR and the copied Core
`internal/appui/testdata/react-go/fixture` conversion, with its direct host-test
registration consumer. C3 owns generated host/bootstrap/templates and the
final published dependency pins; B4 owns runtime/provider and browser-helper
conversion. Source directories and writable publication directories remain
distinct explicit bootstrap inputs.

The current Go requirements and released-pair acceptance manifest are historical
pins, pending C3's coherent published cohort target. They do not make this
breaking branch compatible with Core v0.7.0. Final dependency/pin updates,
generated-host contract checks, standard UI jobs, both complete application
lifecycles and all companion checks must pass together before the cohort merges.
The same PR will receive those updates; no old API alias or local replacement
will be published to make the integration appear complete.

C3 supplies the v0.8.0 third-party upgrade rule set and Breaking entries;
first-party sources convert directly. No Step-5 tag is created independently.
Data step 10 awaits released ports 14+15 and 17. UI/std, conformance, shells,
areas and default pages remain the later P-E2/P-X4 steps 18–20.
