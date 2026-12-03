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
| Shared surface/install contract | `0bf67ac0c54610d826c0854b25584e105979394a` | 5 surface, 21 runtime, 15 installer tests; production build | `a1/ui-phase3-4` |
| List | `4683b1e844ba9ddd8ae15be990720d8a4855ad35` | 9 list tests + 5 detail tests; paging/export regression proof | `a1/ui-phase3-4` |
| Strict Git consumer | `6c8afc8b7614741216fd76ff90637fe87a162184` | Pristine npm Git prepare + Vite, exact Go fixture and installed manifest | `a1/ui-phase3-4` |
| scheduling workspace | `df2b6d089a706baddc2007c0a11c4fc61d05e72c` | Shared 14-test workspace suite and typecheck | `a1/ui-phase3-4` |
| timetable workspace | `d8bcf9e6a30fe98cf4dd0b930a6e538d8e399467` | Shared 14-test workspace suite and typecheck | `a1/ui-phase3-4` |
| task_board workspace | `f4089795e666959e4632cc9278cdf98d6e11b8df` | Shared 14-test workspace suite and typecheck | `a1/ui-phase3-4` |
| cms workspace | `21c134f4df4d0b06420be6626f30ec58271deae6` | Shared 14-test workspace suite and typecheck | `a1/ui-phase3-4` |
| document workspace | `b09fb45504de365f57793765e5e9a26fb07da4a9` | Shared 14-test workspace suite and typecheck | `a1/ui-phase3-4` |
| report workspace | `6d2bc9b5faf3735ecc43ae902a484f039d7b5586` | Shared 14-test workspace suite and typecheck | `a1/ui-phase3-4` |
| branding workspace | `a554bb0002ba2b44fbd67ef55fb200d7021bddec` | Shared 14-test workspace suite and typecheck | `a1/ui-phase3-4` |
| Exact numeric/phone chart review | `24c415a9f50d95b5d45aaf2fafe528ac8923d492` | 16 focused tests and typecheck | `a1/ui-phase3-4` |
| Current-control confirmation review | `b30f4e314d4ceb11aca3187a0a758a67e3c93f43` | 55 focused tests, no unhandled errors; typecheck | `a1/ui-phase3-4` |

## Renderer checkpoints in progress

- Form: all 14 field types, binding errors, tabs, guarded drafts and uploads;
  13 generated-fixture tests plus 9 adjacent primitive tests passed. Shared
  runtime review added 18 scope/order/controls/drawer tests. Production browser
  and accessibility checks are pending the shared Phase 3 suite.
- Detail: 5 targeted tests passed, including independent related lists and
  cancellation. Dashboard: 5 targeted tests passed, including all widget types.
- List and all seven workspace APIs/skeletons are pushed with targeted tests.
  Production evidence is being refreshed after numeric and accessibility review.
- Runtime review reproduced and fixed pending navigation/drawer races, a keyed
  named-action lookup and premature pending-state clearing. Regression tests
  preserve these cases. No Core schema or authorization policy was changed.

## Installation delivery and final gates

- C1 handoff delivered with immutable source links in
  https://github.com/gorazana/ui-react/issues/1#issuecomment-7288187159.
  The strict consumer correction and same-SHA Go fixture proof were delivered in
  https://github.com/gorazana/ui-react/issues/1#issuecomment-7288420708.
- Local Git preparation evidence is `docs/phase4/git-install-evidence.json`.
  It is explicitly separate from authenticated private Git and real CLI proof.
- The final local source candidate `7e86e82a0e1792a77e8ca43f9f9e47ae6e458c7c`
  passed 869 unit tests, 72 browser tests, 88 axe scans, build/inventory/packed
  consumer, Go tests/vet and contract drift. Initial list JS was 172,355 gzip
  bytes; the maximum of 32 local feedback samples was 49.0 ms.
  `LOCAL-REPORT.md` retains earlier 100.9/402.6 ms failures and diagnostic limits.
- Hosted run 46489255447 failed its private Core fetch: GitHub rejected the
  selected credential. Commit `d55c833f62c26d02c60f6050ce4d9637259d83d0` tests
  both configured tokens and isolates the browser evidence from installation.
  Run 46490633940 confirmed that neither token passed the private Git reads;
  installation job 142102151097 failed and preserved artifact 15412995456.
  No failing authentication or installation gate is being omitted.
- C1’s inspected CLI head remains `ffcbd1f4f29257a464119c2b4875babf57cca4f8`
  without the two UI command surfaces. See `docs/phase4/STATUS.md`.
- Final acceptance requires exact-SHA hosted kit/renderer/installation checks
  and C1's actual new-app `--ui react` proof. These are not yet closed.
