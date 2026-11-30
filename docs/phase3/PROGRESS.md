# Phase 3/4 ledger

Plan: `docs/phase3/PLAN.md`.

- Accepted baseline: `9e0a0a289577f636e0ad33469afa48ee86a3587a`; hosted CI run
  `46469013924` passed. Phase 2 remains historical evidence.
- Isolated branch `a1/ui-phase3-4` created locally and on GitHub at that baseline.
- Read-only audits confirmed Core wire definitions match current main
  `21b239ec37b683a52260c3e06f385674b625bfdb`.
- Ruling: preserve explicit host adapters for paging/query state and resolved
  routes because the neutral Core schema intentionally does not define them.
- Ruling: special workspaces initially expose typed previews and authorized named
  actions; full draft submission awaits a Core special-page input contract.
- C1 handoff pending exact spec. No existing C1 branch/PR/issue or direct agent
  channel was found. B2 has overlapping installer changes on `b2/app-upgrade`.

## Published checkpoints

| Group | Commit | Verification | Remote |
| --- | --- | --- | --- |
| Accepted Phase 2 | `9e0a0a289577f636e0ad33469afa48ee86a3587a` | Full CI success | `main` |
