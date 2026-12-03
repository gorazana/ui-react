# Phase 4 installation status

## A4 release evidence — 2026-12-03

**Released Core v0.7.2 contains the title correction and coordinated kit pin.**
The final acceptance manifest selects its exact public commit
`c3fd50a3f501c1532a0b109e79135748fc35e06b` and actual kit/fixture revision
`b216d7202cede706406aff8d38e17519a9f546e6`. Use [UI PR 2](https://github.com/gorazana/ui-react/pull/2)
to track the final candidate and merged-main gates, and
[issue 1](https://github.com/gorazana/ui-react/issues/1) for the immutable
v0.1.0 handoff. Earlier failures remain distinct historical evidence.

| Gate | Observed result | Exact source and evidence |
| --- | --- | --- |
| Core v0.7.0 application acceptance, npm and pnpm | FAIL: `document-title` | UI source [14602a5ed914636adf3b4a5e2e417ec3b3b01834](https://github.com/gorazana/ui-react/commit/14602a5ed914636adf3b4a5e2e417ec3b3b01834); [run 47064090715](https://github.com/gorazana/ui-react/actions/runs/47064090715) |
| Standard kit, renderers and installation jobs | PASS: all three jobs | UI source [b216d7202cede706406aff8d38e17519a9f546e6](https://github.com/gorazana/ui-react/commit/b216d7202cede706406aff8d38e17519a9f546e6); [run 47070575044](https://github.com/gorazana/ui-react/actions/runs/47070575044) |
| Updated Core installer pin, [PR 58](https://github.com/gorazana/core/pull/58) | PASS: 13 applicable jobs and normal merge | Source [e3c8a88a57addcd9afa3673ada2b56250813ecbd](https://github.com/gorazana/core/commit/e3c8a88a57addcd9afa3673ada2b56250813ecbd), merge `c3fd50a3f501c1532a0b109e79135748fc35e06b`; [Core run 47071787789](https://github.com/gorazana/core/actions/runs/47071787789), [CLI run 47071787833](https://github.com/gorazana/core/actions/runs/47071787833) |
| First Core v0.7.1 application check with older kit `721d35` | FAIL: phone action targeted hidden numbered pagination | UI source [9bdd2fa78a635f294636cd1be70d895de8e2b707](https://github.com/gorazana/ui-react/commit/9bdd2fa78a635f294636cd1be70d895de8e2b707); [run 47072725656](https://github.com/gorazana/ui-react/actions/runs/47072725656) |
| Corrected Core v0.7.1 application check with older kit `721d35` | PASS: complete npm and pnpm lifecycle | UI source [37a5d5e342052a3ed4c362a85b0df598bb270528](https://github.com/gorazana/ui-react/commit/37a5d5e342052a3ed4c362a85b0df598bb270528); [application 47074632183](https://github.com/gorazana/ui-react/actions/runs/47074632183), [standard 47074632209](https://github.com/gorazana/ui-react/actions/runs/47074632209) |
| Exact-main Core patch gate and immutable v0.7.2 | PASS: all 17 verification jobs, tag and public Go origin | `c3fd50a3f501c1532a0b109e79135748fc35e06b`; [manual run 47075162769](https://github.com/gorazana/core/actions/runs/47075162769), `release_minor=false` |
| Final v0.7.2/current-kit application and standard gates | Required gate; consult [PR 2](https://github.com/gorazana/ui-react/pull/2) for exact candidate/main results | Both package managers must complete the lifecycle with actual kit b216; all three standard jobs are also required |
| UI main merge and v0.1.0 publication | Procedure in [A4 continuation](A4-CONTINUATION.md#final-ui-publication-procedure); exact handoff in [issue 1](https://github.com/gorazana/ui-react/issues/1) | Normal merge, five successful resulting-main jobs, then absent immutable v0.1.0 at that verified commit |

Both v0.7.0 application jobs pass ordinary installation, the three
pre-removal bytewise idempotency checks, normal sign-in, and the initial
document/schema checks. Later data queries, paging/search, the remaining
theme/viewport cases, ordinary removal and the restarted-server checks were
not reached. The passing standard suite separately records **869 unit tests
across 109 files, 360 kit browser cases and 72 renderer browser cases**. Its
distribution JavaScript closure is **172,355 gzip bytes** with
`networkVerified: false`; that result is distribution-size evidence only.

The preceding PR 58 [CLI run 47066599528](https://github.com/gorazana/core/actions/runs/47066599528)
**FAILS** on source [2e87e4f0be8733717904de16c4753215ffac40d7](https://github.com/gorazana/core/commit/2e87e4f0be8733717904de16c4753215ffac40d7)
at the final npm identity assertion. The real `14602a5` kit installation and
package add/remove passed, but the workflow still selected fixture `721d35b`
and expected that old npm SHA. The follow-up changes exactly those two SHA
literals in `.github/workflows/cli.yml`; all other bytes and assertions are
unchanged. The final replacement runs above pass all applicable jobs.

The following [CLI run 47068386511](https://github.com/gorazana/core/actions/runs/47068386511)
failed real fixture preflight on the misplaced schema-1 Starter caret range.
UI b216 restores the existing `Starter: ">=0.3.0"`, declares the supported
minor separately as `Core: "^0.7.0"`, and tests actual catalogue preflight.
The regression failed before correction; both fixture tests pass under race
against released v0.7.0. Released Core v0.7.2 selects this exact kit.

The document-title correction in [Core PR 47](https://github.com/gorazana/core/pull/47)
is now released in **v0.7.1**, at
`09d9f1d0ae306d198fc4bc6da537304e6d071a8d`. Its public Go origin and
[all 17 manual checks](https://github.com/gorazana/core/actions/runs/46975211678)
are verified. After the phone harness correction, both complete application
lanes pass. Each manager completes 16 installed captures and exact query
responses, four authorized API checks, four idempotency checks
(548/548/882/872 files), normal removal, rebuild and fresh-server removal
checks in all four theme/viewport scenarios. Page, data and schema each
return 404 after removal: 12 checks per manager. Every installed capture has
the exact server title and one title element, with no page, console, HTTP or
CSP problems. All 16 full axe scans per manager have zero violations; 16
incomplete contrast records covering 18 nodes remain unverified manually.
This release still selects kit `721d35`, so its complete application pass
cannot replace final acceptance of `b216d720`.
The [permanent v0.7.1 record](https://github.com/gorazana/records/blob/5e99a89fafc1673125010592132e3a8ba30ecca7/ui-react/phase4/core-v0.7.1-2026-12-03/README.md)
preserves the original failure and corrected pass separately, including four
verified archive digests and all 269 member hashes.

PR 58 merged with all applicable jobs passing. Its exact-main manual gate
then passed all 17 verification jobs, including Windows. Linux Go/race has
3,909 passing results, eight reported skips and zero failures; Windows has
3,869 passing results, ten reported skips and zero failures. Both have 71
passing packages and full vet; all four npm/pnpm CLI lanes and both Native
jobs pass. The minor helper is separately skipped for `release_minor=false`.

**Core v0.7.2** was created at that verified, unchanged main commit after a
fresh absence check. Go 1.26.11 resolves public `refs/tags/v0.7.2` to
`c3fd50a3f501c1532a0b109e79135748fc35e06b`, with module checksum
`h1:wA/ac5S0T8kvnnrJZX+tYM3aGT2m+8LIdhxpxhnKL54=`. Final application
acceptance must use this stable pair without module replacements. Its source,
counts, run links and subsequent main/tag status belong to the live PR/issue
record above; neither old-kit diagnostics nor standard checks alone substitute.
Keep the recorded v0.6.2 and v0.7.0 failures as separate historical records.
The [v0.7.0 evidence](https://github.com/gorazana/records/blob/1c38230dcb4258b04680e92792d4bf99e6b5a84b/ui-react/phase4/core-v0.7.0-2026-12-03/README.md)
preserves both original artifact hashes and the exact boundary of completed checks.

[A4's continuation](A4-CONTINUATION.md) is the current procedure. The step-5
UI companion follows the initial UI release and the final APIs in
[Core cohort PR 54](https://github.com/gorazana/core/pull/54). P-C3 Data waits
for released ports steps 14+15 and 17; P-E2/P-X4 UI and shell work follows
later with B4/C3. No force-push, v1.x tag or unrelated Phase 5 conversion is
authorized.

## Historical A3 integration checkpoint — 2026-12-02, before v0.6.3

The following records the earlier checkpoint and its failed manual gate.
Its release prerequisites and next-step instructions are superseded by the
current A4 checkpoint above.

**At this checkpoint, the Core corrections and Windows release-gate fix had
merged; the replacement manual release gate and application acceptance were
pending.** The earlier manual run remains a recorded failure. The owner authorized A3 to finish the Core work
without waiting for C1/C2. The four application corrections were committed
and pushed, reviewed, and merged only after their applicable checks passed.

| Historical owner item | Result at that checkpoint | Exact identity |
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

Main at that checkpoint was the merge SHA; its
[Core push 46841096064](https://github.com/gorazana/core/actions/runs/46841096064)
and [CLI push 46841096022](https://github.com/gorazana/core/actions/runs/46841096022)
were pending at that checkpoint. A replacement manual run had not yet been
dispatched. The then-required gate was all **17** verification jobs,
including Windows, before creating immutable v0.6.3, with the minor-tag
helper disabled for the patch. Core v0.6.3 was subsequently released; no
new v0.6.3 dispatch is required.

The published UI checkpoint `1ce7d5c1bb5d562a25aa8bae329d8f7862474279`
passes kit, renderers and installation on both
[push 46839874813](https://github.com/gorazana/ui-react/actions/runs/46839874813)
and [PR run 46839882873](https://github.com/gorazana/ui-react/actions/runs/46839882873).
Those standard checks did not replace the actual generated-app proof. The
acceptance manifest at that checkpoint still selected v0.6.2 and awaited the
verified v0.6.3 release. The accepted kit/fixture revision, Defender revision,
application assertions and original failure evidence were unchanged. See
[the historical A3 procedure](A3-ACCEPTANCE.md#owner-authorized-core-completion).

Owner decisions were reread, including the **2026-12-02 No legacy** override.
Architecture steps now introduce the final names and remove superseded forms
in the same step; there is no additive-only or keep-aliases-until-F rule.
Each breaking step uses the next three-part `v0.MINOR.0` with matching companion
PRs and upgrade rules. Phase F describes the end state. No v1.x tag or unrelated
UI Phase 5 conversion is authorized. The completed B3 step-5 extension-point
registry was absent from the inspected main; partial validation, container
and kernel-error work did not satisfy it. P-C3 was unstarted. The current A4
prerequisites above supersede this historical scheduling checkpoint.

## Historical v0.6.2 application acceptance — 2026-12-01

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
