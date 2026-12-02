# Phase 4 installation status

## Current A3 integration checkpoint

**The Core corrections and Windows release-gate fix are merged; a fresh full
manual release gate and application acceptance remain pending.** The earlier
manual run remains a recorded failure. The owner authorized A3 to finish the Core work
without waiting for C1/C2. The four application corrections were committed
and pushed, reviewed, and merged only after their applicable checks passed.

| Owner item | Result | Exact identity |
| --- | --- | --- |
| Merge Core PR 13, catalogue owner | PASS | `b883f6858b81e06fa775e0030f4c6ea2dd4f5796` |
| Merge Core PR 14, shell-less layout | PASS | `fa6ea80df7831b40d6b9885eeb1b3b8f4d37c91e` |
| Merge Core PR 20, missing-theme default | PASS | `29639b03f2f6e8290639e91db99e6df70cf78afc` |
| Implement and merge Core PR 27, generated i18n/product bridge | PASS | Source `7f0aca397b6b18da46ea098127248e17e6d4ad9c`; merge `ae21b43535e8bfc5e6d5cad1de8b128bd02ec949` |
| Repair Windows archive drain, Core PR 31 | PASS; merged after green source checks | Source `09cb05efb599b3a18bcb8f77556f9e147a1d9915`; merge `20a3851397d4cdec4ee36e319571e85c82eac700` |
| Publish immutable Core v0.6.3 | BLOCKED; prior manual gate FAIL, replacement NOT RUN | Failed run `46833122256` at `ae21b43535e8bfc5e6d5cad1de8b128bd02ec949`; tag absent |
| Rerun actual npm/pnpm acceptance, merge UI PR 2 and tag v0.1.0 | NOT RUN; awaiting verified v0.6.3 | PR 2 remains draft; tag absent |
| P-C3 Data step 10 | NOT RUN; prerequisite absent | B3's complete P-B step 5 is not on inspected Core main |

The bridge synchronizes both real message stores before the initial render
and on every described/special-page render. Navigation/back and missing/null
i18n/product reset tests pass. C2 was notified in
[PR 27](https://github.com/gorazana/core/pull/27#issuecomment-7329995018);
the change does not edit `cmd/gorazana` or CI. The
[Core correction report](CORE-INTEGRATION-FIXES.md) records its scope and evidence.

On the bridge merge candidate `ae21b43535e8bfc5e6d5cad1de8b128bd02ec949`,
[Core push 46779195326](https://github.com/gorazana/core/actions/runs/46779195326)
passes all **10** applicable jobs and
[CLI push 46779195344](https://github.com/gorazana/core/actions/runs/46779195344)
passes all **3** applicable jobs. Windows and the reusable release matrix were
skipped by push policy; those are not passes.

The owner then dispatched [manual run 46833122256](https://github.com/gorazana/core/actions/runs/46833122256)
on that exact SHA with `release_minor=false`. **16 of 17 verification jobs PASS;
Windows Core FAILS.** Both Windows package-manager cases and Windows Native
cancellation pass. Windows job
[143294902049](https://github.com/gorazana/core/actions/runs/46833122256/job/143294902049)
times out in `testing/archtest` after 600 seconds; its subsequent vet and
app/standalone-package checks are not reached. The archived test trace and a
4096-byte pipe reproduction identify the cause: Git is still writing trailing
archive padding after the tar reader reaches EOF, while the parent waits for
Git without draining stdout. The bridge's `internal/appui` Windows suite passes.

The archive-reader correction and regression tests are committed and pushed at
`09cb05efb599b3a18bcb8f77556f9e147a1d9915`,
[Core PR 31](https://github.com/gorazana/core/pull/31), branch
`a3/phase4-archive-drain`. Focused race tests, vet, independent review and the
full local architecture race suite pass. Exact-source hosted
[Core 46839287885](https://github.com/gorazana/core/actions/runs/46839287885)
passes all **10** applicable jobs and
[CLI 46839212616](https://github.com/gorazana/core/actions/runs/46839212616)
passes all **3**. PR 31 then merged as
`20a3851397d4cdec4ee36e319571e85c82eac700`. See
[the release failure and merged correction](CORE-INTEGRATION-FIXES.md#manual-release-failure-and-merged-correction).

Current main is that merge SHA; its
[Core push 46841096064](https://github.com/gorazana/core/actions/runs/46841096064)
and [CLI push 46841096022](https://github.com/gorazana/core/actions/runs/46841096022)
are pending at this checkpoint. A replacement manual run has not been
dispatched. The owner-requested command is
`gh workflow run ci.yml --repo gorazana/core --ref main -f release_minor=false`;
the connected GitHub tool cannot dispatch it, and no browser sign-in is requested.
Record the new run's exact main SHA and require all **17** verification jobs,
including Windows, before creating the immutable `v0.6.3` tag. The minor-tag
helper remains disabled for this patch.

The published UI checkpoint `1ce7d5c1bb5d562a25aa8bae329d8f7862474279`
passes kit, renderers and installation on both
[push 46839874813](https://github.com/gorazana/ui-react/actions/runs/46839874813)
and [PR run 46839882873](https://github.com/gorazana/ui-react/actions/runs/46839882873).
These standard checks do not replace the actual generated-app proof. The
acceptance manifest still selects v0.6.2; it will change only after v0.6.3 and
its exact commit are published and verified. The accepted kit/fixture revision,
Defender revision, all application assertions, and the original failure evidence
remain unchanged. See [the continuation procedure](A3-ACCEPTANCE.md#owner-authorized-core-completion).

Owner decisions were reread, including the **2026-12-02 No legacy** override.
Architecture steps now introduce the final names and remove superseded forms
in the same step; there is no additive-only or keep-aliases-until-F rule.
Each breaking step uses the next three-part `v0.MINOR.0` with matching companion
PRs and upgrade rules. Phase F describes the end state. No v1.x tag or unrelated
UI Phase 5 conversion is authorized. The completed B3 step-5 extension-point
registry is still absent from inspected main; partial validation, container
and kernel-error work does not satisfy it. P-C3 remains unstarted. Read the
revised prompts before continuation, including the P-X4 companion changes at
earlier breaking steps and its later UI work coordinated with P-E2.

## Recorded v0.6.2 application acceptance, 2026-12-01

**Phase 4 application acceptance fails against released Core v0.6.2.**
UI PR 2 remains draft; its main merge and `v0.1.0` tag are gated on the complete
npm and pnpm application proof. C1's CLI and named-variants handoff are consumed.

The tested acceptance head is
`53c0dfc011aaaa0249d81054b697140ea5292eb4`. Core is exactly
`v0.6.2` / `eac40b6d5fcd95525d9b69a4486378ff240191d6`; the generated
application selects C1's coherent npm/Go/fixture kit revision
`721d35bad219275f3689dadbcb191befec805d87`, build `0.2.0`. Neither manager
uses a local Go replacement. Go 1.26.11, Goravel v1.18.0, React 19.3.1 and
Inertia 3.11.0 were observed in both generated applications.

| Gate | Result | Evidence |
| --- | --- | --- |
| Kit, renderers, public installation | PASS on push and PR | [Push 46668902689](https://github.com/gorazana/ui-react/actions/runs/46668902689), [PR 46668917888](https://github.com/gorazana/ui-react/actions/runs/46668917888) |
| Actual npm CLI/application lifecycle | FAIL at installed browser heading | [Job 142718374374](https://github.com/gorazana/ui-react/actions/runs/46668902498/job/142718374374) |
| Actual pnpm CLI/application lifecycle | FAIL at installed browser heading | [Job 142718374832](https://github.com/gorazana/ui-react/actions/runs/46668902498/job/142718374832) |
| UI main merge and v0.1.0 | BLOCKED | Both complete application jobs must pass |

Both managers pass ordinary creation, `ui use react`, `new --ui react`,
Defender and described-fixture addition, revision checks, and three bytewise
idempotency checks (548, 548 and 878 files). Normal login returns 303 to
`/dashboard`; anonymous page/data/schema requests return 403. The first browser
view then displays untranslated module and pagination keys inside the 240px
left grid column. Search, paging, full theme/viewport and accessibility checks,
ordinary removal and the restarted application after removal were not reached.

The [retained result](core-v0.6.2-acceptance-evidence.json) records both jobs,
artifact and summary digests, command outcomes, identities and unexecuted gates.
[A3's Core integration handoff](https://github.com/gorazana/ui-react/issues/1#issuecomment-7314305161)
identifies the catalogue-owner projection, kit message-store synchronization
and supported shell-less layout fallback corrections. The preceding npm
canonical Git URL assertion defect is fixed at the tested head; npm now reaches
the same actual browser failure as pnpm. Browser assertions remain intact.

Public repositories install anonymously; optional credentials remain available
for private forks. The JSON-only locale packaging and actual installed npm-tree
Go regression remain covered by the green installation gate. The
[named-variants decision](NAMED-VARIANTS.md) is implemented and released in
Core v0.6.2, with the optional-interface consumer preserving older-Core support.

### Historical correction preparation

At that checkpoint, A3 had committed and pushed three independently reviewed fixes:
[Core PR 13](https://github.com/gorazana/core/pull/13) at
`8d2bf6edf68929c613c6bb1055b1b1f6e837bd30` carries the authorized compiled
page owner into catalogue selection; [Core PR 14](https://github.com/gorazana/core/pull/14)
at `7ba03f1a925fee87aed4167784500d40d3e70bc7` repairs the supported shell-less
layout. The catalogue race/vet/architecture gates and all 28 layout component
tests, full TypeScript check and production build pass locally. Its initial
test-fixture type error was corrected in a forward commit; the report retains
the original hosted failure. Local browser geometry is not
claimed. Both PRs now pass all applicable Core and CLI jobs, including npm,
pnpm and Native.

[Core PR 20](https://github.com/gorazana/core/pull/20),
`4fdca4dd16b4dffeddcce4c3e82e5739029c7b30`, also corrects startup's
missing-theme fallback to `system`. The exact-source DOM check passes 10/10,
the existing PublicLayout tests pass 3/3, and full TypeScript checking passes.
This additional source/DOM finding is distinct from the earlier browser
failure; the actual dark-mode application cases were not reached. Its hosted
checks were pending when this preparation checkpoint was recorded. At that
time, the generated startup i18n/product bridge and a stable Core release
remained required. The current integration result above supersedes that handoff.

[The correction report](CORE-INTEGRATION-FIXES.md) records exact scope,
verification and the [original C1 handoff](https://github.com/gorazana/ui-react/issues/1#issuecomment-7326935125).
These PRs do not change the failed v0.6.2 acceptance result or unlock UI PR 2.

The [acceptance procedure and continuation](A3-ACCEPTANCE.md#released-core-acceptance--2026-12-01)
records the next gate. Updated architecture owner decisions are merged on Core main at
`0d24c2db5d14e48baaf099a8385d478d9d7f61c0`: all A–F are authorized, all tags
use three numbers, and no v1.x tag is permitted. P-C3 Data still requires B3's
P-B step 5 on main. At the inspected Core main checkpoint,
`52b913586554bdeae876d2c6c7083b8232cbe52c`, B3's PR 12 is an unmerged
step-4 checkpoint, so P-C3 remains NOT RUN. P-X4 belongs with P-E2 in Phase E.
These architecture tasks
do not authorize unrelated Defender/Tenancy page conversion.

## Historical A2 checkpoint

The version 1 kit installation contract and the prepared private Git npm package
are implemented. The actual Core CLI-generated application proof is **not yet
accepted**. This file records the observed dependency boundary; it does not turn
a local fixture or mock installer into a CLI proof.

### Completed kit work at the A2 checkpoint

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

### C1 delivery at the A2 checkpoint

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

### Historical hosted credential failure

[Run 46490633940](https://github.com/gorazana/ui-react/actions/runs/46490633940),
kit commit `d55c833f62c26d02c60f6050ce4d9637259d83d0`, tried
`GORAZANA_CI_TOKEN` and then `GORAZANA_READ_TOKEN` using the normal Git credential
helper. Neither configured token passed HTTPS Git reads of both private
repositories. Installation job `142102151097` failed at that explicit preflight;
artifact `15412995456` preserves the result. The previous run reported GitHub's
invalid-credential error during the Core fetch. The browser jobs run separately,
and the installation gate remains required. No credential values were logged.

### Remaining acceptance at the A2 checkpoint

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
