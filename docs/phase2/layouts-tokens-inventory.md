# Phase 2 preparation: layouts, canonical tokens and CSP

Read-only inventory prepared on 2026-11-30 from `/workspace/scratch/bbb60484aa65/core`. Layout/style source corresponds to the approved Phase 1 source at `784c7511e1cb3638c576a001c7e727b19a134fb8`; the coordinating agent is separately updating authorization documentation. This report does not change Core, create `gorazana/ui-react`, run runtime gates, or convert package pages.

## Scope and counts

`resources/js/layouts/` contains **30 files**: **13 rendering source files**, **5 helper/hook source files**, and **12 adjacent test files**. The 13 rendering files expose **14 distinct React components/layouts** because `Sidebar.tsx` additionally exports `PrimaryNav`. `WorkspaceLayout`'s default and named exports refer to the same component. There are also **18 exported helper/hook functions**, **7 constants**, and **13 exported/re-exported interfaces/types** across the layout tree. `InboxBell.previews` is counted among helper functions. No barrel exists in this tree.

The 12 adjacent test files declare **105 cases after expanding the six `it.each` tables** (82 ordinary `it` cases plus 23 parameter rows). This is a static inventory, **not a fresh passing test result**. Shared audits and dependent component tests are additional coverage.

`resources/brand/styles/` contains **12 files**: the canonical source, two generated artifacts, Go embed, two foundation stylesheets, three scripts, one foundation test file, package metadata and README.

No applicable repository-root `AGENTS.md`, `DESIGN.md` or `UX-CONTRACT.md` file was found. The only matching design file under Core is `docs/ui/phase0/proof/contract/DESIGN.md`, a historical contract proof. Current decisions come from `docs/ui-react-plan.md`, `docs/ui/phase0/OWNER-APPROVAL.md`, and the owner's later Phase 1/Phase 2 instruction. Source comments still reference several absent historical design documents; they are not independent current specifications.

## Exact layout and export inventory

All paths in this section are relative to `core/resources/js/layouts/`. “Host dependency” identifies coupling that must be provided through a kit/host boundary rather than copied as an unresolved `@core` import into the new repository. Dependencies on components listed below refer to the parent's component inventory.

| Source file | Exact exports | Rendering dependencies and host dependencies |
| --- | --- | --- |
| `PublicLayout.tsx` | Default `PublicLayout`; type re-export `PublicBranding` | `Toaster`, `LanguageSwitch`; React effects/Fragment, Inertia `Head`, `t`, generated public-home route, `lib/app.PublicBranding`, `styles/auth.css`; document theme/density/body ownership |
| `WorkspaceLayout.tsx` | `WorkspaceLayout`, default alias; `WorkspaceLayoutProps` | `HelpProvider`, `welcomeStamp`, `Toaster`, `SupportBanner`, `TopBar`, `Sidebar`, `Dock`, `CommandPalette`, `WorkspaceLoading`, `PageParentContext/pageParent`; `usePageCycle`, `useNavigationFeedback`, display preferences, Inertia `Head/usePage`, app/i18n/generated shared props; document events/body attributes |
| `InboxBell.tsx` | `InboxBell`, `previews` | `Glyph`, `Skeleton`, Inertia `Link`, `t`, `ShellInbox`; same-origin JSON fetch from supplied inbox URL. Private `Preview`/`Row` shapes are implementation details |
| `SupportBanner.tsx` | `SupportBanner` | `Button`, `Glyph`, Inertia `router.reload`, `t`, `ShellSupport`, supplied CSRF/end URL; timer and native POST. Private `minutesLeft` helper |
| `shell/AccountMenu.tsx` | `AccountMenu`, `AccountMenuProps` | `Avatar`, `Glyph`, `LanguageSwitch`, `toast`; app/i18n, generated workspace theme/settings routes, optional server `auth.account`/`auth.logout`, Inertia `Link`, `ShellView`, native logout form and theme fetch |
| `shell/CommandPalette.tsx` | `CommandPalette`, `CommandPaletteHandle`, `CommandPaletteProps` | `SearchField`, `SEARCH_MIN_LENGTH`, `filterApps`, `usePaletteRecords`, `iconUrl`, `visitHref`; Inertia `Link`, optional server search routes, `ShellView`, native `<dialog>` ref |
| `shell/Dock.tsx` | `Dock`, `COMPACT_DOCK_TILES` (= 2) | `Glyph`, storage helpers, `useDockPosition/useMediaQuery`; app/i18n, generated workspace settings route, Inertia `Link`, `ShellView`; inline SVG silhouette, pointer/keyboard interactions |
| `shell/NavCount.tsx` | `NavCount` | `t`; semantic count markup only |
| `shell/PinnedList.tsx` | `PinnedList`, `PINNED_LIMIT` (= 6) | `Glyph`, `NavCount`; Inertia `Link`, `submitWithInertia`, generated pin route, `ShellView`, CSRF |
| `shell/Sidebar.tsx` | `Sidebar`, `PrimaryNav`, `SidebarProps` | `Glyph`, `useHelp`, `NavCount`, `PinnedList`; generated home/apps/help/sidebar routes, Inertia `Link`, `ShellView/ShellAppView`, CSRF, cookie/fetch. Private rendering parts: `NavLink`, `SidebarFooter`, `AppSections` |
| `shell/TenantSwitcher.tsx` | `TenantSwitcher`, `TenantSwitcherProps` | `Glyph`, `HelpTip`; app/i18n, `ShellView`; **native links** to server-authorized hosts, no tenant-selection POST |
| `shell/TopBar.tsx` | `TopBar`, `TopBarProps` | `Breadcrumbs`, `Glyph`, `Avatar`, `InboxBell`, `AccountMenu`, `TenantSwitcher`; app/host tenant/i18n, generated home route and optional account route, Inertia `Link`, `ShellView`/shared crumbs |
| `shell/WorkspaceLoading.tsx` | `WorkspaceLoading` | `t`, shared spinner CSS; decorative loading host, announced by parent layout |
| `shell/appFilter.ts` | `navGroups`, `scoreApp`, `filterApps`, `NavGroup` | Generated shell app/group types. Pure grouping, all-terms matching, stable ranking |
| `shell/storage.ts` | `readString`, `writeString`, `readJSON`, `writeJSON`, `remove` | Guarded localStorage access, JSON parse fallback; no rendering or style |
| `shell/useDockPosition.ts` | `DOCK_POSITION_KEY`, `DOCK_COLLAPSED_KEY`, `DOCK_RESET_EVENT`, `DOCK_COMPACT_QUERY`; `DockFractions`, `DockPositionOptions`, `DockPosition`; `readDockPosition`, `resetDockPosition`, `useMediaQuery`, `useDockPosition` | React hooks, storage, matchMedia, DOM measurements, CSSOM element property mutation, MutationObserver/ResizeObserver, animation frames. Constants are `ui.dock.position`, `ui.dock.collapsed`, `ui:dock-reset`, `(max-width: 44rem)` |
| `shell/useNavigationBusy.ts` | `NAVIGATION_BUSY_DELAY_MS` (= 250), `NavigationVisit`, `dimsWorkspace`, `showsWorkspaceSkeleton`, `useNavigationFeedback`, `useNavigationBusy` | React hooks; `inertia:start`/`inertia:finish`, focus and active dialog/drawer detection. Returned `NavigationFeedback` interface is private |
| `shell/usePageCycle.ts` | `usePageCycle` | React state; alternates `a`/`b` only on component identity change |

### Supporting contracts outside the layout tree

- `resources/js/lib/displayPreferences.ts`: `DisplayPreferences`, `applyDisplayPreferences`, `clearDisplayPreferences`. Validates three densities and five text scales; applies account theme, high contrast, permanent focus outline, underlined links, reduced motion; dispatches `workspace:display`.
- `resources/js/lib/app.ts`: `useApp`, `useHostTenant`, `PublicBranding`, `publicBranding`, `usePublicBranding`. Product/tenant identity and localized public copy are data supplied to the kit, not fixed default brand content.
- `resources/js/types/page.ts` and generated shell types: identity, menus, crumbs, notices, CSRF and route data currently come from Inertia shared props.
- `resources/js/lib/records.ts`: `PaletteRecord`, `PaletteGroup`, `PaletteRecords`, `usePaletteRecords`. Debounces and aborts/ignores older queries via the component-owned `useSearchRequest` helper. Its cache/request key is the API URL, not an explicit identity/tenant scope.
- `resources/js/lib/navigation.ts`: `visitHref` distinguishes same-origin Inertia navigation from native destinations; `submitWithInertia` preserves form fields. These behaviors must survive host adaptation.
- `resources/js/app.tsx`: globally imports both `core.css` and `workspace.css`, composes workspace layout and `ConfirmProvider`, and configures navigation progress. Copying layouts alone will not reproduce the existing appearance or surrounding lifecycle.

## State and gallery coverage for all 14 rendering exports

The minimum gallery census is **14 layout/component entries × 4 mode/viewport combinations = 56 baseline layout specimens**, plus the component-tree census and the state variants below. A single gallery with controls may supply these combinations; the verification manifest must still identify every entry and state. Use separate document/iframe specimens for full layouts: both current layouts mutate root/body theme and class state, so rendering multiple live shells together is not an isolated comparison. Do not rely on `PublicLayout preview` for the full public frame: that mode intentionally returns only a sample `<main>`.

| Component/layout | Required specimen and interaction coverage |
| --- | --- |
| `PublicLayout` | Unbranded public frame; branded product sign-in frame; tenant name/logo leading with product footer; absent/failed logo behavior as applicable; system and explicit modes; no-index flag; inline-feedback vs page toast; isolated preview; entering/leaving restores prior body/theme/density; skip link. Preserve desktop split panel and narrow stacked brand band |
| `WorkspaceLayout` | Platform and tenant identities; missing shell/actor fallback; sidebar expanded/collapsed and phone open/closed; dock shown/hidden; current app sections vs home/pins; breadcrumbs; support banner; Help available; one menu at a time, outside click, Escape, Ctrl/Cmd+K; cross-page heading focus and announcement without stealing drawer/input focus; same-path focus retention |
| `WorkspaceLoading` | Delay below/at 250 ms, full GET skeleton overlay with old page still mounted/inert, canceled visit focus restoration, mutation dimming without skeleton, fast/preserved/partial/async visits unchanged, active drawer/dialog suppression, reduced motion, forced-colors and print |
| `TopBar` | Platform product mark; tenant logo/initials/error fallback; optional home permission/account fallback/no link; breadcrumbs/long names; tenant switch eligible/ineligible; inbox absent/zero/nonzero; dock-off search; phone essentials remain visible. Do not reintroduce removed platform badge, duplicate tenant chip, All apps or Help entry |
| `AccountMenu` | Closed/open; avatar image/initials/error; long name/email/roles; platform/tenant product label; light/system/dark pressed states; theme save success/failure toast; optional account/logout routes; language; settings and native logout; focus return and phone sheet |
| `TenantSwitcher` | Omitted outside tenant realm, without permission, or with fewer than two destinations; current/unchosen tenant; long names; authorized host links/current marker; nested HelpTip; explicit explanation of independent sign-in; native cross-host navigation |
| `InboxBell` | Absent via host; zero/nonzero unread; idle/open/loading/ready populated/ready empty/failed/retry; both documented response envelopes; title/meta/fallback URL; capped preview count; read/unread item styling; scope-change response rejection |
| `SupportBanner` | Read-only/read-write sessions; operator/tenant names; remaining minutes, expiry and invalid expiry; non-dismissable warning treatment; only end-session action; native POST/CSRF;30-second clock updates and reload at expiry; long names and phone wrapping |
| `Sidebar` | Expanded rail, collapsed icon rail, mobile drawer; home allowed/denied; primary entries; app sections exclude action entries; overview fallback; pins shown/hidden; help provider button vs fallback link; sidebar collapse persistence and server failure; accepted navigation closes phone drawer; scroll and long labels |
| `PrimaryNav` | Home allowed/denied/current; primary apps including nested `within` apps; no entries; active state; count zero/positive/99+; glyph fallback |
| `PinnedList` | Empty hint; ordered pins; more than six input pins; pinned primary omitted; active/tone variants; native form fields/CSRF and Inertia unpin behavior; collapsed rail suppresses unpin control; all pins removed stays empty |
| `NavCount` | Absent/zero/negative; small positive; 99/100+; visible `99+` cap with complete assistive name; collapsed sidebar dot while retaining announced count |
| `Dock` | Expanded/folded; zero/omitted/empty pins; server order and configured tile cap; shortcut toggle while search/settings remain; active/tone variants; pointer drag threshold, clamping, cancel/Escape, click after drag; keyboard arrows/Shift arrows/Home; persistence/reset/blocked storage; folding preserves grip anchor; window/sidebar/rail resize; phone compact fixed bar with two tiles, safe-area padding, no movement |
| `CommandPalette` | Closed/open via handle and shell shortcut; keyboard focus/return; apps plus records in correct order; blank/short/search/no-results/loading/partial-error/complete; optional search module/routes; all-results link; arrows wrap/Enter navigation/Escape/backdrop; IME composition must not submit; async stale-query and identity/tenant response rejection; scrolling and phone fit |

**A11y requirements apply in the real interactive state**, including menus/dialogs opened, invalid fields visible, keyboard focus, long localized text, 130% account text size, reduced motion, forced colors and touch targets. Phone baseline already used by the starter is 390×844; desktop is 1366×900. Add narrow-width boundary probes around the existing shell breakpoints rather than changing the current visual design.

## Existing test inventory and its limits

| Test file, under `resources/js/layouts/` | Declared cases | Existing coverage |
| --- | ---: | --- |
| `PublicLayout.test.tsx` | 3 | Unbranded restoration, branded system theme/artwork, tenant-leading identity |
| `SupportBanner.test.tsx` | 1 | Session names, remaining time, CSRF/end native POST, no dismissal |
| `WorkspaceLayout.test.tsx` | 26 | Composition, identity/menus/nav deduplication, phone close after accepted navigation, focus/title, loading/dimming/inert preservation, portalled drawer, dock persistence, palette shortcut/search/records, realm, Help |
| `shell/AccountMenu.test.tsx` | 1 | Both avatar sizes and load-error initials |
| `shell/CommandPalette.test.tsx` | 2 | Partial search status and complete answer |
| `shell/Dock.test.tsx` | 21 | Search/shortcuts/order/empty choices, SVG silhouette, fold/drag/clamp/rail/resize/keyboard/reset/storage/phone |
| `shell/Sidebar.test.tsx` | 9 | Primary/home/pin placement, counts, no duplicates, hide pins, sections/overview, cookie/server collapse |
| `shell/TenantSwitcher.test.tsx` | 8 | Realm/permission/destination gating, native links, separate-sign-in HelpTip |
| `shell/TopBar.test.tsx` | 14 | Tenant/platform identity, logo fallbacks, no duplicate Help/apps/tenant chip/badge, account trigger, switch names/hosts, root crumbs, unread dot |
| `shell/useDockPosition.test.ts` | 8 | Versioned valid/malformed storage, reset event, blocked storage |
| `shell/useNavigationBusy.test.ts` | 11 | Delay, fast visit, six ignored visit classes, POST, overlapping completion, cleanup |
| `shell/usePageCycle.test.ts` | 1 | Only component changes alternate animation |

No adjacent dedicated test file exists for `InboxBell`, `NavCount`, `PinnedList`, `WorkspaceLoading`, `appFilter` or `storage`; some are exercised indirectly as listed. In particular, inbox fetch failure/retry and in-flight response after identity/tenant change are not demonstrated by the inspected tests. Account theme error, support expiry, native dialog focus restoration and full shell keyboard trapping need actual browser coverage.

Additional checked source:

- `resources/js/tests/a11y.test.tsx`: one WorkspaceLayout audit and seven page audits, using axe in jsdom. **Color contrast is disabled**, and only serious/critical violations fail. Existing page audits are useful regressions, not proof that all primitives or open states meet Phase 2 gates.
- `resources/js/tests/motion.test.ts`: tokenized timings, valid keyframes and reduced-motion rules; assumes an installed app with sibling `core/` and `modules/`, so its discovery needs adaptation for a standalone kit repository.
- `resources/js/tests/dark.test.ts`: hills artwork opacity token and chart token checks, similarly tied to starter layout.
- `resources/js/tests/icon-tips.test.ts`: accessible names/visible tips on icon-only controls. `toast-placement.test.ts` preserves bottom-start placement above the dock.
- `resources/brand/styles/tests/foundation.test.mjs`: six node tests covering file presence, equal semantic mode keys, references/cycles, theme/density/motion/forced-color selectors, opt-in foundation boundaries and documented contrast pairs.
- `http/security_test.go`: asserts the exact production header and separate hot-development policy. `brand/brand_test.go` and `brand/tokens_test.go`: palette/rendering, canonical catalog coverage, normalized safe values, valid token expressions, contrast and bounded owner-scoped preview behavior.

## Canonical token ownership and build path

| Layer | Existing source and responsibility | Phase 2 consequence |
| --- | --- | --- |
| Canonical values | `resources/brand/styles/source/tokens.source.json`, schemaVersion 1; currently named Starter design tokens, version 1.0.0 | Preserve one canonical source. Treat a kit copy/generated input as a pinned derivation with drift checks, not a second hand-maintained palette |
| Generator | `scripts/build.mjs` writes every mode/scale/density/alias/palette/forced-color property as `--ui-*` and emits `tokens.css`/`tokens.json` | Tailwind must compile semantic utilities against these variables. No CDN or runtime Tailwind stylesheet generation |
| Breakpoints | Source has a separate `breakpoints` object | Current generator does **not** emit breakpoint variables. Feed its values into build-time Tailwind variants; document existing literal breakpoints not represented in source without silently changing geometry |
| Foundation | `base.css`, `recipes.css`; typography, box sizing, focus, selection, scrollbars, fields/buttons/cards/table/tabs/dialog/callouts | Adapt into kit-owned static rules/utility recipes. Preserve appearance and behavior, not legacy free-form class/style escape hatches |
| Shared styles | `resources/styles/core.css` imports tokens → base → recipes → generated glyphs → components → data → help → motion; app additionally imports `workspace.css`; PublicLayout imports `auth.css` | Kit package must include the complete applicable stylesheet and asset graph, not only TSX |
| Server theme | `styles/tokens.go` embeds `tokens.json`; Core `brand` validates values/contrast and supplies `/theme.css` | Host-provided approved brand stylesheet is compatible with single kit ownership. Modules do not override tokens or supply arbitrary CSS |
| Identity/assets | `resources/brand/identity/` and role icons; identity script derives mark/favicons/app icons from light `brand`/`on-brand`; auth uses `artwork.svg`, workspace uses hills SVG | Preserve existing assets/current look and same-origin paths through the host/kit asset contract |
| Product preferences | `displayPreferences.ts`, PublicLayout and AccountMenu set theme/density/accessibility attributes | Retain validated semantic preferences. Gallery needs isolated scopes to avoid global-theme interference |

### Actual visual values to preserve

- **Default palette:** `studio`. Seven named palettes exist: studio, indigo, teal, green, rose, amber, slate.
- **Light default:** canvas `#f8fafc`, surface `#ffffff`, ink `#0f172a`, muted `#475569`, brand/accent `#0b705e`; shell chrome `#134e4a` with deep top bar `#042f2e`. **Dark:** canvas `#0b1120`, surface `#111827`, ink `#f1f5f9`, muted `#cbd5e1`, accent `#6ee3c5`, brand fill still `#0b705e`; chrome `#162038`/deep `#0b1226`.
- **Typography:** Segoe UI Variable/Segoe UI/system sans stack; body `.875rem`, larger body `1rem`, small `.8125rem`, caption `.75rem`, title `1.125rem`, heading `1.5rem`, display `2.25rem`; mono Cascadia/SFMono/Consolas stack. Preserve the system type direction.
- **Geometry:** top bar `3.75rem`; sidebar `15rem`, collapsed `4.5rem`; mobile sidebar `19rem` capped `88vw`; content max `80rem`; control radius `.375rem`, panel `.5rem`, card `.875rem`, tile `1.125rem`; touch target `44px`.
- **Densities:** source provides **compact, standard and comfortable**, despite README mentioning only compact/comfortable. Generated root default is compact; `applyDisplayPreferences` defaults unknown/missing account density to standard. Control heights are 2rem / 2.25rem / 2.75rem respectively, with corresponding padding/gutter scales. Gallery must preserve all three.
- **Motion/layers:** fast120ms, control150ms, panel240ms, dock360ms; token curves and reduced-motion zeroing. Z layers base0/sticky20/dock30/menu50/dialog80/tooltip100/toast110. Shadow/tile/status/contrast pairs are semantic values, not shadcn defaults.
- **Breakpoints:** canonical narrow44rem, tablet48rem, workspace52rem, wide64rem, expanded72rem, plus named specialized values. Shell also contains 64.0625rem, 25rem and30rem cutovers; auth stacks at56rem with a24rem extra-small adjustment. Preserve current rendering while identifying any missing canonical names centrally.

The source's contrast script checks opaque normal-text pairs at4.5:1 and control/focus boundaries at3:1 across both modes and nondefault palettes. It expressly does not prove alpha/glass/gradient compositing, bitmap contrast, actual font rendering or interaction accessibility; browser axe and visual inspection remain necessary.

### Existing style debt to account for without a redesign

The brand README says styles read only canonical tokens, but current `workspace.css` and `auth.css` contain literal geometry and a few visual values: examples include auth form width28rem, responsive56rem/24rem, 1.08 heading line-height, menu17rem width, palette40rem/36rem sizing, icon sizes and a literal white-alpha breadcrumb separator. Workspace also defines `--ui-highlight-*` values outside the canonical JSON. These must remain kit-owned and be explicitly represented in its styling pipeline; an unqualified “all values already canonical” claim is inaccurate.

`workspace.css` mixes shell rules with existing Home/Apps/AppPreview/Settings page styles (launcher tiles, summary cards, preference selectors, page placeholders). Preserve reusable visual recipes as needed, but **those page files are outside this layout census and are not package/page conversions authorized by Phase 2**. Obsolete CSS/comments for a platform badge, duplicate tenant chip and top-bar Help contradict current rendered code/tests; do not restore those obsolete elements while migrating styles.

## Strict CSP and security/interaction risks

Production Core CSP from `http/security.go`:

```text
default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'
```

Hot-development mode explicitly permits inline styles/scripts and Vite origins. **Run the Phase 2 browser suite with compiled production assets under the actual strict response header**, not merely against a development server. Check header presence and a deliberate negative inline script/style probe.

1. **Dock inline declaration mismatch:** `useDockPosition.ts` says CSSOM positioning avoids forbidden style attributes, but `region.style.setProperty/removeProperty` writes element declarations. `Dock.test.tsx` even asserts `getAttribute('style')` contains `--ui-dock-x`. This is direct evidence of emitted inline declarations, **not proof of a particular browser CSP violation**. Phase0's adopted primitive gate additionally requires zero `[style]` and zero injected `<style>` while both closed and open, so migrating this code unchanged would fail that DOM gate when moved/restored. Adapt geometry through an audited kit-owned stylesheet rule strategy or another verified approach; retain drag/keyboard/clamping behavior.
2. **Third-party overlays must be tested individually:** existing CommandPalette uses native `<dialog>`; menus use `<details>`. A shadcn migration must not replace them with an unverified Radix modal/popover stack. The phase0 stock Radix Checkbox/Dialog/Overlay/Portal candidate failed with an injected inline stylesheet and style attributes. Test focus/scroll-lock/positioning/mount/unmount/portal states, not only default rendering.
3. **Scope-sensitive asynchronous data:** `InboxBell` keeps idle/loading/ready/failed and items in component state, with no inspected effect cancel/reset on inbox URL or identity change. Palette records guard stale queries but key by API URL. The persistent shell migration must wire accepted identity/tenant changes to clearing/canceling these requests and reject old responses through the approved transport scope. This is an integration requirement and untested risk, not a claim that Phase1's standalone transport gate failed.
4. **Global document behavior:** WorkspaceLayout rewrites `document.body.className`, applies display attributes and installs global detail-menu/click/keyboard handlers. PublicLayout temporarily removes workspace class and restores theme/density. Gallery isolation and host lifecycle cleanup matter; multiple mounted shells can otherwise corrupt each other's layout/state.
5. **Native navigation semantics:** tenant switch destinations and support-end/logout forms intentionally cross document boundaries while same-origin ordinary links/forms use Inertia. Preserve those choices through kit APIs and do not turn tenant switching into client-side authority selection. Keep CSRF host-supplied and absent from cached presentation schemas.
6. **Assets:** style/script/font origins are same-origin only; image sources allow self/data. Preserve first-party compiled CSS, auth mask/brand asset URLs and glyph assets. Remote-font/CDN asset defaults from upstream examples are unsuitable.
7. **Navigation focus:** current loading logic defers skeleton250ms, preserves mounted content, excludes async/partial/preserved GET visits and skips skeleton under an active drawer/dialog. Browser keyboard/focus tests must validate real inert behavior; jsdom manually blurs controls because it cannot prove that behavior.

Phase0 evidence source: `docs/ui/phase0/proof/browser/scripts/verify.mjs` counts injected `<style>` and `[style]` before/after open states and records `securitypolicyviolation`; `proof/server/main.go` additionally specifies `style-src-attr 'none'`. Its passing narrow adapter/Tailwind experiments do not certify the future complete kit.

## Suggested implementation group boundaries

1. **Token and static style foundation:** pinned canonical import/generation/drift, Tailwind mapping, semantic theme/density/motion/contrast/forced-color behaviors, role assets and current appearance reference specimens.
2. **Shell leaves:** NavCount, WorkspaceLoading, SupportBanner, InboxBell; dependencies from foundational components first. Add real async and expiry fixtures.
3. **Navigation compositions:** PrimaryNav/PinnedList/Sidebar, TenantSwitcher/AccountMenu/TopBar; host interfaces for authorized routes/data and preference persistence.
4. **Interactive shell:** native/adapted CommandPalette, dock geometry/storage, navigation timing/focus, menu orchestration. Audit each state for CSP and keyboard/axe.
5. **Full layouts and gallery:** PublicLayout/WorkspaceLayout, isolated production render frames, complete14-entry layout registry joined with the component inventory; four visual combinations, long text/preferences/forced-colors/reduced-motion, scope-change race fixtures.

All groups remain preparation notes until the owner-created `gorazana/ui-react` is available. This report supplies a census and concrete verification targets; it claims no Phase2 implementation or gate passes.
