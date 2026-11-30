# Supplementary static review

The project-specific acceptance gates are the strict TypeScript/package build,
unit behavior suites, independent inventory comparison, packed consumer, and
production-browser CSP/axe/interaction matrix. The generic premium UI static
auditor was also run in strict mode. It is a heuristic review aid, not an
alternative to those gates.

After recording the existing native select/date ownership and canonical map,
the generic auditor reported **107 flags and zero unresolved ownership items**.
Its strict command therefore exits nonzero; this report does not describe that
command as passing. No source files or browser rules were excluded to make the
number disappear.

| Flags | Disposition |
| --- | --- |
| 75 in test fixtures | Tests intentionally create minimal native controls, forms and textareas to isolate component behavior. These are not shipped product flows. |
| 12 “actionless button” flags | The parser lowercases JSX component names and cannot follow forwarded props or delegated table events. The kit Button calls here use real hrefs or forwarded action props. Native table move/resize/reset controls are owned by the table engine and exercised by unit/browser interaction tests. The private button primitive forwards the caller's native handlers and type. |
| 13 missing `noValidate` flags | Existing composition wrappers preserve host form attributes. Native command/search forms retain browser semantics and server validation. Turning native validation off universally would change the approved contract; host applications may explicitly request `noValidate`. |
| 7 textarea resize flags | Four are gallery uses of the shared Textarea component; the other three use the canonical field recipe/private primitive. The existing canonical stylesheet permits vertical resizing. A universal `resize-none` rule would change the approved behavior. |

Reviewed action sites are DataHead, DataTable, DataToolbar, EmptyState, Help
ChecklistCard/CoachMark/HelpSearch and the private controls adapter. Their
handlers, real destinations or delegated engine ownership were inspected.
`UX-CONTRACT.md` records the established form and textarea decisions.

`designmd lint DESIGN.md` completed with **zero errors**. Its five orphaned-color
warnings reflect a Model B documentation mirror: runtime components reference
the generated canonical CSS variables rather than frontmatter component token
definitions. The canonical source hash and Tailwind variable mappings are
verified separately by `npm run tokens:check`.
