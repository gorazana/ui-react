# A4 application acceptance and architecture continuation

Owner instruction: 2026-12-03. A4 replaces A3. Read Core's current owner
decisions, ADRs 14, 15, 19 and 20, migration plan, applicable implementation
prompts and restart README before each step. No force-push or v1.x tags.

## 1. Released application acceptance

The first target is immutable Core **v0.7.0** at
`38a77dca6dfa9843ae9e47d1c7288969cfe7caf8`, with released Defender **v0.4.0**
at `ee7fd4801c8220f0bc3a3950e38c9cf1e29f0e8b`. Use Go 1.26.11, Goravel
v1.18.0, Node 22.23.5, React 19, Inertia 3, npm and pnpm 10.11.0.

The kit and described fixture now declare the supported Core minor as
`^0.7.0`, and their Go requirements select v0.7.0. Historical failed evidence
and Phase 2 source provenance remain unchanged. The protocol build identity
is still 0.2.0; the requested first Git release tag is v0.1.0.

Core v0.7.0 installs the earlier kit/fixture commit
`721d35bad219275f3689dadbcb191befec805d87`. The initial acceptance records
that actual immutable selection. A current-kit proof requires a coordinated
Core installer pin and embedded-manifest update; changing the expected SHA
in the acceptance harness alone cannot select a different installed kit.

The document-title correction is already merged in
[Core PR 47](https://github.com/gorazana/core/pull/47), source
`d9fe9c16c63d8e631ef162d18c5f299498b943e8`, after the v0.7.0 tag. Acceptance
must record the observed v0.7.0 result separately from any subsequent patch
release. No local replacement or prerelease run counts as released acceptance.

- [ ] Record both complete v0.7.0 npm/pnpm application results.
- [ ] Publish and verify the coordinated current-kit Core pin and title fix.
- [ ] Pass both full application jobs against the corrected stable release.
- [ ] Pass kit, renderer and installation gates on the candidate and merged main.
- [ ] Merge PR 2, create immutable v0.1.0 at verified main, report in issue 1.

The unchanged application gates include exact Go/npm origins, ordinary
installation and removal, four bytewise idempotency stages, normal sign-in,
anonymous denial, schema/data, paging/search, all theme/viewport/CSP/axe
states, production build and fresh-server removal checks.

## 2. Step-5 companion

Coordinate one UI companion PR in
[Core PR 54: P-B step 5 cohort](https://github.com/gorazana/core/pull/54).
Use `module.New`, schema 2, `security.Permission` through
`security.Declarations`, and `ui.Pages.Add(module.For(...))`; update the Core
range for v0.8.0. Merge with the complete green cohort, after the initial UI
release concern.

## 3. Data mechanism and later UI work

P-C3 step 10 starts after released ports steps 14+15 and 17. It includes
Defender/Tenancy `data.Source` companions and the 5,000,000-row SQLite proof:
peak heap below 64 MB, forced termination, checkpoint resume and flat-memory
export. P-E2 steps 18–20 and corresponding P-X4 changes follow with B4/C3.

No unanswered design question has been identified at this checkpoint.
