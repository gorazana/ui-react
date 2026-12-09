# @gorazana/ui-react

Gorazana's React 19 / Inertia 3 component and layout kit. The kit owns fields,
columns, filters, actions, layouts, styles and tokens. Modules describe pages;
a new visual type is a kit plugin composed from the kit's parts and tokens.

Phase 2 extracts the complete shared component/layout inventory from the approved
Core Phase 1 source. It preserves the current appearance and compiles Tailwind
over the canonical design tokens. Phase 3 adds Core page-schema renderers and
the seven workspace plugin skeletons. Phase 4 defines installation and generated
application acceptance. Business-package conversion remains Phase 5 work.

## Development

```sh
npm ci
npm run build
npm test
npm run gallery:build
npm run gallery
npm run test:browser
```

For a fresh browser-test machine, first run
`npx playwright install --with-deps chromium`. `npm run verify` runs the package
build, unit tests, independent inventory check, isolated package consumer and
the complete production-browser suite. The browser suite builds and starts its
own production gallery server.

The production gallery runs at `http://127.0.0.1:4173`. Browser tests use the
production build and strict CSP; the Vite development server is not acceptance
evidence. The gallery lists every source component, including direct-only exports,
and provides light/dark and phone/desktop fixtures.

The four variant links request a real preview window at **1366 × 900** or
**390 × 844**. Browser window restrictions may open a tab instead; each ordinary
specimen reports its actual viewport width. The acceptance suite always uses
real browser viewports at the stated sizes, not a query parameter or a narrow
container inside a desktop page.

Full-layout specimens keep their canvas unobstructed. Close the preview window
or use browser Back to return; a keyboard-focusable gallery link is also revealed
at the top when tabbed to.

## Consuming the built kit

The v0.3.0 development branch targets Core `^0.9.0`; its application-bound
fixture and schema-2 installer changes are coordinated in
[the Step-5 handoff](docs/phase4/A4-STEP5.md). The released `v0.1.0` source
and its verified Core `v0.7.2` pairing remain available at that immutable tag.

This public Git repository is not published to the npm registry. Published Git
installation needs no repository token; private forks can use optional Git
credentials. See the [acceptance status](docs/phase4/STATUS.md) and
[A4 continuation](docs/phase4/A4-CONTINUATION.md) for the current release gate;
the [Core CLI handoff](docs/phase4/C1-HANDOFF.md) records the installation
contract. The committed generated-application acceptance selects released
Core v0.7.2 and its coordinated kit revision. Consult [PR 2](https://github.com/gorazana/ui-react/pull/2)
for the final candidate and merged-main gates, and [issue 1](https://github.com/gorazana/ui-react/issues/1)
for the immutable v0.1.0 publication handoff. Earlier failures remain
preserved separately in the acceptance evidence.
For an isolated package consumer, build and pack with `npm run build && npm pack`,
then install the resulting archive in the host. React, React DOM and Inertia are
peer dependencies. The package ships
ES modules, ES2020-compatible TypeScript declarations, compiled CSS, role icons,
identity assets and the existing locales.

```tsx
import { Button, Field, FormActions, FormStack } from '@gorazana/ui-react'
import '@gorazana/ui-react/styles.css'

export function Example() {
  return (
    <FormStack onSubmit={event => event.preventDefault()}>
      <Field id="team-name" name="name" label="Team name" required />
      <FormActions><Button type="submit" label="Save team" /></FormActions>
    </FormStack>
  )
}
```

Serve the packaged `dist/brand` directory at the host's `/brand` path. Load the
external kit stylesheet before mounting geometry-dependent components. Shells,
Help, routed actions and feedback consume the existing typed Inertia host props
and authorized route map; `gallery/main.tsx` demonstrates that integration with
synthetic data. The host supplies real routes, CSRF protection and authorization.

The React composition surface is for the kit and its plugins. Application modules
use Core's neutral page descriptions; they do not gain a React or CSS escape
hatch from this package. The [renderer proof](docs/phase3/renderer-proof-method.md)
and [installation format](docs/phase4/installation-format.md) describe those
shared boundaries.

## Source and scope

The source census is pinned to `gorazana/core` commit
`784c7511e1cb3638c576a001c7e727b19a134fb8`; that approved history is integrated in
Core main and released as `v0.3.0` at `aa5c7fd8a546c403e655b6eba0f49dcb034a15d9`.
See [the inventory](docs/phase2/component-inventory.md) and
[implementation plan](docs/superpowers/plans/2026-11-30-ui-phase2.md).

The [workspace plugins](docs/phase3/workspace-plugins.md) provide typed skeletons
for the seven special pages. Their business workflows and package conversion
remain separate work. This repository's gallery uses synthetic data;
authorization remains the host application's responsibility.

See [the Phase 2 verification report](docs/phase2/README.md),
[the architecture](docs/phase2/architecture.md),
[coverage ledger](docs/phase2/coverage.json) and
[behavior contract](UX-CONTRACT.md) for ownership and verification details.
