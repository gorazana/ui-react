# Phase 2 kit architecture

## Complete extraction

The independent source manifest pins 211 component, layout, support and test
files from approved Core commit `784c7511e1cb3638c576a001c7e727b19a134fb8`.
`rendering-exports.json` derives 106 rendering exports and the `PageHeader`
compatibility alias from that source. The gallery groups these 107 public names
into 74 real specimens. Related subcomponents are exercised together with the
providers, forms, lists and layouts that give them their actual semantics.

`verify:inventory` compares the independent census with the live gallery ledger
and the built package exports. It also checks that every original file has a kit
mapping. Direct imports such as RegisterFilters and the Help components are
included even where the old root barrel did not expose them.

## Canonical appearance and compiled styling

Core's `resources/brand/styles/source/tokens.source.json` remains the canonical
design source. The snapshot and generator are pinned and hash checked; generated
tokens, role icons and identity assets are retained. `DESIGN.md` documents that
source rather than generating a competing palette. Compact, standard and
comfortable density, light/dark themes, reduced motion and existing layout
recipes remain available.

`src/styles/kit.css` compiles Tailwind utilities over semantic CSS variables.
Its theme adapter contains references to canonical variables, not new color or
spacing values. The existing media-token compiler expands `breakpoint(...)`
into valid production media queries. The compiled stylesheet includes the
original component/layout recipes.

Private button, input and textarea foundations adapt pinned shadcn source behind
the existing kit-owned APIs. They preserve native semantics and reject inline
style props. Provenance and the MIT license are in `THIRD_PARTY_NOTICES.md`.
Native select/date ownership is deliberate. Dialogs use native browser modality;
the Phase 0 evidence ruled out the unmodified Radix modal stack under this CSP.

## Geometry under the unchanged strict CSP

The gallery serves the exact Core policy:

```text
default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'
```

There is no `unsafe-inline`, nonce bypass, dynamically injected style element or
element style attribute. Geometry belongs to a small private owner that accepts
only validated, bounded numeric lengths/positions and writes owned rules into
the already loaded same-origin stylesheet. Each element receives a scoped data
attribute; cleanup removes its rule. A missing kit stylesheet fails closed.

Menus, table columns, dock position and toast gestures use that owner. Help keeps
its existing external-sheet geometry mechanism. Real-browser mutation and CSP
observers cover mounting and interactive states, including drag, cancellation,
resize, overlays and disposal. Compiled CSS retains the required rule sentinels
and Help selectors instead of minifying them into incompatible forms.

## Interaction and state ownership

Native Modal, ConfirmDialog and Drawer surfaces own background inertness. A
bounded keyboard helper retains forward/reverse Tab inside the active dialog,
including initial headings and nested drawers. Menus stay in the owning dialog
or main landmark, use real keyboard navigation and restore their trigger focus.

Toasts separate persistent live announcements from the visual stack. Concealed
cards are inert and hidden from accessibility APIs; focus keeps the relevant
card available. Pointer cancellation restores the current notice and clears
temporary geometry. Help keeps durable error and retry messages.

Inbox, command palette and Help reject responses belonging to a previous
identity, tenant, session, route or article scope as appropriate. Request cleanup
aborts obsolete work; identity checks also reject late completions when an
underlying transport cannot be cancelled. Host routes, policies, CSRF and mutation
validation remain authoritative.

## Evidence and phase boundary

Unit tests retain the original behavior suites and add focused regressions for
observed CSP, keyboard, accessibility and scope-lifetime failures. A separate
packed consumer installs the archive, compiles strict declarations at ES2020,
renders native controls on the server and verifies CSS/brand/locale assets.

The production gallery suite runs every specimen in both themes and at actual
phone/desktop viewports. Axe rules and severities are not filtered. Cases needing
human judgment are retained for measured manual review. Screenshots supplement
the source and token comparison; they are not a claim of pixel-perfect parity
with every old application screen.

Phase 2 delivers the shared kit, gallery and kit verification. Production page
renderers, complete special-workspace plugins, installer discovery and business
package conversion retain the later phase boundaries in Core's plan.
