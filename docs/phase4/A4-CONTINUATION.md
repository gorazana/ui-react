# A4 application acceptance and architecture continuation

Owner instruction: 2026-12-03. A4 replaces A3. Read Core's current owner
decisions, ADRs 14, 15, 19 and 20, migration plan, applicable implementation
prompts and restart README before each step. No force-push or v1.x tags.

## 1. Released application acceptance — observed 2026-12-03

The final acceptance manifest selects released **Core v0.7.2** at
`c3fd50a3f501c1532a0b109e79135748fc35e06b` and its actual kit/fixture pin
`b216d7202cede706406aff8d38e17519a9f546e6`. Record the exact candidate and
merged-main run identities in [UI PR 2](https://github.com/gorazana/ui-react/pull/2),
and the immutable release handoff in
[issue 1](https://github.com/gorazana/ui-react/issues/1).
The preceding results below remain separate historical evidence.

The initial target was immutable Core **v0.7.0** at
[`38a77dca6dfa9843ae9e47d1c7288969cfe7caf8`](https://github.com/gorazana/core/commit/38a77dca6dfa9843ae9e47d1c7288969cfe7caf8),
with released Defender **v0.4.0** at
[`ee7fd4801c8220f0bc3a3950e38c9cf1e29f0e8b`](https://github.com/gorazana/defender/commit/ee7fd4801c8220f0bc3a3950e38c9cf1e29f0e8b).
Use Go 1.26.11, Goravel
v1.18.0, Node 22.23.5, React 19, Inertia 3, npm 10.9.9 and pnpm 10.11.0.

The kit and described fixture now declare the supported Core minor as
`^0.7.0`, and their Go requirements select v0.7.0. Historical failed evidence
and Phase 2 source provenance remain unchanged. The protocol build identity
is still 0.2.0; the requested first Git release tag is v0.1.0.

Core v0.7.0 installs the earlier kit/fixture commit
`721d35bad219275f3689dadbcb191befec805d87`. The initial acceptance records
that actual immutable selection. A current-kit proof requires a coordinated
Core installer pin and embedded-manifest update; changing the expected SHA
in the acceptance harness alone cannot select a different installed kit.

The actual npm and pnpm application jobs both **FAIL** at `document-title` in
the first full axe scan: [run 47064090715](https://github.com/gorazana/ui-react/actions/runs/47064090715),
UI source [14602a5ed914636adf3b4a5e2e417ec3b3b01834](https://github.com/gorazana/ui-react/commit/14602a5ed914636adf3b4a5e2e417ec3b3b01834).
Both pass installation, three pre-removal bytewise idempotency checks, normal
login and the initial document/schema checks. Later data queries,
paging/search, remaining theme/viewport cases, normal removal and
restarted-server checks were not reached.

The [durable baseline record](https://github.com/gorazana/records/blob/1c38230dcb4258b04680e92792d4bf99e6b5a84b/ui-react/phase4/core-v0.7.0-2026-12-03/README.md)
preserves the original artifacts' identities and hashes. It also records axe's
incomplete contrast finding; the failed first scan is not full accessibility acceptance.

The standard kit, renderers and installation jobs **PASS** on source
[b216d7202cede706406aff8d38e17519a9f546e6](https://github.com/gorazana/ui-react/commit/b216d7202cede706406aff8d38e17519a9f546e6),
[run 47070575044](https://github.com/gorazana/ui-react/actions/runs/47070575044):
869 unit tests across 109 files, 360 kit browser cases and 72 renderer browser
cases. The distribution JavaScript closure measures 172,355 gzip bytes with
`networkVerified: false`; this is distribution-size evidence. Full application
acceptance remains required.

The document-title correction is already merged in
[Core PR 47](https://github.com/gorazana/core/pull/47), source
[`d9fe9c16c63d8e631ef162d18c5f299498b943e8`](https://github.com/gorazana/core/commit/d9fe9c16c63d8e631ef162d18c5f299498b943e8),
after the v0.7.0 tag. The coordinated installer pin is in
[Core PR 58](https://github.com/gorazana/core/pull/58), source
[`e3c8a88a57addcd9afa3673ada2b56250813ecbd`](https://github.com/gorazana/core/commit/e3c8a88a57addcd9afa3673ada2b56250813ecbd).
Its [Core run 47071787789](https://github.com/gorazana/core/actions/runs/47071787789)
and [CLI run 47071787833](https://github.com/gorazana/core/actions/runs/47071787833)
**PASS** all 10 and 3 applicable jobs, respectively. PR 58 merged normally
as `c3fd50a3f501c1532a0b109e79135748fc35e06b`; its tree exactly matches the
tested PR merge tree. Full Go/race records 3,909 passing results, eight
prerequisite skips and zero failures across 71 passing packages, plus full
vet. The exact-main patch gate
[47075162769](https://github.com/gorazana/core/actions/runs/47075162769)
passed all 17 verification jobs. Linux Go/race records 3,909 passing
results and eight skips; Windows records 3,869 passing results and ten skips.
Both have 71 passing packages and zero failures, with full vet. The four
Linux/Windows npm/pnpm CLI lanes and both Native jobs pass. The minor-tag
helper is separately skipped as intended for `release_minor=false`.

The previous [CLI run 47066599528](https://github.com/gorazana/core/actions/runs/47066599528)
**FAILS** on source [2e87e4f0be8733717904de16c4753215ffac40d7](https://github.com/gorazana/core/commit/2e87e4f0be8733717904de16c4753215ffac40d7)
at the final npm identity assertion. The real `14602a5` kit installation and
package add/remove passed; the workflow retained the old `721d35b` fixture
revision and expected npm SHA. Source `5d9cb38` changes exactly those two SHA
literals in `.github/workflows/cli.yml`, preserving every other byte and
assertion. The failed run remains historical evidence.

The next [CLI run 47068386511](https://github.com/gorazana/core/actions/runs/47068386511)
failed actual fixture preflight because the Core caret range had been placed
in the separate schema-1 `Starter` field. UI `b216d720` restores
`Starter: ">=0.3.0"` and keeps `Core: "^0.7.0"`. Its real released-Core
preflight regression failed before the correction; both fixture tests then
passed under race with Go 1.26.11 and released Core v0.7.0. Core PR 58 now
selects that corrected public kit and fixture.

**Core v0.7.1 already exists** at
`09d9f1d0ae306d198fc4bc6da537304e6d071a8d`, with the title correction and
the older `721d35` kit. Its public Go origin and
[all 17 manual verification jobs](https://github.com/gorazana/core/actions/runs/46975211678)
are verified. The isolated application check at source
`9bdd2fa78a635f294636cd1be70d895de8e2b707`,
[run 47072725656](https://github.com/gorazana/ui-react/actions/runs/47072725656),
fails both managers at phone-light pagination: the harness selected a numbered
button intentionally hidden on phones. All nine completed captures per manager
have the exact server title, one title element and zero axe violations.

The corrected source `37a5d5e342052a3ed4c362a85b0df598bb270528` uses the visible
Next button within the Record pagination landmark, retaining the exact Page 2
response, schema, data and row assertions. Both complete application lanes
**PASS** in [run 47074632183](https://github.com/gorazana/ui-react/actions/runs/47074632183).
Per manager: 16 installed states and query responses; four authorized API
checks; four idempotency checks (548/548/882/872 files); normal removal, rebuild
and restart; and four removal scenarios with page, data and schema all 404.
Every installed state has the exact server title and one title element, with
zero page, console, HTTP or CSP problems. The 16 full axe scans have zero
violations; 16 incomplete contrast records covering 18 nodes remain recorded
without a manual contrast certification. All three standard jobs also pass in
[run 47074632209](https://github.com/gorazana/ui-react/actions/runs/47074632209).
This proves released v0.7.1 with kit `721d35`; acceptance of the newer kit
requires the complete application run against the verified v0.7.2 pair.
The [permanent v0.7.1 record](https://github.com/gorazana/records/blob/5e99a89fafc1673125010592132e3a8ba30ecca7/ui-react/phase4/core-v0.7.1-2026-12-03/README.md)
preserves the original failure and corrected pass separately, with four
verified archive digests and all 269 member hashes.

The owner-authorized coordinated patch is released as **Core v0.7.2**.
Main still matched the fully verified commit and the tag was absent immediately
before immutable tag creation. Exact Go 1.26.11 public resolution confirms
`v0.7.2`, origin `c3fd50a3f501c1532a0b109e79135748fc35e06b`,
`refs/tags/v0.7.2`, and checksum
`h1:wA/ac5S0T8kvnnrJZX+tYM3aGT2m+8LIdhxpxhnKL54=`. Only then were the
final acceptance pins updated. Existing tags were preserved.
Core v0.6.3 already exists; the historical request for a fresh v0.6.3 manual
dispatch is obsolete. Preserve each released-version failure separately. No
local replacement or prerelease run counts as released acceptance.

- [x] Record both v0.7.0 npm/pnpm application results as FAIL, with later gates not reached.
- [x] Pass PR 58's checks and merge the coordinated pin.
- [x] Pass both complete released-v0.7.1 diagnostic application jobs with its actual older kit.
- [x] Publish and publicly verify Core v0.7.2 through the normal 17-job patch-release gate.

### Final UI publication procedure

1. Require both complete application jobs against the released v0.7.2/b216 pair
   and all three standard kit, renderer and installation jobs on the published
   candidate. Record their exact source, counts and run links in PR 2.
2. Verify that runtime, installer, fixture, dependency and build inputs remain
   identical to b216; the final changes concern the acceptance harness, release
   pins and documentation. README is shipped, so this does not claim identical
   whole-package archive bytes. Keep build identity 0.2.0.
3. Mark PR 2 ready and merge normally. Require the same five successful jobs
   at the resulting main commit. Phase 4 has path-filtered push triggers and
   manual dispatch; dispatch for exact main if no automatic application run exists.
4. Recheck main and tag absence, create immutable v0.1.0 at that verified main,
   and report the exact release SHA and evidence in issue 1.

Use the PR and issue for the live publication record; the immutable preceding
baselines in this document do not replace the final candidate/main evidence.

The unchanged application gates include exact Go/npm origins, ordinary
installation and removal, four bytewise idempotency stages, normal sign-in,
anonymous denial, schema/data, paging/search, all theme/viewport/CSP/axe
states, production build and fresh-server removal checks.

## 2. Step-5 companion

After the initial UI release, coordinate one UI companion PR against the final
step-5 APIs in
[Core PR 54: P-B step 5 cohort](https://github.com/gorazana/core/pull/54).
Use `module.New`, schema 2, `security.Permission` through
`security.Declarations`, and `ui.Pages.Add(module.For(...))`; update the Core
range for v0.8.0. Merge with the complete green cohort.

## 3. Data mechanism and later UI work

P-C3 step 10 starts after released ports steps 14+15 and 17. It includes
Defender/Tenancy `data.Source` companions and the 5,000,000-row SQLite proof:
peak heap below 64 MB, forced termination, checkpoint resume and flat-memory
export. P-E2 steps 18–20 and corresponding P-X4 changes follow with B4/C3.

No unanswered design question has been identified at this checkpoint.
