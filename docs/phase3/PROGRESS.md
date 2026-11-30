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
| Authorized phase plan | `ab17e4f610b798df40489a64c80990fe5239fc0e` | Source/contract audit | `a1/ui-phase3-4` |
| Typed catalogue | `cfce4e09611b845bdfb322c82bd76cc4a1593b31` | Go tests/vet/drift; 16 strict decoder tests; independent review pass | `a1/ui-phase3-4` |

## Renderer checkpoints in progress

- Form: all 14 field types, binding errors, tabs, guarded drafts and uploads;
  13 generated-fixture tests plus 9 adjacent primitive tests passed. Shared
  runtime review added 18 scope/order/controls/drawer tests. Production browser
  and accessibility checks are pending the shared Phase 3 suite.
- Detail: 5 targeted tests passed, including independent related lists and
  cancellation. Dashboard: 5 targeted tests passed, including all widget types.
- List and workspace implementation are integration WIP; do not treat their
  source presence as acceptance evidence.
- Runtime review reproduced and fixed pending navigation/drawer races, a keyed
  named-action lookup and premature pending-state clearing. Regression tests
  preserve these cases. No Core schema or authorization policy was changed.
