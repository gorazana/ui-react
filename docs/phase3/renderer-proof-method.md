# Described renderer verification

The fixture host serves the production entries from `renderer-dist` on loopback
port 4174. Visit `/?kind=branding` (or another generated fixture key) for the
gallery, `/list.html` for the standalone described list, and
`/?kind=list&empty=1` for the compiled empty-state controls. The gallery follows
the browser color scheme. Its navigation also links to explicit theme variants.

## Run

From the kit root with npm dependencies, Python 3 with SQLite, and Playwright
Chromium installed:

```sh
node_modules/.bin/playwright test --config playwright.renderers.config.ts
node scripts/verify-renderer-budget.mjs
```

The Playwright configuration builds the production gallery and starts its own
fixture server. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a compatible
system Chromium. To inspect the gallery interactively:

```sh
node_modules/.bin/vite build --config vite.renderers.config.ts
node scripts/serve-renderers.mjs
```

## Fixtures and browser gates

The server reads the checked-in Core-compiled fixture catalogue, including the
separate empty list response. The browser passes each raw schema and response
through the generated concrete decoder and the same registry, runtime and surface
used by consumers. The browser matrix uses light/dark at 1366 × 900 and 390 × 844.

Each mounted page is audited with axe (including its explicitly enabled WCAG
2.2 AA target-size rule), real viewport geometry and the Phase 2
browser guard. This guard observes CSP events and transient style elements or
attributes as well as errors. All routes carry the enforced first-party CSP.
A separate axe tab repeats the same production document and workspace interactions,
keeping audit instrumentation outside the guarded page. Evidence screenshots
preserve the original caret because Playwright's default caret hiding can leave
empty style attributes on inputs. A
separate adversarial check inserts an inline script and stylesheet, waits for
their violation events, and checks that Chromium applied neither. The axe
attachments record incomplete checks along with passes and violations.
Automated Chromium checks do not establish manual screen-reader coverage.

The synthetic adapter requests data over same-origin HTTP and forwards runtime
request correlation and abort signals. The fixture server issues session cookies
and a CSRF token, checks submitted route/selection/projection values, and returns
complete data, field errors and controls. Drawer records use the selected key.
Saved views and commands are held in server memory for a fixture session.
CSV downloads stream a SQLite result through the browser's native download
handler. The fixture demonstrates renderer/host integration; production
authentication, policy, tenant isolation, concurrent writers, and Goravel request
handling require application-level verification.

## Million-row proof and performance

The Python standard-library worker creates a local SQLite database with
1,000,000 materialized records and indexes for the allowed sort/filter paths.
The first three records retain the compiled fixture values. The remaining
records use stable synthetic names, dates, statuses and amounts. The cache
lives under `node_modules/.cache/gorazana-renderer-proof/`. Queries use
bound filter values, an allowlist of column names, and a (sort value, numeric
id) keyset cursor. The worker fetches one additional row to determine whether
there is a next page. The generated list's page size is 25. Export batches
contain at most 1,000 output rows. Search uses a name prefix, and the separate
name filter supports contains and equals.

The list test uses the rendered controls to page forward and back, change the
sort, look up record 999,999 and filter by status. It checks row and action
identity, payload and DOM bounds, then records the real SQL `EXPLAIN QUERY
PLAN` for each read. Response byte counts are decoded response body bytes and
include schema bytes on the initial document. They are separate from the
JavaScript bundle budget.

For every theme/viewport, the budget adds all statically reachable entry scripts
from the production manifest to all scripts that Chromium requested before list
interaction, deduplicates filenames and gzips their production bytes. The static
budget command can run separately. Its output identifies that it lacks network
verification. The browser test enforces the union at 180,000 gzip bytes.

Paint feedback uses actual input and checkbox events and their browser
timestamps. The first animation frame checks the updated control and dependent
UI. The second frame supplies a conservative upper bound after an intervening
paint opportunity. It is a frame scheduling measurement, not a hardware display
measurement. Every sample must complete within 100 ms with no completed query
response between the event and the measured frame. One Playwright worker keeps
the four performance runs serial. These results describe this browser, machine
and loopback workload.

## Evidence

`test-results/renderers/results.json` records every test outcome. The artifact
directory retains failure traces, screenshots and axe output. Named PNGs and
per-project JSON under `test-results/renderers/{project}/` include the list
network/manifest budget, raw paint samples, SQL plans, bounded response bytes,
record IDs, and projected CSV observations. The browser suite writes its raw
paint samples before enforcing the latency gate.

## Local phone inspection

At 390 × 844 in each theme, the reviewer inspected the form profile and
additional-information tabs, the scrollable table and row actions, record
details, a drawer with a named validation error, and the dashboard chart.
Each page's document width measured 390 CSS pixels. The list and related
table contained 1,229 pixels of content inside a 306-pixel horizontal
scroll region. The drawer showed the close control, focused invalid field
and inline error. Its chrome and child form both display the form title.

To investigate axe's contrast incompletes, a separate browser tab supplied the
computed foreground and text bounds. A second screenshot suppressed text paint
at the same coordinates while retaining the background and layout. WCAG relative
luminance was evaluated against the least-contrasting background pixel in each
text rectangle. The observed minima for the reviewed phone fixtures follow.

| Text inspected | Effective font size | Light contrast | Dark contrast |
| --- | ---: | ---: | ---: |
| Chart category labels | 14 px | 17.85:1 | 16.19:1 |
| Record hero title | 24 px | 14.40:1 | 13.17:1 |
| Record status label | 14 px | 16.67:1 | 13.59:1 |
| Record status badge | 14 px | 6.49:1 | 9.93:1 |
| Edit record action | 14 px | 6.01:1 | 6.01:1 |
| Drawer chrome title | 24 px | 17.25:1 | 15.00:1 |
| Drawer form title | 30 px | 17.85:1 | 16.19:1 |
| Drawer validation error | 13 px | 6.47:1 | 9.35:1 |

The chart labels originally scaled down to 6.16 CSS pixels on this viewport.
The reviewed output renders the three category names in a wrapping HTML legend
at 14 pixels and retains a table disclosure. The visual and contrast observations
apply to these rendered states on this browser, device scale and viewport.
