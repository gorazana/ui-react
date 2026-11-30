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
- C1’s active CLI lane is `cli/modern-command-surface`; delivery is tracked in
  https://github.com/gorazana/ui-react/issues/1. Its installer will preserve the
  app’s recorded npm or pnpm manager. Coordinate B2 ownership before Core edits.

## Published checkpoints

| Group | Commit | Verification | Remote |
| --- | --- | --- | --- |
| Accepted Phase 2 | `9e0a0a289577f636e0ad33469afa48ee86a3587a` | Full CI success | `main` |
| Authorized phase plan | `ab17e4f610b798df40489a64c80990fe5239fc0e` | Source/contract audit | `a1/ui-phase3-4` |
| Typed catalogue | `cfce4e09611b845bdfb322c82bd76cc4a1593b31` | Go tests/vet/drift; 16 strict decoder tests; independent review pass | `a1/ui-phase3-4` |

| Form | `cc86b63795f82e186582d08f6ecd52ecc184d1a0` | 13 form + 9 adjacent tests | `a1/ui-phase3-4` |
| Detail | `ce3ec0f2d669ec1e081e912ef16a469629a966f0` | 5 detail + 19 runtime tests | `a1/ui-phase3-4` |
| Dashboard | `9b4af4ed20b3494350c87973ffb940cbd7825b3a` | 5 dashboard tests | `a1/ui-phase3-4` |
| Settings | `f10ef213b308ed684d94ececfb186932647e0185` | 4 settings tests + typecheck | `a1/ui-phase3-4` |
| Wizard | `d538ffbc81cc8a45999825e485bb3c015a9b5641` | 6 wizard tests + typecheck | `a1/ui-phase3-4` |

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
