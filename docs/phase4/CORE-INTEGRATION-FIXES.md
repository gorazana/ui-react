# A3 Core integration corrections

## Scope and release status

The actual npm and pnpm application acceptance against Core **v0.6.2** remains
**FAIL**, as recorded in [the immutable acceptance evidence](core-v0.6.2-acceptance-evidence.json).
These focused Core fixes do not change that historical result or establish a
new stable acceptance target. UI PR 2 and `v0.1.0` remain gated on the complete
application procedure and every required UI job.

A3 prepared two independent Core branches outside C1's protected CLI/installer
paths and C2's workflow paths. Both start from
`4ae70527ff0b1506385c14222f343b66a10885d4`. Current main
`a8f0dbfb2058114e74062fc8b6d88e7da58f7cca` adds only B3's unrelated
Staticcheck fixture conversion. Each fix was committed and pushed separately;
no branch history or release tag was rewritten.

| Correction | Published SHA | Review |
| --- | --- | --- |
| [Core PR 13: authorized owner catalogue](https://github.com/gorazana/core/pull/13) | `8d2bf6edf68929c613c6bb1055b1b1f6e837bd30` | PASS, independent focused review |
| [Core PR 14: shell-less workspace content frame](https://github.com/gorazana/core/pull/14) | `7ba03f1a925fee87aed4167784500d40d3e70bc7` | PASS, independent focused review |

Both PRs are draft for coordinated Core integration. They close only the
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
Fresh hosted checks on the corrected head are required.

## Hosted verification checkpoint

Core PR 13's [Core verification run 46752773123](https://github.com/gorazana/core/actions/runs/46752773123)
passes all seven applicable verification jobs: Go/architecture/vet, UI
contracts, and five package proofs. Both npm and pnpm jobs in its separate
[CLI workflow 46752697233](https://github.com/gorazana/core/actions/runs/46752697233)
also pass; Native remains pending at this checkpoint. Corrected PR 14
[Core run 46754142030](https://github.com/gorazana/core/actions/runs/46754142030)
and [CLI run 46754130082](https://github.com/gorazana/core/actions/runs/46754130082)
are running against `7ba03f1a925fee87aed4167784500d40d3e70bc7`.
PR-triggered Core verification intentionally skips Windows and the reusable
release acceptance; these skips are not counted as passes.

## Remaining C1 bridge and release handoff

[A3's issue 1 handoff](https://github.com/gorazana/ui-react/issues/1#issuecomment-7326935125)
asks C1 to integrate/release both fixes with the remaining generated startup
bridge. The accepted kit already exports `syncI18n(i18n, product)` from
`@gorazana/ui-react`; generated startup currently updates Core's separate
store only. The host's `translate` uses Core's `t`, while kit primitives also
read the kit's global store.

Use actual page props to update both stores before initial rendering and at
the generated described-page render boundary. Current generated special page
entries also resolve through that boundary. A setup-only call cannot cover
later Inertia visits, and an effect runs after the first child render. Both
current arguments must be supplied even when absent, so missing i18n/product
resets rather than retains the preceding page's state.

The generated-output regression should use real kit `t()` and Core host
translation, verify the first render and subsequent locale/product changes,
navigation back, missing/null i18n, missing product defaults and document
language. A `useT()`-only test could hide the global-store defect because that
hook reads Inertia props independently. C1's template and startup files are
unchanged by A3.

B3's draft step-4 PR 12 also changes `http/i18n.go` and
`testing/archtest/api/http.txt`. Preserve both additive changes when integrating
the branches and rerun the combined gates; an earlier independent PR pass does
not establish the later combined result.

After C1 identifies a verified immutable stable release, explicitly update
`scripts/phase4/revisions.json` and execute [the committed acceptance procedure](A3-ACCEPTANCE.md)
with both managers. Keep the existing exact identity, text, CSP, theme,
viewport, accessibility, ordinary removal and restarted-server checks. Do not
move v0.6.2, substitute local Core replacements or rerun the unchanged failed
release as if it contained these corrections.

## Architecture gate

Owner decisions were reread before each item. All architecture A–F proceed
using full three-component 0.x tags, with no v1.x tag. Removals and changes to
named DTO identities belong to coordinated Phase F with upgrade rules and
updated companions; current client manifests remain intact.

At Core main `a8f0dbfb2058114e74062fc8b6d88e7da58f7cca`, B3's
[PR 12](https://github.com/gorazana/core/pull/12) is an unmerged step-4
checkpoint. It does not satisfy P-C3's requirement for **P-B step 5 on main**.
P-C3 is NOT RUN. P-X4 remains coordinated with P-E2 in Phase E. Neither scope
includes unassigned UI Phase 5 Defender/Tenancy page conversion.
