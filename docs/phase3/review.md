# Phase 3 UI review

The described renderers reuse the owners in [the kit behavior contract](../../UX-CONTRACT.md). The accepted [design and token ownership](../../DESIGN.md) remains the same as Phase 2. Described forms use the shared fields and validation feedback, lists use the shared search, data table and selection components, and drawers and confirmations use the kit overlays. Core and the installed app own route resolution, authorization, validation and mutation outcomes.

## Static audit

Frontend Design Premium 1.4.0 ran `audit_project.py . --mode strict --output docs/phase3/static-audit.json` on renderer source at `7e86e82a0e1792a77e8ca43f9f9e47ae6e458c7c`. The [raw report](static-audit.json) records exit status **1**, **111** heuristic flags and **zero** unresolved ownership items. The accepted [Phase 2 static review](../phase2/static-review.md) classified **107** flags, including **75** in test fixtures. The four additional findings were in the new renderer sources.

| Location | Review |
| --- | --- |
| `src/renderers/DescribedPage.tsx:36` | The scanner reads the lazy `<Form />` component as a literal HTML form. `FormRenderer` supplies `noValidate` on the actual described form and renders server field errors through the shared controls. |
| `src/renderers/ListRenderer.tsx:159` | Saving a view uses the established native command-form behavior, with a required name, an 80-character limit, and pending submission protection. Server validation owns the write. |
| `src/renderers/fields.tsx:177` and `:213` | Multiline text and document fields use the shared `Textarea` owner with the approved vertical resize recipe. |

No new blocker was identified in the static findings. The existing choices for native select and date controls, form validation ownership, and textarea resizing are documented in the behavior contract. The strict scanner's nonzero result is retained as review evidence.

## Behavior and accessibility evidence

- Checkpoint [`24c415a`](https://github.com/gorazana/ui-react/commit/24c415a) preserves exact decimal strings in columns and moves chart labels to readable HTML. Checkpoint [`b30f4e3`](https://github.com/gorazana/ui-react/commit/b30f4e3) honors the optional list search binding and setup placement, and discards confirmation and guarded navigation when their underlying authorized response changes. The regression exercises a revoked bulk selection and replacement targets alongside a valid confirmation.
- Seven [workspace checkpoints](workspace-plugins.md) cover scheduling, timetable, task board, CMS, document, report and branding. They exercise typed previews, selection, named controls and replacement data. Branding uses a named group for its role samples.
- The [browser proof method](renderer-proof-method.md) covers the production build in light and dark at phone and desktop sizes, with axe and enforced strict CSP. The local 72-case pass applies to its tested worktree. Hosted evidence is reported against the final published SHA.

The manual phone review sampled the composited background behind text at 390 CSS pixels. The chart labels are 14 px. These are the lowest readings for the inspected labels and headings, in contrast ratios.

| Sample | Light | Dark |
| --- | ---: | ---: |
| Chart labels | 17.85:1 | 16.19:1 |
| Detail title | 14.40:1 | 13.17:1 |
| Detail status label | 16.67:1 | 13.59:1 |
| Detail status badge | 6.49:1 | 9.93:1 |
| Detail edit link | 6.01:1 | 6.01:1 |
| Drawer headings | 17.25:1 | 15.00:1 |
| Drawer field error | 6.47:1 | 9.35:1 |

The ten inspected phone captures kept the document at 390 px. The 1,229 px list and related table content scrolled horizontally in 306 px regions. The contrast readings and screenshots address the sampled detail and drawer text where axe still reported incomplete checks. Raw evidence is emitted in `test-results/renderers/manual-review/contrast.json` with the related computed-style records and screenshots. Manual screen-reader coverage and full WCAG conformance remain outside this evidence.
