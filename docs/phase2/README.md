# UI Phase 2 verification report

Date: 30 November 2026. Scope: the complete shared React kit, gallery and kit
verification. All local Phase 2 acceptance gates pass. The implementation stops
at this review checkpoint; package conversion and later-phase renderers remain
outside this delivery.

## Core integration and release

| Item | Result | Evidence |
| --- | --- | --- |
| Approved Phase 1 | Integrated into Core main | `784c7511e1cb3638c576a001c7e727b19a134fb8` |
| Resulting Core main | PASS | `aa5c7fd8a546c403e655b6eba0f49dcb034a15d9` |
| Coordinated minor release | PASS — `v0.3.0` was the next free minor after B1's `v0.2.0` | Tag resolves to the resulting Core main commit above |
| Hosted Core CI | PASS | [Run 46424091043](https://github.com/gorazana/core/actions/runs/46424091043) |

Core CI passed 2,299 Go tests with six existing skips, the real package lifecycle
job, 103 UI client contract tests and the 21 release-guard tests. The release job
created the tag only after its dependency gates passed. The approved source is
retained in the ancestry; existing tags were not moved.

## Kit and gallery acceptance

| Gate | Result | Observed evidence |
| --- | --- | --- |
| React 19 / Inertia 3 | PASS | Pinned React/React DOM 19.3.1 and Inertia 3.11.0; strict TypeScript build |
| Complete extraction | PASS | All 211 original source mappings; 106 rendering exports plus the PageHeader alias |
| Canonical styling | PASS | Hash-checked original token source/generator; compiled Tailwind references canonical variables |
| Adapted shadcn | PASS | Private button/input/textarea foundations behind kit-owned APIs; pinned provenance and MIT notice |
| Current appearance | PASS within the recorded scope | Canonical tokens/icons/identity assets preserved; original recipes retained with documented accessibility/CSP corrections; representative screenshots inspected |
| Standalone build/declarations | PASS | ES modules, compiled CSS, declarations and assets; no Core-checkout import aliases |
| Unit behavior | PASS | **735 tests across 97 files**, zero failed tests |
| Packed consumer | PASS | 265 packaged files; strict ES2020 consumer and server-rendered native controls |
| Gallery coverage | PASS | **74 real specimens**, all **107 names**, **44 declared interactions** |
| Complete browser matrix | PASS | **360/360 tests**, zero failed, skipped or flaky cases |
| Automated accessibility | PASS | **504 full axe scans**, zero violations, no rule/severity exclusions |
| Strict production CSP | PASS | Exact Core policy on every fixture document; zero unexpected violations, inline style attributes or injected style elements |
| Actual CSP enforcement | PASS | Four isolated negative probes block both inline scripts and inline styles |
| Canonical glyphs | PASS | Every rendered role resolves to the expected mask and asset digest; negative regression rejects an unsupported role |
| Manual axe-incomplete review | PASS within the reviewed scope | Every reported fixture class has a measured or semantic disposition; concrete defects corrected and rechecked |

The production matrix uses Chromium 158 at actual viewports:

| Appearance | Viewport | Tests |
| --- | --- | ---:|
| Desktop light | 1366 × 900 | 90/90 pass |
| Desktop dark | 1366 × 900 | 90/90 pass |
| Phone light | 390 × 844 | 90/90 pass |
| Phone dark | 390 × 844 | 90/90 pass |

That represents 296 fixture appearances and 176 declared interaction instances.
The complete run took 174.9 seconds; its 458 recorded source/configuration files
remained unchanged throughout. Sixteen screenshots show the catalog, fields,
table and open drawer across all four appearances.

The browser checks exercise real keyboard focus, native background inertness,
nested drawers, menu navigation, focus return, table resizing and persistence,
toast gestures, dock movement/folding, hierarchy behavior, French messages,
reduced motion and isolated gallery preview windows. Meaningful short numeric
labels receive an explicit contrast assertion as well as the full axe scan;
their corrected canonical pair measures **6.011115264860201:1**.

## Important corrections and review limits

The extraction exposed existing interaction defects that narrow unit tests or
automatic axe scans alone did not catch. The kit now contains scope-aware toast
queues, stale-response rejection in shell/Help consumers, native dialog focus
boundaries, reachable phone table grips, complete accessible filter/count names,
valid Palette option/listbox relationships and explicit editable-table headers.
Gallery-only fixes contain the preview/menu/reveal examples and use supported
canonical icon roles.

The [manual accessibility review](accessibility-review.md) preserves the original
failures and corrected measurements. It also discloses the decorative-avatar
case whose measured ratio is below 4.5; it applies a limited redundant-decoration
exception rather than rounding the number into a pass. This delivery reports
the tested Chromium/theme/viewport scope, not complete WCAG certification or
unbounded browser/content compatibility.

The [supplementary static review](static-review.md) records the generic auditor's
nonzero heuristic findings and their source-reviewed dispositions. That command
is not falsely presented as passing; the project-specific acceptance gates above
are separate.

## Reproduce and inspect

```sh
npm ci
npx playwright install --with-deps chromium
npm run verify

# Open the complete production gallery separately:
npm run gallery:build
npm run gallery
```

The gallery is served at `http://127.0.0.1:4173`. Local environments with an
already installed Chromium can set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its actual
binary path. CI installs the browser pinned by Playwright.

Durable review records:

- [Source review](source-review.md), [inventory](component-inventory.md) and [independent export baseline](rendering-exports.json)
- [Coverage ledger](coverage.json), [browser summary](browser-verification.json) and [browser source snapshot](browser-source-snapshot.json)
- [Unit summary](unit-verification.json) and [packed-consumer result](package-verification.json)
- [Manual accessibility review](accessibility-review.md), [retained final incompletes](axe-incomplete-final.json) and [screenshots/measurements](evidence)
- [Architecture](architecture.md), [behavior contract](../../UX-CONTRACT.md) and [styling provenance](../../THIRD_PARTY_NOTICES.md)

The exact published kit commit and hosted run are recorded in the owner handoff
and the repository's [CI checks](https://github.com/gorazana/ui-react/actions/workflows/ci.yml).
Hosted CI reruns the same build, units, inventory, packed-consumer and production
browser gates on the pushed commit and uploads the complete browser evidence.
