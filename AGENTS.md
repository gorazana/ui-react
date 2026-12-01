# Gorazana UI kit instructions

## Approved scope

Work from the approved `gorazana/core` plan in `docs/ui-react-plan.md`,
`docs/ui/phase0/`, and `docs/ui/phase1/` at `v0.3.0` or a later approved revision.
The Phase 2 source census remains pinned to the revision recorded in this
repository's inventory.

Phase 2 includes every shared Core component and layout, compiled Tailwind over
the canonical tokens, adapted shadcn behind kit-owned APIs, the current visual
appearance, strict-CSP checks for every primitive, axe checks, and the complete
light/dark phone/desktop gallery. Stop at the end of Phase 2 for owner review.
Do not convert package pages or begin the later renderer and installer phases
without a new owner instruction.

The owner accepted Phase 2 at `9e0a0a289577f636e0ad33469afa48ee86a3587a`
and on 2026-11-30 authorized Phases 3 and 4. Implement every described renderer,
compound pages and drawers, seven kit workspace plugin skeletons, the shared
renderer verification suite and performance budgets, and the installation
contract/handoff to Core lane C1. Commit **and push after every finished
renderer**. Stop at the end of Phase 4 with exact-SHA CI evidence. Defender and
Tenancy conversion (Phase 5) is not authorized. Preserve Core lane B2's work.

## Commit and push checkpoints

After every completed component group, commit **and push** the checkpoint.
During sustained work, push at least every few hours. A local commit alone is
not a saved checkpoint.

If main is not ready, commit and push the work in progress to a separate branch.
Preserve concurrent work and report the branch and exact pushed SHA. Do not
leave the only copy of a component group in a local working directory.

## Verification and handoff

Run the checks appropriate to each change. Final Phase 2 acceptance requires
green CI on the exact pushed SHA, covering the build, unit tests, inventory,
packed consumer, production gallery, strict CSP, and axe checks. Preserve the
scope and qualifications of the manual accessibility review.

CI first verifies anonymous access to the public Core and kit repositories.
Only when that fails does it try `GORAZANA_CI_TOKEN`, then `GORAZANA_READ_TOKEN`,
as `GH_TOKEN` for private dependency access. Public installation does not
require either secret, and stale secrets must not break it.
Its own-repository checkout uses the job's
`github.token`, matching Core's CI pattern and repository permissions.
Keep checkout credentials out of the working tree and never record token values.

Report pass/fail per acceptance item, the pinned source revision, the exact
published kit SHA, and the hosted CI run. Stop before package conversion.
