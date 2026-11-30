# Production browser acceptance

These tests consume `docs/phase2/coverage.json` and fail if the built gallery's
catalog differs from that reviewed ledger. Every fixture runs in four projects:
desktop 1366×900 and phone 390×844, each in light and dark.

Run the acceptance gate:

```sh
npm run test:browser
```

Playwright builds the gallery, then starts `scripts/serve-gallery.mjs` on loopback. It checks the exact
Core production CSP response header. The server and browser must share the
same execution environment. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` can select an
existing Chromium binary; otherwise the installed Playwright browser is used.

Each mounted fixture and declared interaction is checked for uncaught errors,
unexpected HTTP/console errors, CSP events, present and transient inline styles,
page overflow, and all default axe rules, including contrast. No severity filter
or axe rule suppression is applied. Axe's incomplete results are preserved in
the JSON attachment for review; automated checks do not replace human usability
review. The only expected HTTP failure is the documented synthetic
`gallery.fail` Help-progress POST returning 503 in its own failure specimen.

Every rendered glyph must resolve a known canonical role, a nonempty glyph URL,
and the same actual painted mask. The resolved asset digest must match the
canonical generated asset. A deliberate unsupported-role regression proves
that a blank icon cannot pass this guard.

Toolbar counts and the current pagination number additionally receive explicit
computed-color contrast checks against 4.5:1 on their actual solid surfaces.
This covers the short numeric text that axe can leave for manual review.

Every declared interaction has an explicit observable postcondition. Actions
start from a fresh specimen; prerequisite controls are declared in the ledger.
The behavior suite additionally checks keyboard focus and modal isolation,
stacked drawers, in-drawer menus, menu navigation, search results, pointer and
keyboard column resizing, stored geometry, toast swipe, dock behavior, French
messages, long content, and reduced motion.

The separate negative CSP probe intentionally inserts inline script and style
elements, then verifies both are blocked by enforcing browser violations and
have no effect. Normal fixtures retain their zero-violation, zero-inline-style
expectations.

The catalog test saves four representative screenshots in
`docs/phase2/evidence/`. Passing field, data-table and open-drawer specimens also
save screenshots in all four appearances. Failure screenshots, traces, axe attachments, machine
results and the HTML report live in `test-results/`. No test disables an
accessibility or CSP check to obtain a passing result.
