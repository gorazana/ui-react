---
version: alpha
colors:
  primary: "#0b705e"
  canvas: "#eceff3"
  surface: "#f7f8fa"
  ink: "#0f172a"
  darkCanvas: "#0b1120"
  darkSurface: "#111827"
  darkInk: "#f1f5f9"
typography:
  body:
    fontFamily: '"Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif'
rounded:
  control: ".375rem"
  panel: ".5rem"
omitted:
  - section: spacing
    reason: "Canonical Core scales and three density modes are generated from src/brand/styles/source/tokens.source.json."
components:
  button: {}
  field: {}
  panel: {}
  dialog: {}
  table: {}
  navigation: {}
---

## Overview

Preserve Gorazana's current product interface: a compact work surface with teal
navigation chrome, quiet borders, clear record hierarchy and native control
behavior. This is an administrative kit, not a brand redesign. The owner approved
the existing look on React 19 / Inertia 3. The source inventory names every owner.

## Colors

Canonical ownership is Model B: Core's `resources/brand/styles/source/tokens.source.json`
remains authoritative. This repository contains a hash-checked snapshot pinned in
`source-origin.json`. The original generator emits tokens.css/tokens.json; the
Tailwind adapter in `src/styles/kit.css` contains references, never a second palette.
Light/dark modes retain the same semantic hierarchy. Status always has text or a
role-named icon as well as color. No module or plugin supplies token overrides.

## Typography

Use the canonical system font stack and density-dependent sizes. Retain compact,
standard and comfortable density. Labels and helper text remain legible at phone
widths and browser zoom; wrapping is preferable to missing actions or clipped names.

## Layout

The public/auth and workspace families retain their source geometry. Tables own
their horizontal scroll; forms retain natural document flow. Desktop fixtures use
1366 × 900 and phone fixtures use 390 × 844, in both themes. Layout demonstrations
use isolated documents because the actual shells own document/body state.

## Elevation & Depth

Use the existing surface, border and shadow roles. Depth separates overlays and
workspace surfaces; do not add decorative marketing effects. Dynamic placement
is numeric kit geometry in an existing first-party stylesheet, with owned cleanup.

## Shapes

Retain canonical control/panel/feature/dock radii and role-named glyphs. Spacing,
motion and shape are semantic tokens, including reduced-motion and forced-colors
behavior. Source CSS recipes remain kit-owned during this extraction.

## Components

`src/components` owns all component behavior; `src/layouts` owns shells. Adapted
shadcn button/input/textarea foundations are private `src/primitives` APIs. Their
native control semantics are preserved and their utilities compile over canonical
variables. Stock modal stacks that inject styles are replaced by kit/native
modal implementations. Every adoption is covered by production browser gates.

The `primary` color maps to the existing teal action role. Light surfaces use
`canvas`, `surface` and `ink`; dark surfaces use `darkCanvas`, `darkSurface` and
`darkInk`. These values document the canonical source, while runtime components
consume its generated semantic variables. Button, Field, Panel, Modal, DataTable
and the workspace navigation keep their existing source recipes.

## Do's and Don'ts

- Compose kit parts and semantic options; modules only describe pages.
- Preserve label/error relationships, keyboard operation, focus return and scoped state.
- Do not expose arbitrary CSS, token overrides or inline styles through descriptions.
- Do not copy a palette into Tailwind, a plugin, or gallery fixture styles.
- Do not use the development server or jsdom alone as CSP/accessibility evidence.
