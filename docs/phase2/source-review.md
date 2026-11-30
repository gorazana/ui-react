# Phase 2 source review

The review compared the kit with the approved Core source and independently
checked the original inventory, package boundary, canonical styling, scoped
state, browser harness and reproducible CI configuration. The final contrast
and fixture corrections are documented in the manual accessibility review.

## Completeness and provenance

All 211 original component/layout source mappings are unique and present. Their
recorded SHA-256 values match the original Core files. The independent rendering
baseline names 106 exports and the PageHeader alias; every name is represented
in the public package and a real gallery fixture.

All 13 canonical brand/style files, 67 icon-directory files and 12 identity-
directory files match the approved Core source byte for byte. Of the 46 original
style files, 43 remain byte-identical. The three reviewed differences are:

| File | Reason for the change |
| --- | --- |
| `src/styles/data.css` | Keep the first sticky column's resize handle reachable on phones; use the canonical on-brand foreground for meaningful filter/page numbers. |
| `src/styles/workspace.css` | Preserve selected-result appearance after moving option semantics onto the actual Palette links. |
| `src/styles/components.css` | Contain the existing tablet-width branding specimen inside a named, keyboard-scrollable viewport on phones. |

Additional kit-owned styles provide the Tailwind adapter, native WelcomeDialog
reset and external-stylesheet geometry sentinel. No token values, palette,
typography or spacing scales were redesigned. The shadcn adapters remain private
implementation parts with a pinned source revision and retained MIT notice.

## Scope and asynchronous state

The independent review found a real notification lifetime defect: module-global
queue state and notice-ID memory survived an accepted account/tenant/session
change. The correction uses the existing shell scope interpretation, excludes
old cards and live-announcement text from the first committed render, then clears
the old queue and feedback bookkeeping before paint. Reused notice IDs in a new
scope remain displayable. Same-scope remounts retain normal queue lifetime and
deduplication, including intentional notifications queued before first mount.

Regressions cover actor, tenant, realm and session transitions, first-commit DOM
observation, both live regions, reused notice objects and StrictMode/sequential
mount behavior. The originally failing cases were observed before the fix.
Inbox, Palette and Help likewise bind asynchronous reads to their accepted scope
and reject obsolete completions. Browser identity values never become server
authorization; real routes, policies, CSRF and mutation validation remain host
responsibilities.

## Accessibility and visual follow-up

The review and production tests corrected real control-label, keyboard, focus,
menu-landmark, concealed-toast, Palette option and table-header defects. Manual
evaluation of axe's incomplete results found and corrected empty listbox
semantics, two meaningful dark-theme numeric labels and two gallery positioning
mistakes. Those results, exact measurements and limited decorative exceptions
are in [the accessibility review](accessibility-review.md).

Final screenshot inspection also identified eleven gallery references to
unsupported icon names. They now use existing canonical roles. A browser guard
checks the actual resolved mask and canonical asset digest for every rendered
glyph, and a deliberate unsupported-role regression proves that blank glyphs
cannot silently pass.

## Package and verification boundary

The export map exposes the built package, CSS, brand assets and locales. Public
declarations resolve without an application source checkout. The isolated
packed-consumer gate compiles at ES2020 with strict checking and renders native
controls on the server. The production browser harness retains all axe rules
and severities, checks the exact Core CSP, observes transient style injection,
and fails unexpected browser/resource errors.

CI pins direct tool versions, the lockfile and action revisions. It needs no
private Core checkout: the source/token snapshot is committed and verified.
Publication uses a checked parent commit and a non-forced branch update. The
source-review conclusion is that no additional blocking, high or medium issue
remains in the reviewed Phase 2 scope. Automated and manual acceptance evidence
remain separately reported, with their actual limits.
