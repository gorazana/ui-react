# Phase 4 installation status

## A3 continuation, 2026-12-01

The Gorazana repositories are public. A3's public-first installation change at
`1a0da964d0c059dd635fdb3a13bc9c284b0f8bc6` passed hosted installation and
renderer verification in [run 46607360049](https://github.com/gorazana/ui-react/actions/runs/46607360049).
Its kit job found two disclosure-geometry assertion races among 360 browser
cases; the trace-supported assertion correction is pushed at
`8b1c5bc25b91e948a2e507ffbedf2e0d43827326`. All three required jobs — kit,
renderers and installation — passed in [run 46610190360](https://github.com/gorazana/ui-react/actions/runs/46610190360).
At that checkpoint, no kit implementation, contract digest, dependency or
fixture changed.

C1's subsequent actual npm application run exposed Go source accidentally
published in `dist/locales/lang.go`. The JSON-only locale packaging correction
keeps the Go embed source in the Go module and keeps both frontend catalogues
byte-identical. The packed-package check rejects Go source, and the published
Git consumer gate now runs `go mod tidy` and `go build ./...` with Go 1.26.11.
Core must select the corrected kit revision coherently for npm, Go and the
described fixture before final application acceptance.

C1's actual UI commands are implemented in [Core PR 3](https://github.com/gorazana/core/pull/3).
The merged/released Core handoff and complete generated-app acceptance remain
required. The new `scripts/phase4/` harness exercises actual published CLI
creation and package operations with npm and pnpm, real Defender login, the
described list's schema/search/paging, idempotency and a restarted application
after removal. `revisions.json` explicitly labels a prerelease rehearsal until
the released C1 merge commit is selected. A passing rehearsal is not final
Phase 4 acceptance.

The first hosted rehearsal, [run 46612305795](https://github.com/gorazana/ui-react/actions/runs/46612305795),
stopped in both managers at Core's compatibility check: the unreleased
`v0.6.1-0.20261201084227-8d61eb2aec52` pseudo-version is not accepted by the
stable `>=0.3.0` range. No browser pass is claimed from that run. Final acceptance
will select C1's actual stable release; the compatibility range is unchanged.

The [A3 continuation plan](A3-ACCEPTANCE.md) records current gates. The
[named-variants API and compatibility policy](NAMED-VARIANTS.md) is agreed by
both lanes; its Core implementation remains C1's separate follow-up.

The [current continuation checkpoint](A3-ACCEPTANCE.md#current-external-gate-and-continuation)
records the green UI branch and the remaining Core-owned Windows blockers.
Final application acceptance, main merge and the `v0.1.0` tag remain pending
C1's verified merged stable release. The accessor is separately implemented
on an unreleased Core follow-up branch, as recorded in the named-variants decision.

## Historical A2 checkpoint

The version 1 kit installation contract and the prepared private Git npm package
are implemented. The actual Core CLI-generated application proof is **not yet
accepted**. This file records the observed dependency boundary; it does not turn
a local fixture or mock installer into a CLI proof.

## Completed kit work

- Package/build `0.2.0`, selector `react`, kit ID `gorazana.react`, and Core
  schema majors 1 and 2 are published with the exact client contract digest.
- npm Git `prepare` builds compiled CSS, declarations, public renderer entries,
  the shipped Core client manifest and validated versioned installation data.
- The Vite plugin validates active module bindings, exact workspace shims,
  paths, missing implementations and plugin contract digests before bundling.
- Ordinary described modules declare `ui.react: []` and require no page TSX or
  CSS. Seven special pages are discovered from explicit `ui/react/` bindings
  and compile into lazy package entry chunks.
- The handoff defines npm/pnpm manager preservation, frozen lockfiles, exact
  npm/Go Git revision pairing, canonical tokens/assets, TypeScript wiring,
  Go bootstrap and manifest embedding, managed-file ownership and the shared
  Inertia component. It preserves B2's staging/conflict rules.
- The source-only described test package registers an authenticated list with
  real Core module, route, permission, compilation and response adapters.
- [Pristine local Git installation evidence](git-install-evidence.json) at
  `6c8afc8b7614741216fd76ff90637fe87a162184` covers npm preparation, strict
  consumer composition, Vite and all seven lazy entries. A separate Go consumer
  resolved both modules at that SHA without replacements and compiled the
  actual npm-installed client manifest. This scope uses a local Git mirror.
- [Packed consumer evidence](packed-consumer-evidence.json) covers the final
  runtime source, strict declarations and rendering without app-specific aliases.

## C1 delivery

The exact spec was delivered to the active CLI lane in
[issue 1, comment 7288187159](https://github.com/gorazana/ui-react/issues/1#issuecomment-7288187159),
with the strict consumer correction in
[comment 7288420708](https://github.com/gorazana/ui-react/issues/1#issuecomment-7288420708).
The current test and credential status was delivered in
[comment 7288791084](https://github.com/gorazana/ui-react/issues/1#issuecomment-7288791084).

At the inspected CLI branch `cli/modern-command-surface`, commit
`ffcbd1f4f29257a464119c2b4875babf57cca4f8`, there is no `ui` command registration
or `new --ui` flag in the command sources. The branch has merged B2's work.
No C1 implementation revision or generated-app proof had been returned in the
handoff thread at this checkpoint. Core files were not changed by this lane.

## Hosted credential failure

[Run 46490633940](https://github.com/gorazana/ui-react/actions/runs/46490633940),
kit commit `d55c833f62c26d02c60f6050ce4d9637259d83d0`, tried
`GORAZANA_CI_TOKEN` and then `GORAZANA_READ_TOKEN` using the normal Git credential
helper. Neither configured token passed HTTPS Git reads of both private
repositories. Installation job `142102151097` failed at that explicit preflight;
artifact `15412995456` preserves the result. The previous run reported GitHub's
invalid-credential error during the Core fetch. The browser jobs run separately,
and the installation gate remains required. No credential values were logged.

## Remaining acceptance

1. Repair one configured CI credential with read access to `gorazana/core` and
   `gorazana/ui-react`; rerun the installation job on the same pushed commit.
2. C1 publishes both CLI commands through its staged installer and shares the
   immutable CLI/Core revision. Resolve any host bootstrap integration questions
   in the existing issue rather than inventing a second neutral wire schema.
3. Run the real `gorazana new <app> --ui react`, install the described fixture
   through the normal package command, and show its described list in the running
   generated application. Exercise search/paging, current startup manifest
   compatibility, strict CSP, both themes and viewports, and `ui use react`
   idempotency with the recorded npm/pnpm manager.
4. Record exact kit, CLI/Core and fixture SHAs, actual commands, browser evidence,
   and successful hosted CI. Do not mark Phase 4 complete until these pass.

Defender, Tenancy and other business packages remain outside this phase.
