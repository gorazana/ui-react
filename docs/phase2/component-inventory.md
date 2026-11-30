# Gorazana Phase 2 component and layout inventory

Preparation only; no product implementation, repository creation, Core edits, commits, pushes, or runtime tests were performed for this inventory.

## Baseline and approved scope

Source: `gorazana/core`, approved Phase 1 commit `784c7511e1cb3638c576a001c7e727b19a134fb8`, tree `5eeba31330f2cd51c8e42290376d0d84d358f976`. The inventory is pinned to the approved Core tree; repository history is preserved separately.

The controlling design documents are `docs/ui-react-plan.md` and `docs/ui/phase0/OWNER-APPROVAL.md`. The current owner instruction approves React 19 / Inertia 3, the current visual appearance, compiled Tailwind over canonical tokens, adapted shadcn behind kit-owned APIs, and a strict CSP check for every primitive. The owner also requires axe checks and a gallery that lists every component in light/dark and phone/desktop. Phase 2 ends with kit, gallery, and kit tests; standard/compound page renderers are Phase 3, installation/plugin discovery is Phase 4, and module conversion is Phase 5.

Kit ownership includes every field, column, filter, action, renderer, layout, token, and style. Module descriptions cannot supply class names, inline styles, JSX, HTML, JavaScript, or token overrides. A new visual type must become a kit plugin composed from kit parts and canonical tokens. The seven special workspaces—scheduling designer, timetable designer, task board, CMS editor, document-template designer, report builder, and branding editor—remain kit plugins under that rule; building those entire workspaces is not part of this extraction inventory.

No root `AGENTS.md`, `DESIGN.md`, or `UX-CONTRACT.md` was found in the inspected Core tree. The phase-zero proof contains its own `proof/contract/DESIGN.md`; it is historical proof material rather than permission to redesign the approved current look. The project-context AGENTS instructions supplied by the owner still apply.

## Counts and completeness

| Tree | Files | Production TSX files | Helper/type TS files | Barrels | CSS files | Adjacent test files | Exported rendering functions |
|---|---:|---:|---:|---:|---:|---:|---:|
| `resources/js/components` | 181 | 65 | 9 | 47 | 4 | 56 | 92, including `ConfirmProvider` and `HelpProvider` |
| `resources/js/layouts` | 30 | 13 | 5 | 0 | 0 | 12 | 14, because `Sidebar.tsx` also exports `PrimaryNav` |
| Combined | 211 | 78 | 14 | 47 | 4 | 68 | 106, plus the `PageHeader` alias |

There are **48 component family directories**. `PageHeader` is a barrel alias of `DataHead`, not a second implementation. Providers need working fixtures and integration coverage, rather than a decorative gallery tile. The canonical gallery inventory should include the 106 named rendering exports and the PageHeader alias relationship without double-counting implementations.

The following exact source indexes accompany this report:

- `source-files.txt`: all 211 component/layout paths, including tests, helpers, barrels and local CSS.
- `source-exports.txt`: file-and-line export declarations, including direct-only exports, public types, functions, constants, and re-export relationships.
- `source-imports.txt`: file-and-line import dependencies. Multiline import source lines are retained.
- `existing-test-cases.txt`: existing test descriptions, including parameterized suite declarations. This is not a test run or expanded executed-test count.
- `layouts-tokens-inventory.md`: detailed layout, shell, token, styling and CSP inspection.

These inventories deliberately include components that the root barrel omits. In particular, **Help is not re-exported by `components/index.ts`**, and **`DataToolbar/RegisterFilters.tsx` is not re-exported by `DataToolbar/index.ts`**. Using only the root barrel would silently miss them. `DataHead/parent.ts`, the Help engine and several other helpers also expose direct-import APIs.

## Complete component family map

Paths below are relative to `resources/js/components/`. Each row covers the implementation files named, that family's `index.ts` barrel where present, and the listed tests/support. `Modal` and `Wizard` implement their components directly in `index.tsx`.

### Foundations, fields and feedback

| Family and implementation files | Rendering exports | Other exports | Dependencies and required gallery/behavior states |
|---|---|---|---|
| `Glyph/Glyph.tsx` | `Glyph` | `GlyphProps` | CSS glyph system, role names and generated icon assets. Decorative semantics; valid role icons and unknown/missing handling. Existing `Glyph.test.tsx`. |
| `Button/Button.tsx` | `Button` | `ButtonProps` | Glyph; Inertia Link; `lib/navigation.inertiaHref`. Standard, pin, move, tab, reveal, text, menu, bulk, icon, choice, navigation variants; emphasis/intent/size; icon-only name and tooltip; disabled, busy spinner/label, toggle and submit semantics; internal page, download, reload, explicit target and external links. Existing `Button.test.tsx`. |
| `AppLink/AppLink.tsx` | `AppLink` | `AppLinkOptions`, `AppLinkProps` | Inertia and `inertiaHref`. Same-origin navigation, anchors, query links, download/reload, explicit targets, external schemes. `AppLink.test.tsx` also covers link opt-outs in Button, Callout, Stat, Tabs, HelpTip and toolbar links. |
| `Avatar/Avatar.tsx` | `Avatar` | `AvatarProps` | `lib/format.initials/tone`; `Avatar.css`. Image pending/loaded/error and fallback initials, explicit initials/tone, round/square, sm/md/lg. Decorative image in a separately named record. Existing `Avatar.test.tsx`. |
| `Badge/Badge.tsx` | `Badge` | `BadgeProps` | Token/class styling only. With/without tone, long label. Existing `Badge.test.tsx`. |
| `Status/Status.tsx` | `Status` | `StatusProps` | `lib/format.statusTone/sentence`. Inferred and explicit label/tone, success/warning/danger equivalents. Existing `Status.test.tsx`. |
| `Field/Field.tsx`; `Field/PasswordField.tsx` | `Field`, `PasswordField` | `FieldProps`, `PasswordFieldProps` | Glyph, Button, i18n. Labeled/help/optional/required/invalid, disabled and native attributes, compact editable-cell mode, prefix glyph/label help, controlled and default values. Password reveal/hide, pressed state, correct error/help IDs. `Field.test.tsx` exists; no colocated PasswordField-specific test file. |
| `Select/Select.tsx` | `Select` | `SelectOption`, `SelectProps` | Native select and i18n. Empty/default/selected, groups, compact, help/error, optional, disabled. Existing `Select.test.tsx`; compact error semantics need explicit coverage because compact rendering differs from the full field. |
| `Textarea/Textarea.tsx` | `Textarea` | `TextareaProps` | Native textarea, i18n. Full and compact; optional/help/error; multiline/wrapping, disabled, controlled/defaultValue. Existing `Textarea.test.tsx`. |
| `Checkbox/Checkbox.tsx` | `Checkbox` | `CheckboxProps` | Native choice semantics. Checked/unchecked, disabled, hint, group, native change. Existing `Checkbox.test.tsx`. |
| `ChoiceInput/ChoiceInput.tsx` | `ChoiceInput`, `SwitchRow` | `SwitchRowProps` | Low-level checkbox/radio; caller-owned wrapping labels in current source. Switch label/hint/error and checked state; native radios. Existing `ChoiceInput.test.tsx`. Low-level caller styling is kit/plugin-internal only under the approved ownership rule. |
| `DateTimeField/DateTimeField.tsx` | `DateTimeField` | `DateTimeFieldProps` | Field wrapper. Native date, datetime-local and time; ISO values; help/error and disabled; browser picker behavior under both themes. No own test file, but date mode is covered in `FileInput.test.tsx`. |
| `FileInput/FileInput.tsx` | `FileInput` | `FileInputProps` | Glyph and i18n; native file input, DataTransfer on drop. Full field and button variant, no/chosen/multiple files, drag enter/leave/drop, disabled, error/help, names announced. Existing `FileInput.test.tsx` includes axe for a file-input fixture, plus DateTimeField/EmptyState/Stepper checks. |
| `SearchField/SearchField.tsx`; `debounce.ts`; `timing.ts` | `SearchField` | `SearchFieldVariant`, `SearchFieldProps`, `DebouncedCallback`, `useDebouncedCallback`, `useDebouncedValue`, `SEARCH_DEBOUNCE_MS`, `SEARCH_MIN_LENGTH` | Glyph, i18n, React. Toolbar/field/bare, clear/empty, busy, errors/help, controlled updates and echoed server query; live versus explicit submit, 400ms default debounce, minimum-length threshold, IME, `/` shortcut, focus after clear, cleanup. Existing `SearchField.test.tsx`. |
| `SearchPicker/SearchPicker.tsx`; `sources.ts`; `useSearchRequest.ts` | `SearchPicker`, `RecordPicker`, `ManagedChoice` | `SearchPickerMessages`, `SearchPage`, `PagedSearchSource`, `SearchPickerProps`, `ManagedOption`, `SearchSource`, `SearchRequestOptions`, `SearchRequest`, `useSearchRequest`, `jsonSource`, `localSource`, `pagedJsonSource`, `usePagedJsonSource` | SearchField, Button, Glyph, i18n, abortable fetch. Single/multiple/check-options, chips/remove, disabled options, local browse, paged browse/load more, bounded local window, empty/loading/failure/retry, stale response cancellation, source changes, IME, arrows/Home/End/Enter/Escape/Backspace. Existing `SearchPicker.test.tsx`. |
| `LanguageSwitch/LanguageSwitch.tsx` | `LanguageSwitch` | `nativeName` | Inertia page, i18n locale list, generated server-route lookup. Single-language or missing-owner hidden state; multilingual names; native POST carries CSRF and return path. Existing `LanguageSwitch.test.tsx`. Requires a host adapter, not a hard-coded module route in the kit. |
| `RegionalFields/RegionalFields.tsx` | `RegionalFields` | `RegionalValues`, `timeZones` | Select, LanguageSwitch, i18n, Intl timezone data. Locale/timezone/date/time/number preferences, explicit UTC, browser fallback, example labels, invalid/errors cleared. Existing `RegionalFields.test.tsx`. |
| `Callout/Callout.tsx` | `Callout`, `FormFeedback`, `InlineFeedback`, `AuthFeedback` | `CalloutTone`, `CalloutVariant`, `CalloutItem`, `CalloutAction`, `CalloutProps` | Glyph, AppLink, i18n. Six tones; soft/outline/banner/compact; title or text-only; rich semantic message; icon-free/custom glyph; item list; one/two actions; dismiss and focus; status/alert role. Form, inline field and auth feedback have distinct semantic wrappers and must appear in gallery. Existing `Callout.test.tsx`. |
| `EmptyState/EmptyState.tsx` | `EmptyState` | `EmptyStateProps` | Button, Glyph, HelpLink/article parsing, Inertia, icon URL resolver, i18n. Full and compact; one recovery action; authorized contextual Help versus normal help link; icon/body; empty state outside DataTable's column grid. Existing `EmptyState.test.tsx`, extra coverage in FileInput tests. |
| `OneTimeSecret/OneTimeSecret.tsx` | `OneTimeSecret` | `OneTimeSecretProps` | Button, Callout, i18n, clipboard. Named account and shown-once advice; copy success announcement, clipboard denial/manual-copy guidance, long secret wrapping. Existing `OneTimeSecret.test.tsx` includes axe. Use synthetic secret fixtures only. |
| `Skeleton/Skeleton.tsx` | `Skeleton` | `SkeletonWidth`, `SkeletonProps` | Shared classes/tokens. Default and explicit row widths, decorative versus named loading status, reduced-motion treatment. Existing `Skeleton.test.tsx`. |
| `Progress/Progress.tsx` | `Progress` | Inline props | Native progress; clamped 0–100 and external accessible label. Existing `Progress.test.tsx`. |
| `Toaster/Toaster.tsx` | `Toaster` | `ToastTone`, `ToastOptions`, `ToastItem`, `toast`, `dismissToast`, `installToastHistory`, `resetToasts` | Glyph, i18n, Inertia page props, motion duration helper. Success/info/warning/danger; description; stack/overflow; entering/leaving; hover/focus/page-visibility pause; swipe cancel/dismiss; close/Escape; validation and notice deduplication across remount, history and fresh submissions. Three existing test files: `Toaster.test.tsx`, `.feedback.test.tsx`, `.notice.test.tsx`. Inline style output is a Phase 2 adaptation requirement. |

### Content, navigation and data composition

| Family and implementation files | Rendering exports | Other exports | Dependencies and required gallery/behavior states |
|---|---|---|---|
| `Breadcrumbs/Breadcrumbs.tsx` | `Breadcrumbs` | `BreadcrumbsProps` | Inertia, i18n, generated Crumb type. Empty, single current root, multiple links/current page, long text. Existing `Breadcrumbs.test.tsx`. |
| `DataHead/DataHead.tsx`; `parent.ts`; `PageHeader/index.ts` | `DataHead`, alias `PageHeader` | `DataHeadProps`, alias `PageHeaderProps`; direct helper/context `pageParent`, `PageParentContext` | Button, Glyph, HelpTip, i18n, generated Crumb. Default/home/auth/record/preview; kicker/title/description; mark/context/facts; actions, collapsed help, explicit/inherited authorized parent; no duplicate back action; retained heading IDs. Existing `DataHead.test.tsx`. Gallery documents the alias, not a second independent implementation. |
| `Panel/Panel.tsx` | `Panel`, `PanelHeader`, `PanelText`, `PanelForm`, `RecordPanel` | `PanelProps`, `PanelHeaderProps` | Glyph. Standard/rail/status/inset/preview/role/content/menu surfaces; native section/article/div/aside; H2/H3/focusable title; description/actions; copy/subtitle/rail-note; native form; named record section. Existing `Panel.test.tsx`. |
| `FormLayout/FormLayout.tsx` | `FormStack`, `FormRow`, `FormActions` | Inline/native props | Shared rhythm; wrapping controls/hint; start/end actions; native form ownership and external submit. No colocated test file. |
| `DescriptionList/DescriptionList.tsx` | `DescriptionList` | `DescriptionItem`, `DescriptionListProps` | i18n. Standard/facts/stacked/record/collection; missing-value message, data attributes, long terms and values. Existing `DescriptionList.test.tsx`. |
| `RecordCell/RecordCell.tsx` | `RecordCellTitle`, `RecordMeta` | Inline props | Primary/subordinate record text; inline/block and live status semantics. No colocated test file. |
| `RecordList/RecordList.tsx` | `RecordList`, `RecordListItem` | `RecordListProps`, `RecordListItemProps` | Native ordered/unordered list and stable keys; plain/collection/rail/launcher/results; empty content, stateful reordering and row attributes. Existing `RecordList.test.tsx`. |
| `Stat/Stat.tsx` | `Stat`, `StatGroup` | `StatProps`, `StatGroupProps` | AppLink, icon URL resolver. List and tile groups; value/hint/role icon; linked/plain/download cases. Stat must be demonstrated inside its semantic list. Existing `Stat.test.tsx`. |
| `Tabs/Tabs.tsx` | `Tabs` | `TabItem`, `TabsProps` | AppLink, i18n. This is page navigation, not an ARIA in-page tab widget: current-page semantics, counts including zero, long labels, query/external links, custom accessible group name. Existing `Tabs.test.tsx`. |
| `DataTable/DataTable.tsx` | `DataTable` | `DataTableColumn`, `DataTableSort`, `DataTableLazy`, `DataTableProps` | Glyph, Inertia, i18n, navigation, `lib/table` imperative engine and `tablePreferences`. Standard/plain, sort, empty recovery, controlled/uncontrolled row selection and select-all/indeterminate, nonselectable rows, bulk form linkage, row menu, lazy data, numeric alignment, density, column visibility/order/resize/persistence/reset, storage failure; RTL horizontal overflow, keyboard reveal, sticky phone actions and scrollbar cues. Existing `DataTable.test.tsx` includes seven legacy-table parity cases and component/overflow cases. |
| `DataTable/EditableDataTable.tsx` | `EditableDataTable` | `EditableColumn`, `EditableRowGroup` (props interface is currently private) | Matrix/editor variants, fixed semantic columns, row/column groups, absolute row indices/count, inline errors/controls, row state, keyboard scroll and external label. Existing `EditableDataTable.test.tsx`. |
| `DataTable/StaticDataTable.tsx` | `StaticDataTable` | `StaticColumn`, `StaticFooterCell` (props interface is currently private) | Native table, caption visible/hidden, row headers, spanning headers/body/footer, column groups, conditional cells, screen-reader chart fallback, calendar/timeline-style fixed cells. Existing `StaticDataTable.test.tsx`. |
| `DataToolbar/DataToolbar.tsx` | `DataToolbar` | `ToolbarColumn`, `ToolbarLink`, `DataToolbarProps`, `exportViewURL` | SearchField, Glyph, HelpTip, AppLink, navigation/forms and Inertia. Search GET with hidden filters, adjacent action, IME, summary, column/density menus, export current visible columns, normal/download links, caller submit override, busy state and menu closure after query. Existing `DataToolbar.test.tsx`. |
| `DataToolbar/OptionMenu.tsx`; `FilterMenu.tsx`; `FilterChips.tsx`; `ToolbarGroup.tsx` | `OptionMenu`, `FilterMenu`, `FilterChips`, `ToolbarGroup`, `ToolbarForm`, `ToolbarSummary` | `OptionMenuItem`, `OptionMenuGroup`, `OptionMenuProps`, `FilterChipItem`, `FilterChipsProps` | Glyph, Button, i18n, Inertia. Native details disclosure, start/end placement, icon/text trigger, active/count, native radio options and external form ownership, Apply/Clear, chips removal; nav/section/div strip and status summary. `FilterMenu.test.tsx` exists; other pieces are covered through parent/integration behavior or need dedicated fixtures. |
| `DataToolbar/RegisterFilters.tsx` (direct imports only) | `RegisterFilters`, `RegisterChips` | `registerSort`, `registerHidden` | Generated `RegisterView`/`Pager`, SearchField, Glyph, FilterChips. Text, choice and date-range filter controls; current sort/query; active chips; preserve hidden/per-page values and reset page; empty/no-column view. No colocated test file. These are adapters for the legacy register description, not substitutes for Phase 3 neutral schema renderers. |
| `BulkBar/BulkBar.tsx` | `BulkBar`, `BulkActionMenu` | `BulkBarProps` | Glyph, i18n, Inertia, navigation/form field extraction. Hidden at zero, selected count/clear, all/partial checkbox, native/external form ownership, CSRF/return/selected IDs in action, native disclosure menu. Existing `BulkBar.test.tsx`. |
| `Pagination/Pagination.tsx` | `Pagination` | `PageItem`, `PageSizeOption`, `PaginationProps`, `pageWindow`, `numericPager`, `pageTarget` | Inertia, tablePreferences, localized message counts, `pagerVisit` context/partial reload adapter, Glyph. Numbered bounded windows, jump, first/last/gap/current, cursor without total including empty, page-size persistence/reset, filters/repeated params, load-more/manual fallback/loading/error, independent named landmarks, localized numbers. Existing `Pagination.test.tsx`. |
| `PreviewWorkspace/PreviewWorkspace.tsx` | `PreviewWorkspace` | Inline props | Panel. Self-contained brand/token specimen with sidebar links and content, not a second live workspace. No colocated test file. Useful as a canonical-token gallery fixture; full branding-editor workspace remains later plugin work. |
| `HierarchyChart/HierarchyChart.tsx`; `model.ts` | `HierarchyChart`, `HierarchyCard` | `HierarchyChartProps`, `HierarchyCardProps`, barrel `HierarchyNode`; direct-only `HierarchyForest`, `buildHierarchy` | Avatar, Button, Glyph, Select, Inertia, i18n; `HierarchyChart.css`. Empty/multiple roots/missing parents/duplicate IDs/cycles/deep trees, native disclosure, branch selection, expand/collapse, zoom 50/75/100/125/150, bounded Ctrl-wheel on desktop, native phone browser zoom, blank-canvas pointer pan, keyboard scroll, root/card anchoring, accessible card metadata. Existing `HierarchyChart.test.tsx` and `model.test.ts`. |

### Overlays, flows, custom fields and Help

| Family and implementation files | Rendering exports | Other exports | Dependencies and required gallery/behavior states |
|---|---|---|---|
| `ConfirmDialog/ConfirmDialog.tsx` | `ConfirmDialog`, `ConfirmProvider` | `ConfirmOptions`, `ConfirmFn`, `ConfirmDialogProps`, `useConfirm` | Native dialog, i18n, promise provider. Accept/cancel/Escape, semantic label/description, intents, successive requests and queued native close. Existing `ConfirmDialog.test.tsx`. Current fixed DOM IDs mean the gallery must not mount duplicate live confirmation dialogs in one document; extraction should provide a documented ownership rule or unique IDs. |
| `Modal/index.tsx`; `modal.css` | `Modal` | `ModalProps` | Native `showModal`, portal, Button, i18n. Medium/large/wide; title/description/footer, open/closed, busy cannot dismiss, heading focus and opener restoration. Existing `Modal.test.tsx`; real-browser tests must establish actual native focus/inert behavior. |
| `Drawer/Drawer.tsx`; `DrawerSection.tsx` | `Drawer`, `DrawerSection`, `DrawerSectionHeader`, `DrawerActions`, `DrawerFieldset` | `DrawerProps` | Portal, router, `partialReload.withFeedback`, Glyph, Avatar, Status, i18n. Small/medium/large, title/subtitle/status/avatar, close URL/partial props, footer/sections/actions/fieldset; backdrop/Escape, focus trap and opener restoration, first-invalid focus, preserved editing across renders, stacked drawers and only-top focus ownership; body global open state lasts until last drawer closes. Existing `Drawer.test.tsx`. |
| `HelpTip/HelpTip.tsx` | `HelpTip` | `HelpTipProps` | Native details, AppLink/HelpLink, i18n, CSSOM rule positioning. Text/rich semantic content, start/end, learn-more/download/reload and authorized Help, long scrollable panel, viewport clipping, concurrent disclosures, resize/scroll and close cleanup. `HelpTip.test.tsx` and `.geometry.test.tsx`; real CSS selector availability is a build dependency. |
| `Stepper/Stepper.tsx` | `Stepper` | `Step`, `StepperProps` | i18n; ordered done/current/todo, optional completed marker, phone current-step summary, current-step announcement. Existing `Stepper.test.tsx` includes axe. |
| `Wizard/index.tsx`; `wizard.css` | `Wizard` | `WizardStep`, `WizardProps` | Stepper, Button. First/middle/last step, busy/validation prevented advance, Back, finish action; retain mounted draft/file controls; focus new heading; Next must not morph into submit during the same click. Existing `Wizard.test.tsx`. This is the existing controlled composition, not the future generic page-schema wizard renderer. |
| `CustomFields/FieldEditor.tsx`; `FormRenderer.tsx`; `types.ts`; `visibility.ts` | `FieldEditor`, `FormRenderer` | `FieldEditorProps`, `FormRendererProps`, `emptyForm`, `keyFromLabel`, `fieldErrorMessage`, `visibleKeys`, `evaluateGroup`; `FieldType`, `fieldTypes`, `Operator`, `Condition`, `ConditionGroup`, `Choice`, `FieldDefinition`, `SectionDefinition`, `FormDefinition`, `FieldValues`, `FieldErrors`, `Audience`, `formVersion` | Field, Select, Textarea, Checkbox, Button, i18n. Existing seven types text/email/phone/number/date/choice/yesno; long text becomes textarea; sections and field ordering, condition groups, required/help/errors, optional/public/restricted/sensitive flags, server-filtered audience, add/reorder/remove, valid stable keys. `CustomFields.test.tsx` covers both components, visibility and axe. Reconcile these legacy domain shapes behind kit APIs; they are not the new neutral Go UI DTO contract. |
| `Help/HelpProvider.tsx` | `HelpProvider` | `HelpWrite`, `ActiveGuide`, `WELCOME_KEY`, `WelcomeScope`, `WelcomeState`, `welcomeStatus`, `welcomeStamp`, `HelpContextValue`, `useHelp` | Server route lookup, CSRF, generated Help view DTOs, Toaster, overlays, React flushSync and navigation events. Lazy reads, scope changes cancel/suppress stale work, caches invalidated across navigation, authorized context, progress write/retry/session rules, reduced motion. `HelpProvider.test.tsx` and broad `Help.test.tsx`. Host transport and authorization remain outside presentational primitives. |
| `Help/HelpPanel.tsx`; `HelpSearch.tsx`; `HelpFeedback.tsx` | `HelpPanel`, `HelpSearch`, `HelpFeedback` | Inline/context APIs | Drawer, SearchField/request hook, EmptyState, Callout, Button, Skeleton, Checklist, Article, provider; server routes/HelpSearchView/i18n. Checklist/search/article tabs, unavailable/loading/error/retry, F1, IME and explicit repeat search, article cancellation and focus return, boolean feedback save/error/retry. HelpSearch and HelpFeedback are direct exports, omitted from Help barrel. Broad `Help.test.tsx` and `HelpContext.test.tsx`. |
| `Help/ChecklistCard.tsx`; `WelcomeDialog.tsx` | `ChecklistCard`, `HelpProgressError`, `HelpUnavailable`, `WelcomeDialog`, `WelcomeChip` | Inline/context APIs | Provider, Button, Callout, EmptyState, Glyph, Skeleton, app brand, routes and i18n. Home/panel checklist, missing Help owner and real Help-centre fallback, task hidden/completed/pending, welcome once per sign-in, remind/never/start-setup, failure stays open, storage unavailable, chip completion counts; focus trap/Escape/backdrop. `WelcomeDialog.test.tsx` plus shared Help suites. ProgressError/Unavailable are direct exports only. |
| `Help/CoachMark.tsx`; `engine.ts` | `CoachMark` | `anchorFor`, `safeStartPath`, `matchesPath`, `GuideAction`, `actionComplete`, `GuideActionWait`, `CoachRect`, `CoachPosition`, `positionCoach` | Provider, Button, progress error, first-party stylesheet CSSOM geometry and SVG mask; trusted action correlation. Floating/inline/phone/tall-form, missing targets, reserve flow space, target form and external Save reachable, Next blocked until successful intended action, pause/exit/skip/retry, navigation suspension/recovery, reduced motion, synchronous cleanup. `CoachMark.test.tsx`, `engine.test.ts`, Help integration suites. Engine exports are direct imports, not Help barrel exports. |
| `Help/HelpLink.tsx`; `HelpArticleContent.tsx` | `HelpLink`, `HelpArticleContent` | `HELP_CENTRE_HREF`, `helpArticleHref`, direct-only `helpArticleKey` | Help provider, route lookup, Glyph, i18n, Inertia; DOMParser for a bounded safe Markdown subset. Authorized-only/revoked/missing-provider fallback, normal links, heading/fragment ID scoping, omit duplicate source title, safe URL schemes, no raw HTML injection. `HelpArticleContent.test.tsx`, `HelpContext.test.tsx`. |

## Dependency boundaries to extract deliberately

The production React components import only React, React DOM and Inertia as external packages. They are not currently a shadcn or Tailwind package. The application stub declares React `^19.2.0`, Inertia `^3.3.1`, React DOM `^19.2.0`, with Vite, TypeScript, Vitest, Testing Library, jsdom, axe and Playwright test tooling (`stubs/package.json`). These are source-declared ranges, not a claim about currently published latest versions or an installed lockfile. Phase 2 must choose and lock the actual supported versions while retaining the approved major lines.

The main extraction risks are implicit host dependencies:

1. **Navigation and forms:** Inertia Link/router, `lib/navigation`, `partialReload`, `pagerVisit`, CSRF, generated route lookup. Put host navigation/form adapters behind kit-owned APIs; do not import the application or a business module back into the kit.
2. **Identity and tenant scope:** table preferences, Help caches/progress, navigation/Toaster history and layouts use account/session/tenant context. Keep scoped state and cancellation behavior. The Phase 1 `UINavigationHistory`/`UITransport` adapter boundary is relevant to the shell: one accepted-navigation history tracker per tab, add `X-Gorazana-UI-History-Scope` only to server-backed navigation, and accept scope only after an authoritative decoded navigation commits. Do not update accepted scope from async reads or discarded responses.
3. **Localization and server data:** `@core/lib/i18n`, `lib/app`, generated Crumb/Pager/Register/Help/shared page types. The kit must receive these through documented services/concrete types; retain accessible names and formatted counts. A static English-only gallery would conceal important current behavior.
4. **Imperative DOM engines:** DataTable depends on `lib/table.ts`, table preferences and global `data-*` selectors. Help and shell rely on body/document attributes and native event listeners. Merely copying TSX drops behavior unless these dependencies are ported or replaced deliberately.
5. **Assets and tokens:** glyph/role icons, `iconUrl`, avatar tones, global `.ui-*` styles, font and motion tokens are part of the current look. Four colocated CSS files are only a small part of total component styling; copying them alone cannot preserve appearance.
6. **Arbitrary composition in current APIs:** className, native props, ReactNode, render callbacks, cell props, DOM data attributes and caller-styled ChoiceInput are available throughout the existing code. These can remain private kit implementation/plugin composition capabilities as needed; they must not become module-schema escape hatches. The owner-approved Go schema/typed DTO boundary is stricter than this legacy React surface.

## CSP and styling risks requiring explicit acceptance cases

This is a source risk inventory, not a claim that a browser test has already failed. An element-style write and an observed CSP violation are different observations. The phase-zero acceptance proof explicitly requires no `[style]` attributes and no injected `<style>` elements, in addition to no CSP violation reports; preserve all of those checks.

| Surface | Observed source behavior | Phase 2 requirement |
|---|---|---|
| RowMenu | JSX `style={{ top, left }}` on its body portal; literal fallback sizes/gutters. | Replace/adapt geometry through kit-owned, policy-compliant positioning. Open near every viewport edge, scroll/resize, close offscreen; check DOM and CSP after interaction. |
| Toaster | JSX `--i/--y/--s` inline styles; swipe writes element `--x` and opacity directly. | Token-derived stack/animation geometry, no inline-style output; test entering/overflow/expanded/swipe/resume/reduced-motion states. |
| DataTable | Aliased `shellRef.current?.style` writes scrollbar and pinned-column CSS variables. `lib/table.ts` writes `<col>` widths and table width/table-layout. | Include column resize, keyboard resize, stored preferences, density/visibility, overflow and phone pinned actions under strict CSP and DOM style checks. A simple mounted table would miss the main risks. |
| Dock | `useDockPosition` uses element.style custom properties despite a comment calling it CSSOM. | Preserve movement, fold/resize persistence and clamp behavior using policy-compliant kit geometry. Verify moved/restored states, not only the resting dock. |
| HelpTip | Inserts rules into an existing first-party sheet after finding exact selector `.ui-helptip-panel`; cleans rules on close/unmount. | Compiled output must retain/find the owned rule; confirm zero injected style elements, scoped concurrent instance geometry, no stale rule accumulation, production loading order. |
| CoachMark | Mutates the existing `.ui-help-coach-geometry` stylesheet rule; SVG mask and geometry variables; reads spacing token. | Preserve canonical tokens, one owned active coach, mask behavior, inline fallback and cleanup across navigation. Verify compiled selector availability and no style injection. |
| Stock Radix/shadcn internals | The approved phase-zero historical proof records a strict-CSP failure for the stock Radix modal stack. | Adapt each used primitive independently. Do not infer compliance from shadcn provenance, unit tests, or native-dialog success of another component. |
| Native/prop-spreading APIs | Button/fields/panels/lists and static/editable cells can spread caller DOM props, including style in legacy types. | Kit public/schema contracts must uphold owner ownership; no module styles or raw-HTML escape hatches. Audit the actual consumed API boundary, not just handwritten JSX style literals. |
| Global CSS ownership | Canonical `resources/brand/styles/source/tokens.source.json`, generated brand styles and component classes supply most appearance. | Generate/compile Tailwind over the canonical source. Do not introduce a second palette, typography scale, spacing scale or module stylesheet dependency. The gallery should prove light/dark and compact/dense/responsive behavior. |

## Gallery contract and test plan

### Coverage ledger

Keep a checked-in inventory entry for every rendering export and alias. Each entry should name source parity, kit export, gallery fixture URL/anchor, required interaction states, viewport/theme coverage, accessibility/CSP test IDs, and any deliberately internal wrapper/provider relationship. A CI inventory assertion should compare that ledger to the expected reviewed export list. Avoid relying on a screenshot of a small sample gallery to prove “every component.”

Every visual fixture needs **desktop-light, desktop-dark, phone-light and phone-dark** coverage. Existing application browser conventions use desktop 1366×900 and phone 390×844 (`stubs/playwright.config.ts`); retain those as useful comparable baselines unless the kit test harness documents a reason to change. Also exercise keyboard-only operation, focused/hovered/disabled/busy/error/empty states where supported, long localized labels, narrow content and reduced motion. Theme controls themselves belong to the gallery shell, not module CSS.

Use separate fixture documents or controllable live examples for overlays. Simultaneously mounting all dialogs, fixed toasts, drawers and coaches creates invalid landmarks/focus ownership and fixed-ID collisions; the gallery can list every entry while a fixture opens the selected active example. Layouts should have complete populated fixtures rather than unexplained blank wrappers. Providers must be exercised through their consumers and host adapters.

### Existing versus missing verification

The 68 adjacent test files are **source coverage to preserve**, not new passing results. The component suite has substantial behavior coverage for tables, search, Help, drawers, pagination, toast history and native forms. It also relies on jsdom and mocked geometry/native dialog behavior, which cannot prove actual production CSS, browser focus/inert behavior, color contrast, responsive layout or CSP.

Within component tests, explicit axe calls were found in `CustomFields`, `Stepper`, `Help`, `OneTimeSecret` and `FileInput`. The Help panel call disables color contrast. The existing shared application browser audit also has a restricted severity/contrast configuration, detailed in the layout report. Therefore “existing axe tests exist” is not equivalent to “every Phase 2 kit primitive passed axe.”

No colocated test files exist for FormLayout, PreviewWorkspace, RecordCell, the direct RegisterFilters adapters, or PasswordField. PageHeader is covered as a DataHead alias; DateTimeField's date mode is tested in the FileInput suite. Subcomponents in shared files often have only parent coverage. These are targeted coverage gaps, not a recommendation to duplicate trivial markup assertions indiscriminately.

Recommended Phase 2 gates:

| Gate | Required evidence |
|---|---|
| Build and package boundary | Clean install, locked dependencies, TypeScript/export build, compiled CSS; no unresolved `@core`/module aliases; consuming fixture can import kit APIs/assets. |
| Current-look parity | Representative source-derived baseline and migrated gallery screenshots in the four combinations; check typography, tokens, density, icons, shell geometry, overlays and table overflow. |
| Full component inventory | Every one of the 106 rendering exports has an explicit kit mapping and fixture/behavior coverage; PageHeader alias documented; no silent Help/RegisterFilters omission. |
| Unit/interaction parity | Port meaningful existing tests, fix host seams, verify fields/forms/selection/navigation/focus, cancellation, scoped state and cleanup. |
| Axe | Real rendered fixtures and opened interaction states in both themes and viewports; report actual rules/severities/skips. Resolve contrast at canonical token/component owner rather than disabling it to obtain green. |
| Strict CSP | Production-built assets with the production policy; collect securitypolicyviolation and console errors, fail unsafe style/script injection; explicitly assert no style attributes or injected style elements after dynamic interaction and cleanup. |
| Keyboard/assistive semantics | Native labels, landmark names, roles, visible focus, dialog/drawer return focus, no hidden/collapsed focus targets, table/choice/combobox operation and announcements. |
| Responsive and reduced motion | Phone overflow only where intended (tables/canvases), no clipped form actions, layout navigation reachable, browser zoom retained, motion preference respected. |
| Scope and navigation adapter | Identity/tenant change cancels stale reads and clears scoped UI state; accepted-navigation hint follows Phase 1 rules; host-provided routes and permissions cannot be invented by kit fixtures. |
| Review stop | Commit/push kit branch/repo work with SHAs and exact results; report remaining failures honestly; no module conversion or later-phase renderer rollout. |

## Suggested implementation grouping once the owner repository exists

1. **Package and styling foundation:** kit-owned API conventions, React/Inertia adapter seams, canonical token ingestion, Tailwind compile/export, font/glyph assets, gallery shell, production CSP harness and coverage ledger. Keep the current look fixed.
2. **Primitive fields and feedback:** Glyph, Button/AppLink, Avatar/Badge/Status, native fields/choices/date/file, Callout/Skeleton/Progress, form/content surfaces. Establish primitive CSP and axe patterns before importing a large modal/dropdown stack.
3. **Navigation and data components:** header/breadcrumbs/tabs, search/pickers, toolbars/filters, table variants, row/bulk actions, pagination, record/stat/hierarchy compositions. Port preference and navigation dependencies deliberately.
4. **Overlays and composed flows:** native Confirm/Modal/Drawer, HelpTip, Toaster, Stepper/Wizard, CustomFields. Test stacking, form ownership and dynamic geometry against the production policy.
5. **Layouts/shell and Help:** extract all layout exports plus shell hooks/helpers; adapters for authorized routes, locale, app metadata, tenancy, identity and Help APIs. Preserve public/auth/workspace visual families, navigation lifecycle, dock/sidebar/topbar and Help states.
6. **Completion review:** coverage ledger against all source exports/files, four gallery variants, behavior/axe/CSP gates, package consumption and final SHAs. Stop at Phase 2 without converting Defender, Tenancy or any other package.

The full special-workspace plugins and neutral page renderers remain later phases. The existing `HierarchyChart`, `PreviewWorkspace`, `FieldEditor`, `Wizard`, `Drawer` and Help components are nevertheless part of Phase 2 because they already live in the explicitly requested shared component tree.

## Verification status for this preparation

- Source inventory and export/import/test indexes: complete for the inspected baseline.
- Core component/layout edits: none.
- New kit implementation, gallery, package build, axe, strict CSP and visual comparisons: not run, not claimed green.
- Remote repository creation, Core merge/tag and CI: outside this read-only child task; handled by the parent task.
- Source-reading method: `rg`, file reads and focused excerpts, with separate parallel inspection of all layouts/tokens. Approximately 35 shell read/search commands plus skill/document reads; no semantic source parser or product execution used.

The layout/token appendix below contains the detailed shell and canonical style map.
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
