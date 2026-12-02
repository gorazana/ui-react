# A3 Core integration corrections

## Scope and release status

The actual npm and pnpm application acceptance against Core **v0.6.2** remains
**FAIL**, as recorded in [the immutable acceptance evidence](core-v0.6.2-acceptance-evidence.json).
These focused Core fixes do not change that historical result or establish a
new stable acceptance target. UI PR 2 and `v0.1.0` remain gated on the complete
application procedure and every required UI job.

A3 prepared three independent Core fixes and then, with explicit owner
authorization, implemented the generated `internal/appui` bridge. All four
PRs are now merged after their applicable Core and CLI checks passed. The
bridge preserves C2's `cmd/gorazana` and CI ownership; no further C1/C2 approval
is required for the authorized release. The catalogue and layout branches start from
`4ae70527ff0b1506385c14222f343b66a10885d4`; main at their PR creation was
`a8f0dbfb2058114e74062fc8b6d88e7da58f7cca`, adding only B3's unrelated
Staticcheck fixture conversion. The theme branch starts from the subsequently
merged owner decisions at `0d24c2db5d14e48baaf099a8385d478d9d7f61c0`.
Each fix was committed and pushed separately; no branch history or release
tag was rewritten.

| Correction | Published source SHA | Merge SHA |
| --- | --- | --- |
| [Core PR 13: authorized owner catalogue](https://github.com/gorazana/core/pull/13) | `8d2bf6edf68929c613c6bb1055b1b1f6e837bd30` | `b883f6858b81e06fa775e0030f4c6ea2dd4f5796` |
| [Core PR 14: shell-less workspace content frame](https://github.com/gorazana/core/pull/14) | `7ba03f1a925fee87aed4167784500d40d3e70bc7` | `fa6ea80df7831b40d6b9885eeb1b3b8f4d37c91e` |
| [Core PR 20: missing-theme startup default](https://github.com/gorazana/core/pull/20) | `4fdca4dd16b4dffeddcce4c3e82e5739029c7b30` | `29639b03f2f6e8290639e91db99e6df70cf78afc` |
| [Core PR 27: generated i18n/product bridge](https://github.com/gorazana/core/pull/27) | `7f0aca397b6b18da46ea098127248e17e6d4ad9c` | `ae21b43535e8bfc5e6d5cad1de8b128bd02ec949` |

All four independent focused reviews **PASS**. These changes close the
identified Phase 4 defects; they do not claim architecture P-E2 or P-X4
completion. No existing public name or alias is removed. No upgrade rewrite
entry is needed. The accepted kit/npm/Go/fixture revision stays
`721d35bad219275f3689dadbcb191befec805d87`.

## Authorized owner catalogue

The shared `kit/DescribedPage` component name cannot identify the module that
owns the compiled page. Core PR 13 carries that owner from the same authorized
compiled page into optional `http.PageOptions.MessageOwner`. Empty values
preserve component-prefix inference for existing callers. The adapter copies
caller options and replaces any supplied owner with the compiled owner.
Status/error substitution clears that owner before loading Core messages.

The regression exercises the actual Goravel/Petaki Inertia response. It failed
before the implementation because the response contained Core/kit messages but
omitted the authorized module's messages. It now passes, including selected
keys/plurals, explicit empty owner-key selection, denial before catalogue
reads, legacy inference, caller-option isolation and status-page clearing.

Local verification at the published source:

```sh
go test -p=2 -buildvcs=false -race ./http ./uihttp -count=1
go vet -p=2 ./http ./uihttp
GORAZANA_ARCHTEST_BASE=4ae70527ff0b1506385c14222f343b66a10885d4 \
  go test -p=2 -buildvcs=false ./testing/archtest -run '^TestCore$' -count=1
```

All three commands **PASS**, using the actual Go **1.26.11** binary first in
PATH, `GOWORK=off`, `GOTOOLCHAIN=local`, `GOMAXPROCS=2`, and exact Goravel
**v1.18.0**. Formatting and `git diff --check` pass. The public API snapshot
adds only the new field; architecture baselines and UI DTO identities/hashes
are unchanged.

## Supported shell-less layout

Core's Inertia root initially sets `body.ui-ws`, and the previous fallback also
created an inner workspace grid. Core PR 14 removes both grid contexts when
there is no shell actor, clears stale shell-specific body attributes before
paint, and gives the fallback main the existing `ui-ws-main` content class.
The main landmark and focus target remain intact. The authenticated path
restores its existing body classes and preferences when the shell returns.

Both new regressions failed before the production change. Afterward, all
**28 WorkspaceLayout component tests PASS**, covering server body state,
theme preservation, focusability and shell/no-shell/shell transitions. A
production Vite **6.4.6** build of the actual component and Core CSS also
**PASS** (106 modules), as does `git diff --check`.

The isolated consumer ran:

```sh
./node_modules/.bin/vitest run core/resources/js/layouts/WorkspaceLayout.test.tsx --maxWorkers=1 --no-file-parallelism
./node_modules/.bin/vite build --config shell.vite.config.mts
```

Existing mock-Link and asynchronous `act` warnings were non-failing. **Local
browser geometry is NOT RUN**: the Chromium launcher had no browser binary,
and the official Playwright download was blocked by the managed network.
These component/build results do not replace actual-app light/dark,
desktop/mobile, strict-CSP and accessibility acceptance.

### Hosted TypeScript finding and correction

The original shell commit `361ab3cab2bdc784822a40a7ce1ddf1f69471359`
failed generated-application TypeScript validation in
[Core run 46753117721](https://github.com/gorazana/core/actions/runs/46753117721)
and [CLI run 46753053293](https://github.com/gorazana/core/actions/runs/46753053293).
The two new tests assigned `undefined` to the existing `ShellView | null`
fixture. Vitest and Vite transpilation passed without checking those types.

The follow-up `7ba03f1a925fee87aed4167784500d40d3e70bc7` uses the contract's
`null` representation. The full consumer `tsc --noEmit` reproduced exactly the
two reported errors before the correction and **PASS** afterward. All **28**
layout tests also **PASS** again. Production code and assertions are unchanged.
This follow-up was committed and pushed without rewriting the first commit.
Fresh hosted checks on the corrected head pass, as recorded below.

## Hosted verification checkpoint

Core PR 13's [Core run 46752773123](https://github.com/gorazana/core/actions/runs/46752773123)
and [CLI run 46752697233](https://github.com/gorazana/core/actions/runs/46752697233)
both **PASS**. Corrected PR 14's
[Core run 46754142030](https://github.com/gorazana/core/actions/runs/46754142030)
and [CLI run 46754130082](https://github.com/gorazana/core/actions/runs/46754130082)
also **PASS**. Each candidate passes all seven applicable Core jobs
(Go/architecture/vet, UI contracts and five package proofs) and all three
applicable CLI jobs (npm, pnpm and Native).

PR 20's [Core run 46758481652](https://github.com/gorazana/core/actions/runs/46758481652)
and [CLI run 46758408329](https://github.com/gorazana/core/actions/runs/46758408329)
both **PASS** on `4fdca4dd16b4dffeddcce4c3e82e5739029c7b30`.
The three fixes were merged without rewriting either shell-layout commit.
Combined main `29639b03f2f6e8290639e91db99e6df70cf78afc` then passed
[Core 46766501814](https://github.com/gorazana/core/actions/runs/46766501814)
and [CLI 46766501686](https://github.com/gorazana/core/actions/runs/46766501686).

PR-triggered Core verification intentionally skips Windows and the reusable
release acceptance; these skips are not counted as passes.

## Missing-theme startup default

The Title-only fixture has a null shell. The server document does not select a
root theme, and Core startup previously selected `light` when shell settings
were missing. The shell-less layout preserves that selection, so the existing
dark-context acceptance predicate cannot pass. This is a source/DOM finding;
the v0.6.2 browser run stopped before the dark cases.

Core PR 20 changes only that missing-theme fallback to `system`, matching
`DefaultWorkspaceSettings()`. Explicit account `light`, `dark` and `system`
choices keep precedence. PublicLayout retains its separate plain-light,
branded-system and preview policies. The generated React host copies these
startup statements from the installed Core; PR 20 did not edit generator files.

The portable [DOM diagnostic](startup-theme-dom.mjs) executes the actual
selection statements extracted from a supplied Core `app.tsx`, records the
source hash and Git identity, and checks missing/null shells plus explicit
choices under simulated light/dark device preferences. It reports:

- [Baseline](startup-theme-before.json), Core
  `0d24c2db5d14e48baaf099a8385d478d9d7f61c0`: four missing/null-shell policy
  failures and six explicit-choice passes. Two failures also violate the
  committed dark-context theme-attribute assertion.
- [Published correction](startup-theme-after.json), Core
  `4fdca4dd16b4dffeddcce4c3e82e5739029c7b30`: **10/10 PASS**, matching the
  committed source. All explicit choices remain unchanged.

From a UI checkout with its normal dependencies installed:

```sh
node docs/phase4/startup-theme-dom.mjs /path/to/core/resources/js/app.tsx result.json
```

Existing PublicLayout tests **PASS 3/3**, and the full disposable-consumer
`tsc --noEmit` **PASS** with TypeScript 5.9.3 and the unchanged Core stub
lockfile. The diagnostic proves DOM attribute selection; it does not measure
browser CSS, geometry or full generated-application behavior. The real
light/dark npm/pnpm acceptance remains required after the coordinated release.

## Generated i18n/product bridge

The owner superseded [the original C1 handoff](https://github.com/gorazana/ui-react/issues/1#issuecomment-7326935125)
and authorized A3 to finish this change. Core PR 27 adds a generated helper
that passes the current page's i18n and product values to both Core's real
`syncI18n` and the accepted kit's `syncI18n` from `@gorazana/ui-react`.
Generated startup calls it at the existing synchronization point, before
`root.render`. The described-page wrapper also calls it synchronously before
creating its renderer child, including the seven special-page entries.
Missing/null arguments reach each store's reset behavior on every invocation.

`host.go` requires exactly one recognized Core startup sync statement before
replacing it. Missing, changed or duplicate statements fail without producing
a partially rewritten host. Existing startup hooks, C2's narrow Staticcheck
ignore and older-Core bootstrap compatibility remain intact. The production
change is limited to `internal/appui/host.go` and its application template;
the remaining files are regression tests and fixture documentation. It changes
no public API, dependency, contract hash or deprecated alias. C2 received the
scope and no-conflict notice in
[PR comment 7329995018](https://github.com/gorazana/core/pull/27#issuecomment-7329995018).

The generated-output test executes the actual generated app and host, Core's
real page resolver and message modules, and separate byte-exact kit message
stores from accepted revision `721d35bad219275f3689dadbcb191befec805d87`.
It asserts Core `t`, kit global `t` and the host translator, including direct
rendering that bypasses the resolver's own sync. React/Inertia transport is
stubbed; the stores and generated synchronization are real.

Recorded local verification on source `7f0aca397b6b18da46ea098127248e17e6d4ad9c`:

- **PASS:** all seven runtime scenarios, three invalid-startup cases and two
  existing generator cases. The runtime and invalid-startup regressions were
  observed failing before implementation and passing afterward. Coverage
  includes first render, navigation/back with cached components, special pages,
  direct rendering, missing/null i18n, missing/null product and combined resets;
  localized plurals, document language and input immutability are checked.
- **PASS:** the full `internal/appui` race suite and `go vet`, with actual
  Go 1.26.11, Goravel v1.18.0 and Node 24.22.3. Existing generated-contract
  checks, including the older Core v0.3.0 consumer, remain green.
- **PASS:** full `go test -p=2 -buildvcs=false ./...`, 65 packages and zero
  failures. Its first run identified the new fixture's generic `lib` directory;
  the fixture moved to `testdata/react/messages`, preserving the strict F3
  architecture gate and baseline. Formatting and `git diff --check` pass.
- **PASS:** independent code review, targeted runtime execution and byte-for-byte
  verification of the two accepted-kit store fixtures. That review also checked
  the v0.3.0 startup shape. It does not substitute for browser or Windows proof.

Hosted PR-head [Core 46774704597](https://github.com/gorazana/core/actions/runs/46774704597)
passes all eight applicable jobs and
[CLI 46774704591](https://github.com/gorazana/core/actions/runs/46774704591)
passes npm, pnpm and Native, including generated-app TypeScript/build checks.
PR 27 merged as `ae21b43535e8bfc5e6d5cad1de8b128bd02ec949`, preserving
C2's newer strict-gate main parent. Actual-main
[Core 46779195326](https://github.com/gorazana/core/actions/runs/46779195326)
passes all ten applicable jobs and
[CLI 46779195344](https://github.com/gorazana/core/actions/runs/46779195344)
passes all three applicable jobs.

## A3 stable release and application gate

**Core v0.6.3 is NOT PUBLISHED at this checkpoint.** The owner dispatched the
full manual release path with `release_minor=false`; it failed as recorded
below. The archive-reader correction is now merged, but a replacement manual
run has not been dispatched. Windows/reusable release jobs skipped on push are not
passes. The manual gate has 17 verification jobs: Go/race, architecture,
Staticcheck, govulncheck, UI contracts, five Linux package proofs, Windows Core,
four npm/pnpm CLI platform cases, and Linux/Windows Native cancellation.
The minor-tag helper is intentionally skipped for this patch release.

### Manual release failure and merged correction

[Run 46833122256](https://github.com/gorazana/core/actions/runs/46833122256)
is `workflow_dispatch` on `main` at exact candidate
`ae21b43535e8bfc5e6d5cad1de8b128bd02ec949`, attempt 1. It completed with
**FAIL: 16 verification jobs pass and Windows Core fails**. Both Windows
npm/pnpm CLI cases and Windows Native cancellation pass; the minor-tag job is
skipped as intended.

Windows job
[143294902049](https://github.com/gorazana/core/actions/runs/46833122256/job/143294902049)
fails at `Test the complete Go suite`: `testing/archtest` times out after
600 seconds (`600.072s` package result). The bridge's `internal/appui` suite
passes in `135.968s`. Windows vet and app/standalone-package verification are
not reached. The console summary records 3,074 individual passes and 13 skips;
its zero named-test assertion failures do not negate the package timeout.

The full `go-tests.jsonl` is retained in
[artifact 15582042806](https://github.com/gorazana/core/actions/runs/46833122256/artifacts/15582042806),
`windows-core-go-results.zip`, 166,043 bytes, SHA-256
`01b2f188eb804b5fd00ab17c5753bc79ea6215994884834d08777003e1f51cd6`.
Investigation of that trace and a 4096-byte pipe reproduction confirm the
historical archive reader's stdout-padding deadlock. `tar.Reader` reaches its
end marker before Git has finished writing the archive's final record padding.
The parent then waits for Git while Git is blocked writing the undrained pipe.
This is an archive-process lifecycle defect; increasing the test timeout would
not correct the missing drain.

A3's correction is committed and pushed on `a3/phase4-archive-drain` at
`09cb05efb599b3a18bcb8f77556f9e147a1d9915`,
[Core PR 31](https://github.com/gorazana/core/pull/31). It changes only
`testing/archtest/history.go` and `testing/archtest/archive_test.go`. It drains
the remaining archive stream before the caller waits for Git, including after
an extraction error, and adds regressions for that lifecycle. Focused race
regressions, vet and independent review pass. **PASS — full local architecture
suite with the race detector**, historical v0.6.2 comparison base, actual Go
1.26.11, `198.897s`. Hosted exact-source
[Core 46839287885](https://github.com/gorazana/core/actions/runs/46839287885)
passes all **10** applicable jobs, including the complete Go/race gate, and
[CLI 46839212616](https://github.com/gorazana/core/actions/runs/46839212616)
passes all **3** applicable jobs. PR 31 merged after these green checks as
`20a3851397d4cdec4ee36e319571e85c82eac700`. No CI condition, timeout or
architecture baseline was weakened; no new Windows pass is claimed.

The merge's parents are current-main base
`a572151f85f74e08e07383465c8831fedc54509f` and source
`09cb05efb599b3a18bcb8f77556f9e147a1d9915`. The base includes PR 30's
directed-pair architecture cycle correction and the earlier kernel-error slice
at `7ff38b37463a304500cab92e65e4e2f310eab4bf`. Actual main is now
`20a3851397d4cdec4ee36e319571e85c82eac700`; its
[Core push 46841096064](https://github.com/gorazana/core/actions/runs/46841096064)
and [CLI push 46841096022](https://github.com/gorazana/core/actions/runs/46841096022)
are **PENDING**. The failed manual run at
`ae21b43535e8bfc5e6d5cad1de8b128bd02ec949` does not verify this later tree.

The GitHub connector cannot dispatch workflows. The owner requested the
following command for an authenticated `gh` session, with no browser sign-in:

```sh
gh workflow run ci.yml --repo gorazana/core --ref main -f release_minor=false
```

Record the replacement run's exact main SHA and require all 17 verification
jobs, including Windows, before creating the absent immutable three-part
`v0.6.3` tag. Recheck the actual candidate if main moves. The owner has already
authorized the release; no further C1/C2 approval is needed.

After that stable tag and public Go origin are verified, explicitly update only
the Core version/commit in `scripts/phase4/revisions.json`, commit and push,
and execute [the committed acceptance procedure](A3-ACCEPTANCE.md#owner-authorized-core-completion)
with both managers. Keep the accepted kit/fixture and Defender pins and all
identity, text, CSP, theme, viewport, accessibility, ordinary removal and
restarted-server checks. Preserve v0.6.2 and its failed evidence; record v0.6.3
separately. UI PR 2 remains draft, and `v0.1.0` is absent until this complete
application proof and all standard UI gates pass.

## Architecture gate

Owner decisions were reread before this checkpoint, including the
**2026-12-02 No legacy** override. All architecture A–F proceed with
three-component 0.x tags and no v1.x tag. Final names replace old forms in each
step, with no deprecation period, aliases or forwarding packages. Every breaking
step is the next `v0.MINOR.0` with companion PRs merged in lockstep and a
third-party upgrade rule set. Phase F is the final state rather than a separate
removal release. The historical compatibility evidence above remains the
record of the nonbreaking Phase 4 corrections; it does not override this rule
for future architecture work.

At inspected Core main `20a3851397d4cdec4ee36e319571e85c82eac700`, B3's
complete step-5 registry is still absent. Revised ADR-19 places points in
`kernel/extension`; validation/container-binding slices and the kernel-error
addition and architecture-test fixes do not satisfy P-C3's requirement for
**complete P-B step 5 on main**.
P-C3 is NOT RUN and must use the revised prompt and prerequisites. P-X4's later
UI work remains coordinated with P-E2; its revised companion row also names
fixture changes at earlier breaking steps. Neither scope includes unassigned
UI Phase 5 Defender/Tenancy page conversion.
