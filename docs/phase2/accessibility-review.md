# Phase 2: manual accessibility review of axe incompletes

Review date: 30 November 2026. Browser: Chromium 158.0.8127.0. The samples use the production gallery, compiled kit CSS, canonical tokens, and the enforcing production CSP. Desktop is 1366 × 900; phone is 390 × 844; both light and dark themes are covered.

## Review result and scope

The complete browser run preceding this review passed **356/356 tests**, with **500 axe scans and no reported violations**. Its incomplete report nevertheless contains **150 state/rule records**: 118 for contrast, 16 for label/name matching, 12 for popup ID references, and four for required listbox children. An incomplete is a request for human evaluation, not a pass.

This review found actionable problems in that otherwise green run. They were corrected and rechecked against a fresh production build: **24 correction scans, zero axe violations, and zero probe errors**. Every remaining category has a measured or semantic disposition; no axe rule was disabled or excluded to obtain these results. The review found no unresolved blocker within the observed incomplete categories.

| Finding | Evidence and disposition | Status |
|---|---|---|
| Empty CommandPalette application listbox after a record-only query | Settled query `Nora` left an exposed `#palette-results` listbox with no options while the separate records list contained two options. The implementation now omits empty lists and keeps combobox relationships consistent. Focused Palette/Workspace tests pass 36/36; fresh browser checks pass for record-only and settled-empty responses in all four appearances. | Corrected and verified |
| Dark active-filter count and current-page number | The meaningful numbers `1` and `3` previously used `#111827` on `#0b705e`: **2.9511523606570935:1**, below 4.5:1. The two selectors now use canonical `--ui-on-brand` white, producing **6.011115264860201:1** in both themes. These numbers were not treated as decorative symbols. | Corrected and verified |
| Button gallery specimen overlaps its metadata | The `reveal` variant escaped its intended containing block and visibly covered the viewport label. The fixture now uses the relative password-field container and a working reveal/hide action. The metadata is unobstructed and measures **7.242510935504382:1** light / **12.682401976283487:1** dark in both viewports. | Corrected and verified |
| EditableDataTable group/header associations | A body group heading used column-group scope, and automatic associations did not reliably connect the Status column. The kit now uses row-group scope and explicit, unique column/group/row header references. All four browser appearances have zero table violations **and zero table incompletes**. | Corrected and verified |
| PublicLayout footer covered by the gallery return link | The earlier fixed gallery return control obscured the brand footer. It is now an offscreen, focus-revealed navigation link at the top. The rebuilt captures show unobstructed footer text with the ratios below. | Corrected and verified |
| Gradient/pseudo-element and native-overlay text | Actual composited backgrounds were measured in both themes and viewports. Readable text in the sampled surfaces passes its applicable threshold. Temporary popup occlusion is distinguished from text displayed inside the popup. | Manually evaluated |
| Decorative avatar initials | The shared gradient has one measured painted-glyph minimum of **4.487835799819591:1** in TopBar. This is not rounded into a 4.5 pass. The specific initials are decorative duplicates of an adjacent full identity label; the limited exception is documented below. | Applicable decorative-text exception |
| HelpTip symbolic `?` and popup `aria-controls` | The rendered accessible names, disclosure state, target IDs, menu roles, and focus were checked directly. | Manually evaluated |

The final complete browser matrix is a separate gate on the corrected source snapshot. This manual report records the observed causes and correction evidence; it does not replace that complete-run gate.

## Evidence and measurement method

The original complete-run reports are `test-results/browser-results-matrix-final.json` and `test-results/axe-incomplete-matrix-final.json`. A durable copy of the 150 incomplete records reviewed here is [preserved with the manual evidence](evidence/manual-accessibility/incomplete-before-corrections.json), so a later complete-run report can replace those test-run files without changing this review baseline. Neither an incomplete report nor a zero-violation total means that all incompletes were passes. Durable manual evidence is committed with this review:

- [Primary measurements](evidence/manual-accessibility/measurements.json): 20 scans, 16 relationship checks, and original/background image pairs for WorkspaceLayout, PublicLayout, TopBar and account content.
- [Supplemental measurements](evidence/manual-accessibility/supplemental/measurements.json): 44 scans covering record headers, BulkBar, Drawer, Modal, ConfirmDialog, WelcomeDialog, HelpPanel, HelpTip, Panel, CommandPalette and Stepper.
- [Remaining short-text and overlap measurements](evidence/manual-accessibility/remaining-text/measurements.json): 20 scans covering toolbar counts/chips, current page numbers, Button specimen metadata, and closed Panel subtitles. This file preserves the pre-correction failures, rather than erasing them.
- [Fresh-build correction measurements](evidence/manual-accessibility/corrections/measurements.json): 24 scans, generated at 2026-11-30T14:29:22.525Z, verifying both contrast corrections, the contained reveal/hide action, and Palette record-only/empty result semantics in all four appearances. Empty record results use an explicitly empty synthetic API response; the production kit DOM and compiled CSS are unchanged by the probe.

Each capture waits for fonts and finite animations to settle. The JSON records computed foreground, font size/weight, inherited opacity, direct-text rectangles, background-bearing ancestors, relevant token values, hit testing, and image hashes. Background images are measured by temporarily removing only text paint through a rule in the existing first-party external stylesheet. The rule and measurement attributes are removed after capture. Gradients, pseudo-elements, surfaces and compositing remain in place. This creates a reproducible background image without introducing inline style attributes or a new style element.

Contrast uses WCAG relative luminance: linearize sRGB channels at 0.04045, calculate `L = 0.2126R + 0.7152G + 0.0722B`, then `(Llighter + 0.05) / (Ldarker + 0.05)`. The foreground is the computed author color, not an antialiased screenshot edge. `minimum` is the conservative minimum over the inset direct-text rectangles, which may include blank space. `paintedMinimum` restricts sampling to pixels where the original and background-only images differ. The original images also make genuine occlusion visible; an overlaid element's paint must not be mistaken for the text's intended background.

Normal text requires 4.5:1; large text requires 3:1. Thresholds are not rounded. Where uncertain, the tables use the stricter normal-text threshold. Text that is purely decorative or not visible to anyone is outside the contrast requirement, but hiding text from the accessibility tree alone does not make it decorative. These criteria follow [WCAG 2.2, Understanding Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

## Contrast on gradients and composited surfaces

Numbers below are conservative rectangle minima, to four decimal places for readability. The JSON retains the unrounded values. Every normal-text ratio in these tables is above 4.5:1. Decorative avatars are considered separately.

### WorkspaceLayout

The light workspace combines the canonical `--ui-home-wash-1` (`#d6eeec`) and `--ui-home-wash-2` (`#e3e9fb`) radial washes over `--ui-canvas` (`#eceff3`). Its ink is `#0f172a` and muted text is `#475569`. Dark uses transparent washes, ink `#f1f5f9`, and muted text `#cbd5e1`.

| Text | Desktop light | Phone light | Desktop dark | Phone dark |
|---|---:|---:|---:|---:|
| Page title, “People and teams” | 15.7705 | 15.3889 | 17.1879 | 17.1879 |
| Page description | 6.8139 | 6.5646 | 12.6824 | 12.6824 |
| Lowest statistic-label ratio | 16.2147 | 15.8027 | 17.1879 | 17.1879 |
| Lowest statistic-value ratio | 16.3173 | 15.7922 | 17.1879 | 17.1879 |

The 30px title and 24px statistic values also exceed the normal-text requirement. The single-character statistic `4` conveys a count; its short length is not an exception. Its measured ratio passes.

### PublicLayout

The brand panel uses `#134e4a → #042f2e` in light and `#162038 → #0b1226` in dark, with a radial pseudo-element wash from the canonical brand-art color. Foreground tokens are brand-panel ink `#f1f5f9`, highlight `#6ee3c5`, and muted `#99f6e4`/`#a3b0c2`.

| Text | Desktop light | Phone light | Desktop dark | Phone dark |
|---|---:|---:|---:|---:|
| Wordmark | 8.9031 | 8.6410 | 14.9143 | 13.7689 |
| Eyebrow | 6.4254 | 5.6396 | 10.4022 | 8.6903 |
| “Your work.” | 8.1553 | 7.4841 | 12.9639 | 11.1944 |
| “One place.” | 5.5610 | 5.4787 | 8.6743 | 8.0757 |
| Story copy | 6.6942 | Hidden by responsive layout | 5.9412 | Hidden by responsive layout |
| Footer brand | 9.5386 | Hidden by responsive layout | 7.6731 | Hidden by responsive layout |
| Footer tagline | 9.1659 | Hidden by responsive layout | 7.1572 | Hidden by responsive layout |
| Back arrow | 7.5777 | 7.5777 | 11.9483 | 11.9483 |

The 20px/600 phone headline was evaluated at 4.5:1. The wordmark passes without relying on a logo exception. The back arrow duplicates the adjacent “Back to home” function and also passes the measured text threshold. The latest [desktop light capture](evidence/manual-accessibility/desktop-light-public-layout-mounted.png) confirms the footer is no longer covered by the gallery return link.

### Shared headers, popups and dialogs

These are minima across the selected visible text in each recipe. The record-header result includes its decorative avatar; its meaningful text has higher contrast. The source selectors and each individual result are in the supplemental JSON.

| Recipe / selected content | Desktop light | Phone light | Desktop dark | Phone dark |
|---|---:|---:|---:|---:|
| DataHead record hero: kicker, name, motto, status, action and facts | 4.6036 | 4.6036 | 4.6036 | 4.6036 |
| BulkBar: count and action labels | 16.0267 | 16.1688 | 12.0125 | 12.1528 |
| Drawer header: title and description | 7.4107 | 7.3168 | 11.3621 | 11.0662 |
| Modal: heading and description | 7.5777 | 7.5777 | 11.9483 | 11.9483 |
| ConfirmDialog: heading and message | 7.5777 | 7.5777 | 11.9483 | 11.9483 |
| WelcomeDialog: heading and introduction | 12.1316 | 12.0037 | 17.0388 | 16.7578 |
| HelpPanel: header and task descriptions | 17.5634 | 17.4901 | 15.6630 | 15.5405 |
| HelpTip: open guidance paragraphs | 17.8525 | 17.8525 | 16.1930 | 16.1930 |
| Panel: open disclosure-menu paragraph | 7.5777 | 7.5777 | 11.9483 | 11.9483 |
| CommandPalette: keyboard arrow hints | 7.5777 | 7.5777 | 11.9483 | 11.9483 |
| Stepper: completed-step marker | 6.4924 | Responsive marker hidden | 9.9324 | Responsive marker hidden |

The phone Modal and WelcomeDialog screenshots were also inspected: their text is visible within the active native dialog, while the page behind it is visually dimmed/blurred. Native-dialog background isolation, repeated Tab/Shift+Tab, nested drawers and draft preservation are separate automated behavior gates; the contrast disposition does not substitute for those tests.

### Meaningful short numbers and temporary occlusion

The toolbar count and current-page number are meaningful text, despite axe classifying them as too short for an automatic decision. Their original dark pair failed at **2.9511523606570935:1**. `.ui-toolbar-count` and `.ui-pager-link[aria-current]` now use `--ui-on-brand` (`#ffffff`) on the unchanged `--ui-brand` (`#0b705e`), producing **6.011115264860201:1** in both themes. The current page-number control is hidden by the phone pagination presentation; the active-filter count remains visible on phone and passes the same corrected pair. No canonical palette value changed.

Other baseline measurements establish that closed Panel subtitles use 7.5777:1 in light and 11.9483:1 in dark. Filter chips use 5.3298:1 / 7.9603:1; “Filtered by” uses 7.5777:1 / 11.9483:1. On phone, the open filter popover physically covers part of the chips beneath it. Those covered pixels are not a valid sample of the chips' normal text/background pair. Closing the popover restores the measured unobstructed content. The same distinction applies to a Panel subtitle behind its open disclosure, a HelpTip's underlying detailed-guidance paragraph, and the parent Drawer field behind its action menu or a child drawer. Content *inside* the active overlay is evaluated above.

The Button specimen was different: its escaped `reveal` variant was present even without an opened popup and overlapped the metadata. This was corrected as a fixture defect, not waived as temporary occlusion. The real reveal button now uses the `.ui-auth-password` containing block, changes the synthetic field from password to text, updates its pressed state and Show/Hide name, and never intersects the header in any appearance. Header text measures **7.242510935504382:1** light and **12.682401976283487:1** dark, both before and after reveal.

## Decorative initials: limited exception, exact measurement

The canonical Avatar recipe in `src/styles/components.css` is a 145-degree gradient from `--ui-palette-primary-600` (`#0b8c74`) to `--ui-palette-primary-800` (`#0d594c`), with foreground `--ui-palette-secondary-100` (`#d1faee`). `Avatar.tsx` marks the span `aria-hidden="true"`; an image uses empty alternative text. The variants in this report share that recipe even where their `data-tone` metadata differs.

TopBar's `NS` initials have a minimum painted-glyph background of RGB `(12, 125, 104)`, producing **4.487835799819591:1** in all four appearances. This is below 4.5. Workspace's corresponding avatar samples a slightly different portion of the gradient: its conservative rectangle minimum is 4.4291, while its actual painted-glyph minimum is **4.543006565066949:1**. Those numbers must not be interchanged or rounded into a blanket pass.

The exception is applied only to the inspected decorative duplicates: TopBar has the adjacent full organization name; account content has “Nora Patel”; HierarchyCard has the full `.ui-hierarchy-name`; DataHead has the full record title; and every Avatar gallery example has its full visible identity label. The final phone-expanded hierarchy nodes `NP` and `EB` use the same component and adjacent names as the desktop samples. The initials add visual identity decoration rather than unique information, so the incidental/pure-decoration provision of [SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) applies to these samples. `aria-hidden` supports the intended redundancy but is not sufficient by itself to justify the exception.

No avatar token was darkened to disguise the result. A consumer that makes initials the sole identity label cannot use this disposition; it must provide an appropriate visible identity and accessible name, and reevaluate meaningful text contrast.

## Names and relationships

### HelpTip symbolic label

In every appearance, TenantSwitcher's summary renders `?` with `aria-label="Help: Switch Organisation"`. Chromium's accessibility tree exposes a focusable, non-ignored `DisclosureTriangle` named **Help: Switch Organisation**, with its expanded state. Opening it reveals “Switch Organisation” and the explanation of separate workspace sign-in. The shared HelpTip implementation also supplies the names for Member access and Before you continue.

The visible question mark is a help symbol, not a human-language label that should force the accessible name to be “question mark”. Naming its function follows the [symbolic-text guidance for WCAG 2.2 SC 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html). The visible “Help” tooltip is included in the name. This conclusion does not excuse a mismatch between an actual visible word label and its accessible name.

### RowMenu controls and focus

The 12 direct checks cover RowMenu, DataTable row actions, and a menu inside native Drawer, each in four appearances. When open, `aria-controls` resolves to **exactly one existing element**, that element has `role="menu"`, it is visible, and focus is inside it. The nonmodal menus are portaled into `main`; the drawer menu stays inside the modal dialog. Escape closes the menu, sets `aria-expanded="false"`, removes the now-inapplicable controls reference, and restores focus to the trigger.

The installed axe 4.14 implementation of `ariaValidAttrValueEvaluate` deliberately returns a manual-review result for `aria-haspopup` plus `aria-controls` (`controlsWithinPopup`). It does not establish that these particular IDs are missing. The rendered relationship checks resolve the actual uncertainty. Keyboard arrows, Home/End, ArrowUp opening, Tab dismissal and Escape precedence are also covered by the browser suite.

### Empty CommandPalette listbox

The measured failing state had zero application options, two record options, controls pointing correctly at `palette-record-results`, and an active descendant pointing at an existing record option. The defect was the *additional exposed empty application listbox*. [WAI-ARIA 1.2 §5.2.6](https://www.w3.org/TR/wai-aria-1.2/#mustContain) requires the relevant owned children; its temporary loading exception uses `aria-busy` and does not justify a settled empty listbox.

The correction omits empty application/record lists. Record-only results keep `aria-expanded="true"` and reference the populated list; a settled query with no results renders no listbox and sets `aria-expanded="false"` without stale controls or active-descendant references. Focused regressions cover both states and were observed failing before the correction. The fresh production probe verified both states in all four appearances, with no `aria-required-children` incomplete remaining in those scans. Record-only results expose one listbox with two options and an existing active option; the empty-response state exposes none and retains a readable empty-state message.

### EditableDataTable associations

The earlier body group row incorrectly declared `scope="colgroup"`. A `<tbody>` is a row group; see [W3C WAI's irregular-table guidance](https://www.w3.org/WAI/tutorials/tables/irregular/). Changing scope alone did not resolve the ambiguous Status association, so the final correction combines `scope="rowgroup"` with explicit IDs and `headers` references.

Each data cell identifies its column, its group when present, and its row headers. A row-header cell identifies its own column and group without circular references. A table-private React ID prefix prevents duplicate IDs when identical tables are mounted together. The focused regression renders two tables, checks uniqueness and same-table `th` targets, and checks exact associations such as Status / Operations / Nora. All three EditableDataTable tests and TypeScript pass. The production check in all four appearances reports zero violations and zero incompletes; the subsequent complete 500-scan run confirms that `th-has-data-cells` is gone.

## Coverage of every final incomplete fixture class

This map groups identical recipes and repeated states; it does not imply that repeated occurrences were silently ignored.

| Fixture class in the complete-run incomplete report | Disposition |
|---|---|
| `workspace-layout` | Measured title, description, statistics and account content; decorative organization avatar discussed separately. |
| `public-layout` | Measured brand gradients, pseudo-element wash, responsive text and symbolic Back arrow; actual gallery-link occlusion corrected. |
| `avatar`, `account-menu`, `top-bar`, `hierarchy-chart` (mounted, zoomed, empty and phone-expanded) | Shared Avatar gradient and redundant visible names; limited decorative exception with exact 4.4878 ratio disclosed. |
| `data-head` | Measured record hero text over its pseudo-element art; decorative avatar separated from meaningful content. Shared HelpTip name verified. |
| `bulk-bar` | Measured composited selection surface and action labels. |
| `drawer`, `help-panel`, `help-provider` | Measured shared header recipe and visible task text; native/popup occlusion distinguished from foreground content. Drawer menu ID reference verified. |
| `modal`, `confirm-dialog`, `welcome-dialog` | Measured active native-dialog text and inspected phone captures. |
| `panel`, `help-tip` | Measured foreground popup paragraphs and unobstructed baseline text; underlying temporary occlusion identified. HelpTip symbolic names verified. |
| `button` | Actual escaped-position fixture overlap corrected; metadata contrast and working reveal/hide state verified in all four appearances. |
| `data-toolbar` | Normal chip text passes; covered phone chips are temporarily behind the open filter popover. The meaningful dark count now passes with canonical on-brand foreground. |
| `pagination` | The meaningful dark current-page number now passes with canonical on-brand foreground. Phone uses a different responsive presentation. |
| `command-palette` | Keyboard arrow text passes; exposed empty listbox corrected and record-only/empty-state semantics verified in all four appearances. |
| `stepper` | Completed markers measured; phone uses its responsive current-step presentation. |
| `tenant-switcher` | Functional Help disclosure name and expanded state verified in the accessibility tree. |
| `row-menu`, `data-table` | Existing unique menu IDs, role, visibility, focus and closed-state cleanup verified in four appearances. |

EditableDataTable is documented above even though its former incomplete is absent from the final list. The earlier generic-label-on-gallery-container issue is also absent after the gallery semantics correction; no waiver was applied.

## Limits

This is a disposition of the observed Phase 2 axe incompletes and their concrete causes. It is not a claim of complete WCAG conformance, a substitute for assistive-technology user testing, or a promise for arbitrary consumer content, custom themes, images, font substitutions, zoom settings or every browser engine. Measurements apply to the recorded compiled CSS, canonical themes and viewports. Other WCAG criteria were not independently audited by this manual contrast/name/relationship review; the separate kit and browser suites report their own acceptance scope.
