# A4: Core v0.7.1 application check

Date: 2026-12-03. Status: **PENDING hosted execution**.

This branch prepares the committed full npm and pnpm application acceptance
against the actual latest stable Core release, **v0.7.1**. Its purpose is to
verify the released document-title correction and reach the remaining browser
and package-removal checks. It does not establish final acceptance of the
current kit candidate or complete Phase 4.

## Exact scope

| Input | Immutable revision |
| --- | --- |
| Acceptance source base | `b216d7202cede706406aff8d38e17519a9f546e6` |
| Core v0.7.1 | `09d9f1d0ae306d198fc4bc6da537304e6d071a8d` |
| Kit actually selected by that release | `721d35bad219275f3689dadbcb191befec805d87`, build `0.2.0` |
| Defender | `ee7fd4801c8220f0bc3a3950e38c9cf1e29f0e8b` |

Core v0.7.1 includes the generated-host title correction from
[`d9fe9c16`](https://github.com/gorazana/core/commit/d9fe9c16c63d8e631ef162d18c5f299498b943e8).
Release evidence is recorded in the successful
[manual run](https://github.com/gorazana/core/actions/runs/46975211678) and
[tag verification](https://github.com/gorazana/core/actions/runs/47066068144).
The release still selects kit `721d35…`; this branch preserves that selection
instead of substituting the newer kit locally.

Only the Core release and SHA change in `scripts/phase4/revisions.json`.
The browser runner also records the server and live document titles, requires
the live title to match the nonempty server title, and requires one title
element. These diagnostics strengthen the existing full axe assertion.

All existing gates remain: real generated-app creation and installation,
npm/pnpm identity, immutable revision checks, no module replacements,
authenticated and anonymous requests, initial schema/data, paging, search,
empty results, light/dark and desktop/phone scenarios, exact production CSP,
full axe scans, repeated bytewise idempotency, normal package removal, and
fresh-server page/data/schema 404 checks. No step-5 implementation is included.

## Verification and completion boundary

Local preflight uses exact Node **22.23.5** for script syntax checks and the
existing two identity tests, plus `git diff --check`. A full local browser run
is not performed: Chromium download returned HTTP 403 in this environment.
Hosted npm and pnpm results must be attached to the exact published acceptance
commit before this document can claim a pass.

Even a complete pass here validates the **released Core v0.7.1 / kit721d35**
pair only. Final acceptance of kit candidate
`b216d7202cede706406aff8d38e17519a9f546e6` still requires the coordinated Core
[pin update in PR 58](https://github.com/gorazana/core/pull/58), its matching
embedded install manifest, and publication as the next unused Core patch
(currently **v0.7.2**). Then repeat the complete npm and pnpm acceptance against
that released pair before merging UI PR 2 or releasing UI v0.1.0.
