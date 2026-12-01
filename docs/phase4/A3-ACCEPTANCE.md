# A3 phase 4 acceptance plan

The owner authorized this continuation on 2026-12-01 from
`d4cd580804eb8ba35229fead91023d3774d76e63`. This plan supplements the existing
Phase 3/4 plan, installation format and C1 handoff; the current owner instruction
supersedes their historical private-repository blocker.

## Constraints

- Goravel exactly v1.18.0, Go 1.26.11, React 19 and Inertia 3.
- Preserve kit ownership, concrete DTOs, strict CSP and the seven workspace
  skeletons. Do not begin Phase 5 or modify C1/B2 implementation files.
- Commit and push every finished item. Never force-push.
- Merge only with every required job green on the candidate. Tag `v0.1.0`
  on the resulting UI main commit, then report that exact SHA to C1 in issue 1.

## Work and evidence

- [ ] Public installation: remove the mandatory-token preflight in
  `.github/workflows/ci.yml`, try anonymous HTTPS first, retain optional private
  token fallback and preserve a hard failure if no access method works.
  Validate shell/YAML, exercise anonymous access with absent and stale secrets,
  and run all three hosted jobs on the pushed branch head.
- [ ] CLI acceptance: after Core PR 3 merges, record its merge and release
  identities. Use its actual `new --ui react`, `add`, `remove` and `ui use react`
  commands with npm and pnpm. Record matching Go/npm kit revisions, the running
  described fixture list, search/paging, same-revision idempotency, removal,
  production build and browser evidence. Distinguish any prerelease rehearsal
  from acceptance of merged Core.
- [ ] Publication: reconcile current main without rewriting history, require
  the hosted kit, renderers and installation gates plus generated-app evidence,
  merge the branch, then create the absent `v0.1.0` tag without moving any tag.
  Report the release SHA and results in `gorazana/ui-react` issue 1.
- [ ] Named variants: agree with C1 on `(*CompiledPage).Variants() []VariantID`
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
