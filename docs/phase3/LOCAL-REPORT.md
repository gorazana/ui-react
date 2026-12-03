# Shared renderer local verification

All 72 production-browser cases passed in a single Playwright invocation with one worker, no retries, no skips and no flaky cases. Chromium 158.0.8127.0 completed the run in 206.725 seconds. The local renderer and proof suite match kit commit 7e86e82a0e1792a77e8ca43f9f9e47ae6e458c7c on a1/ui-phase3-4. Hosted exact-SHA CI is separate evidence.

## Commands

- `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/workspace/scratch/d84a17434751/release-browser-tools/runtime/chromium node_modules/.bin/playwright test --config playwright.renderers.config.ts`
- `node scripts/verify-renderer-budget.mjs`
- `node --check scripts/serve-renderers.mjs`
- TypeScript compiler API using repository tsconfig with renderer-gallery added to the include list: zero diagnostics.
- Direct HTTP smoke verified all 13 schema and response pairs with the generated decoders. A parameterized SQLite status/name lookup selected rec_999999 and a projected native CSV contained its two chosen columns.

## Browser results

Each of 13 generated renderer scenarios (six standard kinds and seven workspace plugins) ran under the exact enforced CSP and transient style/injected-style observer at 1366 × 900 or 390 × 844 in both themes. Independent real tabs exercise the same documents and workspace actions for axe 4.14.0 with its default rules and explicitly enabled WCAG 2.2 AA target-size. Deliberate inline script/style probes were blocked in every project. There are 52 mounted screenshots and 88 axe scans including drawer validation, wizard review and each workspace's second state. All 88 scans reported zero violations. Axe still reported incomplete checks. The only remaining incomplete rule was color-contrast on the record hero and validation drawer, one scan of each per project. The branding role group and chart legend were corrected and no longer have the earlier incompletes. The two phone themes received manual inspection and pixel sampling; no manual screen reader or hardware display verification was performed.

The browser drove server-backed cursor next/previous, search/clear, filters, sort, view persistence across reload, columns, both CSV paths, confirmed bulk archive, the compiled empty setup action, drawer validation and dirty guard, settings validation and persistence, wizard step validation and finish, and refresh/replacement for all seven workspace plugins. Each project's projected CSV was 132 bytes with one returned data record; the selected export returned only the same record from ten eligible matches. The initial page/row payloads, form errors and commands pass the generated strict DTO decoders.

## Initial JS and feedback

The standalone real list's eager manifest + Chromium-observed initial scripts totaled 172,355 gzip bytes in all four projects, 7,645 below budget. The entry was 66 gzip bytes and its shared mount/React/vendor/registry module was 172,289. Production build warns that the shared module exceeds Vite's default uncompressed 500 kB advisory. CSS, assets and API payloads are outside the JavaScript budget.

Four checkbox toggles followed by four search inputs per project were measured from the trusted event timestamp through the second animation frame. The UI was committed at the first frame, and zero finished server queries occurred during each of the 32 samples. The local maximum was 49.0 ms versus 100 ms. The largest first-frame delay was 22.5 ms. These are conservative frame-scheduling observations on an unthrottled local Chromium run.

| Project | Selection samples (ms) | Input samples (ms) |
| --- | --- | --- |
| desktop-light | 23.8, 24.5, 17.4, 22.2 | 25.0, 24.0, 30.8, 49.0 |
| desktop-dark | 25.4, 23.2, 35.9, 23.7 | 30.1, 27.3, 24.8, 26.3 |
| phone-light | 26.8, 26.3, 24.6, 26.0 | 26.9, 29.0, 23.1, 30.8 |
| phone-dark | 27.6, 21.0, 26.3, 25.3 | 24.7, 20.5, 22.3, 24.2 |

## SQLite and payload bounds

The serial worker used Python's sqlite3 module and SQLite 3.53.1. It materialized 1,000,000 indexed records. Every project bounded the real rendered list to the fixture's 25-row page size; the largest snapshot contained 737 DOM elements. The targeted rec_999999 and status filter used actual SQLite index range searches. Identical rows, plans, and response bytes were observed across the four projects.

| Read | Records | Response bytes | DOM elements | SQLite query plan |
| --- | ---: | ---: | ---: | --- |
| initial | 25 | 34,252 | 737 | SCAN records USING INDEX records_name |
| keyset-next | 25 | 24,551 | 737 | SEARCH records USING INDEX records_name (name>?) |
| keyset-previous | 25 | 24,520 | 737 | SCAN records USING INDEX records_name |
| sort-name-descending | 25 | 24,998 | 737 | SCAN records USING INDEX records_name |
| far-record-search | 1 | 2,463 | 237 | SEARCH records USING INDEX records_name (name>? AND name<?) |
| far-record-with-filter | 1 | 2,526 | 237 | SEARCH records USING INDEX records_status_name (status=? AND name>? AND name<?) |
| filtered-empty | 0 | 1,587 | 223 | SEARCH records USING INDEX records_status_name (status=? AND name>? AND name<?) |

The initial response includes schema and snapshot JSON. Each later body contains a complete correlated response with data, controls and errors. SQL counts and rows originate in the local database, not a formula or browser-generated array. Local fixture snapshots do not establish application database latency, real authorization, tenant isolation, concurrent writes, Goravel integration or remote-device performance.

## Earlier failing samples and diagnostic comparison

Before formatter reuse, the reviewed candidate passed 70 of 72. Desktop-light recorded a 100.9 ms input sample and phone-dark recorded a 402.6 ms selection sample. Both failures, all previous project samples, and the old report are retained at test-results/renderers/diagnostics/reviewed-first/. No budget was relaxed. The final acceptance run used the same four toggles and four inputs, no retries, trace retention on failure and the same second-frame <=100 ms threshold.

A separate Chromium CDP CPU profile compared 12 real search inputs on the two production builds. The unfixed build constructed 636 NumberFormat and 300 DateTimeFormat instances. The final build constructed 36 NumberFormat and zero DateTimeFormat instances. The bounded per-locale/family caches removed repeated formatting setup from the data cells without rounding money through a JS number. The profiled old run's maximum frame observation was 27.4 ms. The instrumented new run had one 179.1 ms first-input observation, including a 172 ms browser long task and 142.8 ms in the React discrete event dispatcher, then 11 samples at 16.3–28.1 ms. The traces support the constructor reduction. They do not establish the sole cause of the earlier isolated misses or an unconditional latency guarantee. CPU profiles include instrumentation overhead and are reported separately from the acceptance matrix.

## Phone inspection

The pre-optimization visual QA ran after the responsive legend, exact column values and named group fixes. The subsequent runtime optimization reused locale formatters. The final matrix also captured all 52 current screenshots.

The reviewer inspected both themes at 390 × 844 on form/profile, additional-information tab, table and row actions, detail and timeline, dashboard, and invalid drawer. Each document stayed 390 CSS pixels wide. The list and related table held 1,229 px inside a 306 px horizontally scrollable area. Form field labels, drawer close, focus and validation remained visible. The drawer has a title in both its own chrome and its child form; that duplication is a visible limitation. The original 6.16 px scaled chart labels were replaced with a 14 px wrapping ordered HTML legend. The readable three category names and data-table disclosure were verified visually in both themes.

Computed text colors were compared to screenshots with just the text paint suppressed, sampling the least-contrasting background pixel within its text rectangle. Light/dark minimum ratios were chart legend 17.85/16.19, record hero title 14.40/13.17, status text 16.67/13.59, badge 6.49/9.93, edit action 6.01/6.01, drawer chrome title 17.25/15.00, drawer form title 17.85/16.19, and validation message 6.47/9.35. These are scoped measurements of the rendered phone fixture, not whole-product conformance.

## Evidence paths

- Worktree: /workspace/scratch/94bde239ed1a/ui-react-phase34
- Results: test-results/renderers/results.json
- For each of desktop-light, desktop-dark, phone-light and phone-dark: test-results/renderers/{project}/million-row.json, list-initial-javascript.json, local-feedback.json, csv-export.json, axe-*.json and 13 screenshots.
- Phone manual inspection: test-results/renderers/manual-review/contrast.json, computed.json and light/dark PNGs.
- Diagnostic CPU profiles and per-event data: test-results/renderers/diagnostics/{reviewed-first,formatter-reuse}/input-profile.json and input-profile.cpuprofile.
- Static manifest check: test-results/renderers/budget-static.json.
- Method: docs/phase3/renderer-proof-method.md.
- Earlier diagnostic subdirectories may contain counterexamples from development. Results above use the final 72-case results.json and its four named project directories.

The implementation and proof are published in this repository. The compact numeric evidence is preserved under `docs/phase3/evidence`; CI artifacts retain complete browser outputs for each hosted run. Core CLI integration and authenticated installation remain separate gates.
