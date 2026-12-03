# A3 phase 4 acceptance plan

The owner authorized this continuation on 2026-12-01 from
`d4cd580804eb8ba35229fead91023d3774d76e63`. This plan supplements the existing
Phase 3/4 plan, installation format and C1 handoff; the current owner instruction
supersedes their historical private-repository blocker.

## Constraints

- Goravel exactly v1.18.0, Go 1.26.11, React 19 and Inertia 3.
- Preserve kit ownership, concrete DTOs, strict CSP and the seven workspace
  skeletons. Do not begin UI Phase 5. The subsequent owner instruction explicitly
  authorizes A3's Core corrections, generated `internal/appui` bridge, merges
  and v0.6.3 release without waiting for C1/C2. Preserve C2's `cmd/gorazana` and
  CI ownership and concurrent B2 work.
- Commit and push every finished item. Never force-push.
- Merge only with every required job green on the candidate. Tag `v0.1.0`
  on the resulting UI main commit, then report that exact SHA to C1 in issue 1.
- Read Core's binding [owner decisions](https://github.com/gorazana/core/blob/main/docs/architecture/owner-decisions.md)
  before every step. All architecture phases A–F proceed, using full
  `v0.MINOR.PATCH` tags and no v1.x tag. The 2026-12-02 **No legacy** override
  requires final names directly and removal of superseded forms in the same
  step. Each breaking step ships as the next `v0.MINOR.0` with matching
  companion changes and upgrade rules; no deprecation/alias period is kept.
  Phase F is the end state, not a separate cleanup gate.

## Work and evidence

- [x] Public installation: remove the mandatory-token preflight in
  `.github/workflows/ci.yml`, try anonymous HTTPS first, retain optional private
  token fallback and preserve a hard failure if no access method works.
  Validate shell/YAML, exercise anonymous access with absent and stale secrets,
  and run all three hosted jobs on the pushed branch head.
- [ ] CLI acceptance: Core PR 3's merge and release identities are recorded in
  the v0.6.2 result; the corrected acceptance target is v0.6.3. Use its actual
  `new --ui react`, `add`, `remove` and `ui use react`
  commands with npm and pnpm. Record matching Go/npm kit revisions, the running
  described fixture list, search/paging, same-revision idempotency, removal,
  production build and browser evidence. Distinguish any prerelease rehearsal
  from acceptance of merged Core.
- [ ] Publication: reconcile current main without rewriting history, require
  the hosted kit, renderers and installation gates plus generated-app evidence,
  merge the branch, then create the absent `v0.1.0` tag without moving any tag.
  Report the release SHA and results in `gorazana/ui-react` issue 1.
- [x] Named variants: agree with C1 on `(*CompiledPage).Variants() []VariantID`
  semantics and the generated-code compatibility policy. Record the API's first
  supported Core release when it exists; do not silently raise the kit's
  existing `>=0.3.0` floor or imply the API exists in PR 3.

## Review focus

Public installs must succeed with no secrets and with stale optional secrets.
Private access must still fail clearly if neither token works. Acceptance must
exercise a real CLI-generated app and normal package lifecycle, retain current
authorization/CSRF, and use the selected package manager. Unknown schema IDs,
named variants and unsupported schema majors must never fall back to a different
page or bypass authorization. Existing tags and concurrent branch work must be
preserved.

## Recorded continuation checkpoints

- Public-first access is pushed at
  `1a0da964d0c059dd635fdb3a13bc9c284b0f8bc6`. Local absent-secret and stale-secret
  probes both used anonymous Git successfully; the 15 installer tests passed.
  Hosted run [46607360049](https://github.com/gorazana/ui-react/actions/runs/46607360049)
  passed `installation` (job 142503452055) and `renderers` (job 142503451601).
  The installed fixture and fresh remote npm preparation completed without a
  repository token. The overall run failed its separate kit browser job.
- That kit job passed 358 of 360 browser cases. Its two floating-help bounds
  failures measured native disclosure before the next positioned frame; both
  following trace frames and failure screenshots show the corrected panel.
  The assertion now polls the same four bounds, with the same one-pixel
  tolerance and configured timeout. Runtime code is unchanged. Independent
  local checks passed 869 unit tests, typecheck and four-project test discovery;
  the corrected head `8b1c5bc25b91e948a2e507ffbedf2e0d43827326` passed all three
  hosted jobs in [run 46610190360](https://github.com/gorazana/ui-react/actions/runs/46610190360):
  kit 142513120980, renderers 142513121615 and installation 142513121601.
- C1's [compatibility proposal](https://github.com/gorazana/ui-react/issues/1#issuecomment-7305369075)
  and [A3's acceptance](https://github.com/gorazana/ui-react/issues/1#issuecomment-7305404382)
  agree on the accessor and optional-interface generated consumer. The kit
  remains compatible with the existing neutral Core floor; named generation
  requires a Core release that actually contains the additive accessor.
  C1 [confirmed the full decision](https://github.com/gorazana/ui-react/issues/1#issuecomment-7305831808);
  [NAMED-VARIANTS.md](NAMED-VARIANTS.md) records its semantics and follow-up tests.
- The generated-application workflow and `scripts/phase4/` run the actual
  published CLI separately with npm and pnpm. Independent review strengthened
  bytewise idempotency to include Core and package ownership/publication files,
  and added independent installed Go and JavaScript revision checks. The
  browser proof uses normal Defender login, verifies the real described
  schema/data and restarts after normal package removal. At that checkpoint,
  the manifest said `pre-merge-rehearsal`; final acceptance requires C1's merged
  and released Core identity and a fresh pass with both managers.
- The first rehearsal [46612305795](https://github.com/gorazana/ui-react/actions/runs/46612305795)
  stopped both managers at the stable Core compatibility range, before browser
  execution: its explicitly selected `8d61eb2` resolves to an unreleased Go
  pseudo-version. The final proof must use C1's stable release. No compatibility
  range or acceptance assertion was relaxed.
- C1's [real npm app finding](https://github.com/gorazana/ui-react/issues/1#issuecomment-7306081034)
  identified `dist/locales/lang.go` in the npm artifact. A new packed-artifact
  assertion failed on that exact file before the JSON-only packaging change.
  Afterward, the packed ES2020 consumer and SSR passed with 355 files; English
  and French catalogues remain byte-identical to source. A fresh `/tmp` consumer
  installed the real tarball using npm's warmed offline cache, then passed
  actual Go 1.26.11 `go mod tidy` and `go build ./...`; its installed locales
  were exactly `en.json` and `fr.json`. The initial online install was terminated,
  so Git acquisition remains a hosted gate. The Git installation
  gate now also runs actual Go 1.26.11 `go mod tidy` and `go build ./...` over
  the installed npm tree. The local full unit run, including a one-worker
  retry, ended with `ERR_IPC_CHANNEL_CLOSED` rather than an assertion result;
  the unchanged source suite must still pass in the fresh hosted kit job.
- Private-fork review found that access probes must use the candidate's
  declared `package.json.repository.url`, matching the Git installer, rather
  than always probing the public upstream kit. The workflow now validates that
  exact HTTPS source and probes it for both anonymous and optional-token access.
  The controlled private-source probe failed before the correction and passed
  afterward, including fallback from a stale CI token to the read token. Public
  no-token and stale-token cases continue to select anonymous access.
- Opening PR 2 exposed another installation-job issue: pull-request events set
  `GITHUB_SHA` to an unpublished synthetic merge commit, which Go cannot resolve.
  [Job 142527461580](https://github.com/gorazana/ui-react/actions/runs/46614363061/job/142527461580)
  failed on that unknown revision. The installation job now checks out the
  actual PR head (or event commit for non-PR runs), records both identities,
  and uses the checked-out candidate for the Go and npm installation proof.
  Kit and renderer integration checks keep their existing checkout behavior.
- Both [push 46615019231](https://github.com/gorazana/ui-react/actions/runs/46615019231)
  and [PR 46615031093](https://github.com/gorazana/ui-react/actions/runs/46615031093)
  passed all three jobs at `77bc182671a8d7b8b34a76c99ca5f0844e0bafa8`:
  869 unit tests, 360 kit browser cases, 72 renderer browser cases and public
  installation including the Go consumer regression. The repository README and
  C1 handoff now describe public Git access and the implemented Phase 3/4 scope;
  historical A2 evidence remains explicitly historical.

## Historical external gate checkpoint

At the 2026-12-01 continuation checkpoint, Core PR 3 remains draft and unmerged
at `64fec99069a4e06bb7ea7c72359d4e4662873101`. C1 owns the remaining Windows
process-shutdown and pnpm staging-junction publication corrections. C1 has
[confirmed no additional kit change is required](https://github.com/gorazana/ui-react/issues/1#issuecomment-7307479923).
Linux verification alone does not replace C1's final Windows gates.

The latest completed UI checkpoint,
`3281f1f018d4c18882f4b059c59382f7126f199b`, passed both
[push 46619858353](https://github.com/gorazana/ui-react/actions/runs/46619858353)
and [PR 46619868815](https://github.com/gorazana/ui-react/actions/runs/46619868815).
UI PR 2 remains draft, main has not been merged, and `v0.1.0` has not been created.

After C1's merge and stable-release handoff, update `scripts/phase4/revisions.json`
to `merged-release-acceptance`, the actual Core release name and immutable
release commit, and the coherent kit/fixture revision selected by that CLI.
C1 currently accepts `721d35bad219275f3689dadbcb191befec805d87`. The lifecycle
runner selects the stable tag explicitly, verifies its exact Go version and
origin hash, and uses no local module replacements for final acceptance.

Push the revision update to run both package-manager application jobs. Inspect
their actual browser, idempotency, dependency-origin and removal evidence;
record the result in this directory. Require the existing kit, renderers and
installation jobs as well. Merge UI PR 2 only after the complete proof passes,
verify the resulting main commit, create the absent `v0.1.0` tag on that commit,
and post the immutable identities and named-variants decision in issue 1.
Do not move an existing tag or begin Phase 5.

## Released Core acceptance — 2026-12-01

The owner resumed Phase 4 against **Core v0.6.2** after C1's
[final all-green release handoff](https://github.com/gorazana/ui-react/issues/1#issuecomment-7312891009).
The immutable release commit is
`eac40b6d5fcd95525d9b69a4486378ff240191d6`; A3 independently resolved the
anonymous public Go module to version `v0.6.2`, that exact `Origin.Hash`, and
`refs/tags/v0.6.2` using Go 1.26.11.

`scripts/phase4/revisions.json` now selects `merged-release-acceptance`, that
stable Core tag, and C1's coherent npm/Go/fixture kit commit
`721d35bad219275f3689dadbcb191befec805d87` (build `0.2.0`). The existing
Defender revision stays pinned. The manifest update is committed and pushed at
`30a9cade517bb9f3c6b4f17fe939090f37f7bad0`. The hosted npm and pnpm runs
below are actual release acceptance. No prior rehearsal is counted as a pass.

The named-variants API and optional-interface consumer first ship in v0.6.2;
`NAMED-VARIANTS.md` records that released identity. The owner also authorized
the separate architecture prompts P-C3 Data and, later with P-E2, P-X4. They
follow this UI release and their explicit dependency gates; they do not
authorize an unrelated Defender/Tenancy page conversion.

The first released-Core run
[46664868604](https://github.com/gorazana/ui-react/actions/runs/46664868604)
failed rather than completing acceptance. npm passed normal creation, selection
and idempotency, then the harness rejected npm 11.19.1's canonical
`git+ssh://git@github.com/gorazana/ui-react.git#721d35bad219275f3689dadbcb191befec805d87`
resolution for its declared HTTPS dependency. A real disposable lock-only
installation reproduced that form. The identity guard now validates the exact
Git host, repository and full commit for either Git transport, or the exact
pnpm codeload archive. Its regression first failed on the real npm form, then
passed while still rejecting different hosts, repositories, commits, mutable
refs and query overrides.

pnpm reached the actual installed browser page after normal package addition
and idempotency. Login and anonymous rejection passed, but the first desktop
view displayed untranslated catalogue keys in a narrow shell-less layout.
Those production integration findings remain a release blocker; the browser
assertions and published dependency identities are not bypassed.

### Rerun after the npm identity correction

The focused identity correction is committed and pushed at
`53c0dfc011aaaa0249d81054b697140ea5292eb4`. Its regression tests pass for
the two Git representations and the pnpm archive, and reject mismatched
origins/revisions. The hosted rerun
[46668902498](https://github.com/gorazana/ui-react/actions/runs/46668902498)
fails both npm (job 142718374374) and pnpm (job 142718374832) at the same exact
English heading assertion. npm now passes its dependency identity checks and
reaches the real browser, confirming that the harness correction works.

Both managers complete the following before failure:

- Ordinary existing-app creation followed by `ui use react`, and fresh
  `new --ui react` with the selected package manager.
- Normal Defender and described-fixture addition with the expected immutable
  revisions, matching Go/npm kit identities and no Go replacements.
- Bytewise repeated `ui use react` at three stages: existing app (548 files),
  new app (548 files), and installed fixture (878 files).
- Normal Defender login (303 to `/dashboard`) and anonymous denial (403) for
  the fixture page, its data endpoint and its schema endpoint.

The failed screenshot displays `described_fixture.records.title`, untranslated
column and `core.pagination_*` keys, and content confined to the 240px left
grid column. No page, console, HTTP or CSP errors were recorded before that
failure. The source trace in
[the C1 handoff](https://github.com/gorazana/ui-react/issues/1#issuecomment-7314305161)
identifies three Core integration corrections: use the trusted compiled owner
for its catalogue, synchronize the kit's message state in generated startup,
and repair the supported shell-less layout fallback. C1's accepted kit pin can
be preserved; at that acceptance checkpoint A3 had not changed Core-owned
implementation files.

Schema/data assertions after the heading, search/paging, the complete
light/dark desktop/mobile matrix, accessibility, normal package removal,
post-removal build and the fresh-server removal proof are **not reached**.
The result is **FAIL**, not partial acceptance. The
[durable evidence](core-v0.6.2-acceptance-evidence.json) retains exact job IDs,
artifact hashes, identities, command outcomes and those limits.

All three standard UI jobs pass at the same tested head on
[push 46668902689](https://github.com/gorazana/ui-react/actions/runs/46668902689)
and [PR 46668917888](https://github.com/gorazana/ui-react/actions/runs/46668917888).
PR 2 remains draft and `v0.1.0` remains uncreated until the complete generated-app
proof passes as well. A corrected immutable Core release is required;
do not move the v0.6.2 tag, silently substitute a local Core, or weaken the
browser expectations.

### Owner-authorized Core completion

The owner explicitly transferred the remaining Core work to A3. There is no
remaining C1/C2 approval dependency for these corrections or the release.
Read the current owner decisions before each step; preserve C2's CLI/CI edits.

1. **PASS — merge the three reviewed fixes after green checks.** Core PR 13
   merged as `b883f6858b81e06fa775e0030f4c6ea2dd4f5796`; PR 14 as
   `fa6ea80df7831b40d6b9885eeb1b3b8f4d37c91e`; PR 20 as
   `29639b03f2f6e8290639e91db99e6df70cf78afc`. The combined main passed
   [Core 46766501814](https://github.com/gorazana/core/actions/runs/46766501814)
   and [CLI 46766501686](https://github.com/gorazana/core/actions/runs/46766501686).
2. **PASS — implement and merge the generated i18n/product bridge.**
   [Core PR 27](https://github.com/gorazana/core/pull/27), source
   `7f0aca397b6b18da46ea098127248e17e6d4ad9c`, merged as
   `ae21b43535e8bfc5e6d5cad1de8b128bd02ec949` after
   [Core 46774704597](https://github.com/gorazana/core/actions/runs/46774704597)
   and [CLI 46774704591](https://github.com/gorazana/core/actions/runs/46774704591)
   passed. Startup and each described/special render synchronize both stores
   before rendering children; regression tests cover navigation/back and
   missing/null i18n/product reset behavior. C2 was notified in
   [the PR](https://github.com/gorazana/core/pull/27#issuecomment-7329995018).
3. **BLOCKED — prior manual Core gate FAIL; correction merged, replacement NOT RUN.** The
   bridge merge candidate `ae21b43535e8bfc5e6d5cad1de8b128bd02ec949` passes
   [all 10 Core push jobs](https://github.com/gorazana/core/actions/runs/46779195326)
   and [all 3 CLI push jobs](https://github.com/gorazana/core/actions/runs/46779195344).
   The owner dispatched [full manual run 46833122256](https://github.com/gorazana/core/actions/runs/46833122256)
   on that SHA with `release_minor=false`: **16 of 17 verification jobs PASS**,
   but [Windows Core 143294902049](https://github.com/gorazana/core/actions/runs/46833122256/job/143294902049)
   fails its complete Go suite after `testing/archtest` times out at 600 seconds.
   The archived trace and a 4096-byte pipe reproduction confirm a Git archive
   stdout-padding deadlock: the tar reader reaches EOF before Git finishes
   writing, and the parent waits without draining the remaining stdout.
   Windows vet and app/standalone-package checks are not reached. Both Windows
   npm/pnpm CLI jobs, Windows Native and the bridge's Windows `internal/appui`
   suite pass; those successes do not override the failed release gate.
   The archive-reader correction and regression tests are committed and pushed
   on `a3/phase4-archive-drain` at `09cb05efb599b3a18bcb8f77556f9e147a1d9915`,
   [Core PR 31](https://github.com/gorazana/core/pull/31). Focused race tests,
   vet, independent review and the full local architecture race suite pass.
   On that exact source, [Core 46839287885](https://github.com/gorazana/core/actions/runs/46839287885)
   passes all 10 applicable jobs and
   [CLI 46839212616](https://github.com/gorazana/core/actions/runs/46839212616)
   passes all 3. PR 31 merged as `20a3851397d4cdec4ee36e319571e85c82eac700`,
   the current main candidate. Its
   [Core push 46841096064](https://github.com/gorazana/core/actions/runs/46841096064)
   and [CLI push 46841096022](https://github.com/gorazana/core/actions/runs/46841096022)
   remain pending; no replacement manual run exists yet. See the
   [failure and merged correction](CORE-INTEGRATION-FIXES.md#manual-release-failure-and-merged-correction).
   The GitHub connector cannot dispatch workflows. The owner requested this
   command from an authenticated `gh` session, with no browser sign-in:

   ```sh
   gh workflow run ci.yml --repo gorazana/core --ref main -f release_minor=false
   ```

   Record the dispatched run and exact main SHA. Require all 17 verification
   jobs, including Windows Core, Windows npm/pnpm and Windows Native; do not
   count skipped jobs as passes or enable the minor-tag helper for a patch.
   If main changes, inspect and verify the actual candidate. Only after the
   complete gate passes create the absent immutable three-part `v0.6.3` tag
   and resolve its public Go origin.
4. **NOT RUN — rerun the complete npm/pnpm procedure and publish UI.** After
   verifying the stable Core tag, explicitly change only its version/commit in
   `scripts/phase4/revisions.json`, commit and push. Preserve the accepted
   kit/fixture revision `721d35bad219275f3689dadbcb191befec805d87` and Defender
   pin. That change triggers both actual application jobs in `phase4.yml`.
   Inspect the identities, bytewise idempotency, described page, search/paging,
   CSP, light/dark desktop/mobile cases, accessibility, ordinary removal and
   restarted-server proof. Record new v0.6.3 evidence without overwriting the
   failed v0.6.2 record. Require the standard kit/renderers/installation jobs as
   well, merge UI PR 2 only when all pass, verify resulting main, then create
   the absent `v0.1.0` tag on that main commit and report in issue 1.

[CORE-INTEGRATION-FIXES.md](CORE-INTEGRATION-FIXES.md) records the exact source
and merge identities, focused tests, independent reviews and verification
limits. Every finished correction was committed and pushed without rewriting
history. These Phase 4 fixes do not alter the immutable v0.6.2 failure, the
current kit's older-Core compatibility floor or its named-variants decision.
The subsequent architecture steps follow the newer owner override below.

## Architecture continuation and owner rules

Core PR 4 merged at `4147f37813923571c20eab1c8f309be4a41d7c80`. The later
[owner decisions](https://github.com/gorazana/core/blob/main/docs/architecture/owner-decisions.md),
including the **2026-12-02 No legacy** section, supersede both the earlier
postponement and the additive/alias/keep-until-F rules. All A–F proceed now.
Each architecture step implements its final names and deletes the old forms
in that step; no compatibility aliases or forwarding packages are retained.
Every breaking step ships as the next three-part `v0.MINOR.0`, with companion
PRs merged in lockstep and an upgrade rule set for third-party packages.
Phase F is the final state: no deprecated surface, frozen snapshots, separate
CLI module and only the four security ports. No v1.x tag is authorized.
Read the current owner file and revised prompt before every implementation step.

After this UI release, run P-C3 Data (step 10) from Core's
[implementation prompts](https://github.com/gorazana/core/blob/main/docs/architecture/implementation-prompts.md)
only once B3's complete P-B step 5 is on Core main and the revised plan's
prerequisites are met. At inspected main
`20a3851397d4cdec4ee36e319571e85c82eac700`, the final extension-point registry
is not implemented. The revised design places points in `kernel/extension`;
partial validation, container-binding and kernel-error slices do not complete
step 5. A3 has not started P-C3 implementation or guessed its API. The revised
P-C3 prompt replaces the old data contracts and requires matching Defender and
Tenancy changes. P-X4 now also names companion fixture changes at earlier
breaking steps; its later UI work remains coordinated with P-E2. Neither
assignment includes the unassigned UI Phase 5 business-page conversion.
