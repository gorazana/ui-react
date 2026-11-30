# @gorazana/ui-react

Gorazana's React 19 / Inertia 3 component and layout kit. The kit owns fields,
columns, filters, actions, layouts, styles and tokens. Modules describe pages;
a new visual type is a kit plugin composed from the kit's parts and tokens.

Phase 2 extracts the complete shared component/layout inventory from the approved
Core Phase 1 source. It preserves the current appearance and compiles Tailwind
over the canonical design tokens. No business package is converted in this phase.

## Development

```sh
npm ci
npm run build
npm test
npm run gallery:build
npm run gallery
npm run test:browser
```

The production gallery runs at `http://127.0.0.1:4173`. Browser tests use the
production build and strict CSP; the Vite development server is not acceptance
evidence. The gallery lists every source component, including direct-only exports,
and provides light/dark and phone/desktop fixtures.

## Source and scope

The source census is pinned to `gorazana/core` commit
`784c7511e1cb3638c576a001c7e727b19a134fb8`; that approved history is integrated in
Core main and released as `v0.3.0` at `aa5c7fd8a546c403e655b6eba0f49dcb034a15d9`.
See [the inventory](docs/phase2/component-inventory.md) and
[implementation plan](docs/superpowers/plans/2026-11-30-ui-phase2.md).

Phase 3 page-schema renderers, the complete special-workspace plugins, installer
discovery and package conversion remain later work. This repository's gallery
uses synthetic data; authorization remains the host application's responsibility.
