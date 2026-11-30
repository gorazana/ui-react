# Gorazana kit behavior contract

The authoritative owner decisions and component census are in `docs/phase2`.
The host owns routes, policies, authentication, tenant isolation and data mutations.
The kit owns rendering, layout, accessibility, focus and scoped presentation state.

## Canonical UI map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Table Selection | DataTable/BulkBar | Existing controlled selection and authorized rows | page, bulk | unit + production browser |
| Select/Listbox | Select/SearchPicker | Native Select; authored async search picker | native, record, managed choice | keyboard + unit + browser |
| Date | DateTimeField | Native browser picker accepted by the existing design | date, datetime-local, time | unit + browser |
| Form | Field/PasswordField/Textarea/FormFeedback | Controlled values, named errors, existing labels | full, compact | unit + axe + browser |
| Scrollbar | Canonical foundation stylesheet | Canonical scrollbar tokens | document, bounded table | browser computed styles |
| Toast | Toaster | One scoped queue, deduplication, pause and dismissal | success, info, warning, danger | unit + browser |
| CRUD | Host routes and kit action controls | Host business policy and response contract | route navigation, command | synthetic host integration |

## State and navigation

Use native links for downloads/external navigation and Inertia for same-origin
page visits. Optional server roles are replaced on authoritative navigation;
missing roles hide the corresponding optional behavior. Server controls express
authorization; the kit cannot grant it. Identity, tenant and session changes
invalidate pending reads and scoped shell state. Late responses cannot restore
previous account/tenant content.

## Controls and forms

The existing native Select/date ownership and 400 ms IME-safe search debounce
remain authoritative. Every field has a label and linked help/error text. Empty,
busy, disabled and error states retain their geometry and names. Confidential
values are masked by default, never placed in URLs, and cleared at scope changes.
The host owns validation and successful mutation destinations.

Form composition wrappers preserve the host's native validation attributes;
they do not silently turn browser constraint validation off. Command/search
forms keep their existing semantics. Native textarea resizing remains vertical,
as defined by the canonical `.ui-textarea` recipe. These established decisions
take precedence over generic static-audit defaults that request `noValidate`
on every form or `resize-none` on every textarea.

## Overlays and feedback

Modal dialogs provide a name, appropriate initial focus, Escape/cancel semantics,
background isolation and focus restoration. Confirmation requires kit context;
missing context must not fall through to browser confirm. Toasts supplement
durable inline feedback and pause while focused/hovered. Native dialog behavior
is checked in real Chromium rather than inferred from jsdom mocks.

## Accessibility and responsive behavior

Target WCAG 2.2 AA with actual axe checks, including contrast, semantic names and
keyboard behavior. Test both themes and phone/desktop. Help links, errors and
status are not conveyed by color alone. Preserve reduced motion, forced colors,
IME input, long labels and table overflow. Full layouts render in isolated fixture
documents so their landmarks and global state remain representative.

## Ownership boundary

React composition APIs are kit/plugin authoring parts. Application modules use
the neutral description contract and cannot supply JSX, HTML, class names, styles
or token overrides. A missing field/column/filter/action/workspace type requires
a registered kit plugin built from these parts. No business package is converted
in this phase.
