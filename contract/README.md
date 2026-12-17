# Day Board — executable Contract

The requirements live in [`../CONTRACT.md`](../CONTRACT.md). This directory makes them executable.

## Chosen approach: Gherkin capabilities + capability adapters

**Gherkin `.feature` files with a capability adapter seam** fits this app better than Swift-only behavior specs or
mockup-specific tests:

- The app is an iPadOS/iOS product that may be ported later. Gherkin is plain-language, platform-neutral, and has
  off-the-shelf runners on every likely platform (CucumberSwift/XCUITest or Quick-style iOS harnesses, Cucumber-JVM,
  cucumber-rs, Godog, Behave/pytest-bdd, Cucumber.js, .NET Reqnroll). The `.feature` files can be carried to a port
  unchanged.
- Requirements are written as **capabilities** (check off, close a gap, drag a lane event, complete a chore), not as
  UI or code details. That keeps the Contract valid if the native app is rewritten, redesigned, or ported.
- The mockup has no build step and no runtime dependencies. A small zero-dependency Node runner executes the same
  standard Gherkin subset now, while scenarios call a **capability adapter** rather than `engine.js` functions or
  DOM selectors directly.
- The adapter seam separates *what must be true* (features) from *how a platform exposes it* (driver). Two adapters
  ship today: `mockup-engine` drives the pure scheduling engine in Node, and `mockup-web` drives the actual rendered
  HTML mockup in headless Chrome through real controls, pointer/touch input, clipboard, and DOM observations. The
  native apps can later keep the features and implement a Swift/XCUITest adapter or native conformance report for
  the same capabilities.

## Layout

| Path | Purpose |
|---|---|
| `features/*.feature` | Shared executable Gherkin obligations. Each scenario is tagged with the Contract obligation IDs it proves (`@FLOW-6`, `@CHECK-3`, ...). `web-*.feature` files hold browser-only UI scenarios; the other files hold engine-fixture scenarios (including `day-plans.feature`). |
| `steps.js` | Core capability step definitions in Contract vocabulary. Async; every adapter call is awaited. Loads `web-steps.js`. |
| `web-steps.js` | Browser/UI capability step definitions (modes, layout, gestures, editor, chores, feedback, undo/activity). Calls only `world.adapter`. |
| `adapters/mockup.js` | Capability adapter for the pure HTML mockup scheduling engine (`../engine.js`), plus the fresh/in-progress day fixtures. |
| `adapters/mockup-web.js` | Browser capability adapter for the rendered HTML mockup. Drives the real UI in headless Chrome; never imports `engine.js` or app state for assertions. |
| `browser/chrome.js` | Zero-dependency headless Chrome + CDP helper: loopback static server, isolated temp Chrome profile, WebSocket CDP client, mouse/keyboard/touch/clipboard helpers, process/server cleanup. |
| `implementations.json` | Registry of every tracked implementation: id, role/platform/scope, feature scope, tier (`full` for browser), adapter or native report path, and published scope notes/limitations. |
| `run.js` | Zero-dependency async Gherkin runner, multi-implementation coverage reporter, feature-scope selector, and obligation-tag validator. |

## Run

```bash
node contract/run.js                      # run every registered implementation
node contract/run.js --impl mockup-engine # run one implementation (engine slice)
node contract/run.js --impl mockup-web    # run one implementation (headless browser UI)
node contract/run.js --write-coverage     # regenerate ../CONTRACT_COVERAGE.md
```

Run the engine unit regression tests and local gates too:

```bash
node tests/engine.test.js
bin/contract-check --fast                 # engine tests + fast-tier implementations only
bin/contract-check --full                 # engine tests + all implementations + coverage regeneration
```

### Browser requirements and behavior (`mockup-web`)

- **Node 22+** is required for the built-in `WebSocket` and `fetch` used by the CDP client. There are **no npm
  dependencies** to install.
- **Google Chrome or Chromium** must be installed. The helper finds it at
  `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (or another standard macOS/Linux path), or use
  `CHROME_PATH=/path/to/chrome`. Chrome is launched headless with an isolated temporary `--user-data-dir` and
  fake media-stream flags for audio capture. The browser process, temp profile, and loopback HTTP server are
  always closed at the end of a run (including on scenario failure); `MockupWebAdapter.shutdown()` is called by the
  runner after the implementation finishes.
- Each scenario opens a **fresh browser tab** on a loopback-served copy of `index.html` (so the mock starts at its
  sample Wednesday 9:52 AM seed with no cross-scenario state), closes the prototype guide with its real button, and
  closes the tab afterward. One headless Chrome instance is shared across the scenarios of a run.
- The adapter drives real UI: clicks/buttons, pointer mouse drags and resize-handle drags, synthetic touch
  long-press/swipe, keyboard text insertion, clipboard read/write (with a simulated clipboard-denied browser state
  for the selected-text fallback), and DOM/visible-state observations. The demo clock is advanced by clicking its
  ±5m buttons; the fresh-8:45 fixture used by engine scenarios is not reachable through the UI.
- `mockup-web` is marked `"tier": "full"` in `implementations.json`, so `bin/contract-check --fast` skips it for the
  commit gate (keeping that gate fast); `bin/contract-check --full` and `node contract/run.js` run it. The full
  browser suite currently takes roughly 40–50 seconds, including one real 23-second idle auto-follow wait.

## Multiple implementations and feature scopes

There is **one shared feature suite** and one Contract. An implementation is added to
[`implementations.json`](implementations.json). The runner evaluates the feature files declared in that
implementation's `features` array (default: all `.feature` files):

```json
{
  "implementations": [
    {
      "id": "mockup-engine",
      "label": "HTML mockup scheduling engine",
      "platform": "HTML/JS mockup",
      "role": "prototype",
      "scope": "scheduling engine",
      "adapter": "./adapters/mockup.js",
      "export": "MockupAdapter",
      "features": ["check-offs.feature", "day-plans.feature", "editing.feature", "homeschool-day.feature", "parent-flow.feature", "quick-offset.feature"]
    },
    {
      "id": "mockup-web",
      "label": "HTML mockup rendered UI in headless Chrome",
      "platform": "HTML/JS mockup in headless Chrome (CDP)",
      "role": "prototype",
      "scope": "browser-observable UI",
      "tier": "full",
      "adapter": "./adapters/mockup-web.js",
      "export": "MockupWebAdapter",
      "features": ["web-checkoffs-undo.feature", "web-chores.feature", "web-feedback-activity.feature", "web-layout-modes.feature", "web-offset-editor.feature", "web-phone-flow.feature"],
      "notes": ["...scope notes published in CONTRACT_COVERAGE.md..."]
    }
  ]
}
```

**Why feature scoping exists:** the shared suite has two kinds of setup. Engine scenarios use fresh 8:45 or
arbitrary-clock fixtures, retime operations, and future-date engine setup that browser controls cannot create
(the demo clock is seeded at 9:52 and moves in 5-minute clicks). Browser scenarios drive rendered controls,
gestures, clipboard, and visible state that the pure-engine adapter cannot observe. Each implementation therefore
declares the shared feature files that apply to it; every scenario still lives in `contract/features/` and is
tagged only with obligation IDs from `CONTRACT.md`. Coverage is never transferred between implementations: an
obligation earns **Pass** in an implementation's column only when all scenarios in that implementation's scope
tagged with it pass. Obligations with no in-scope scenario for that implementation show **Declared** (not failed).
The `features` scoping does not allow cherry-picking individual scenarios or changing expectations; scenarios are
never weakened to get green, and `notes` publishes known gaps honestly.

Two ways to register an implementation:

1. **Adapter module (Node bridge).** Add `"adapter": "./adapters/<id>.js"` and `"export": "AdapterClass"`. The class
   implements the capability surface used by `steps.js` / `web-steps.js`. The runner instantiates a fresh adapter
   per scenario, awaits optional `init()` before the scenario and `dispose()` after it, and awaits optional static
   `beforeAll()` / `shutdown()` around the implementation run. All step functions are async and await adapter
   results, so synchronous adapters (like `mockup-engine`) and async browser adapters work through the same seam.
   This works for JS implementations directly and for a Swift/Kotlin/etc. engine behind a thin bridge (for example
   a command-line conformance driver or platform SDK exposed to Node).
2. **Native conformance report.** A native Gherkin/XCUITest/unit-test runner executes the shared scenarios in scope
   and writes `contract/reports/<id>.json`. Add `"report": "./reports/<id>.json"` to the manifest entry. Report
   schema:

```json
{
  "implementation": "ios-engine",
  "scenarios": [
    {
      "file": "contract/features/parent-flow.feature",
      "name": "Dragging a lane event pushes its lane and flows pushed events around Everyone events and pins",
      "status": "passed"
    }
  ]
}
```

Every in-scope scenario must appear exactly once (missing, duplicate, or unknown scenario entries are rejected, so a
report cannot cherry-pick passing scenarios). Only `"passed"` counts as passing; `"failed"`/`"skipped"` count as
failing. The manifest supplies the implementation's id, role, platform, scope, feature scope, tier, and notes.

### How coverage is tracked across implementations

`CONTRACT_COVERAGE.md` reports:

- **Implementation summary table** — per implementation: role, platform, scope, in-scope scenarios passed,
  Contract status (MET/NOT MET for its executable obligations), verified obligations (passing / total obligations in
  `CONTRACT.md`), failures, declared count.
- **Cross-implementation status** — obligations passing on every implementation, plus the list of obligations whose
  status differs across implementations (for example engine-proven recurring day-plan obligations vs
  browser-proven UI obligations, and the OFFSET-4 gap).
- **Obligation matrix** — every obligation × every implementation (`✓ Pass`, `✗ Fail`, `Declared`). Status is
  computed separately per implementation from its in-scope scenarios and tags; **passing on the HTML mockup engine
  never counts for the browser UI** (and vice versa).
- **Shared executable suite coverage** — global count of obligations in `CONTRACT.md` that have at least one
  executable scenario anywhere in the shared suite, independent of implementations.
- **Implementation scope, notes, and limitations** — feature scope and published limitations from the manifest, so
  mock-only or partial fulfillment is explicit rather than implied by a Pass cell.

When the iOS engine exists, register it in `implementations.json` with its own feature scope/notes, run
`node contract/run.js --impl ios-engine --write-coverage`, and the iOS column appears beside the mockup columns.

## Contract verdict, coverage, and mock-only accuracy

- **Contract status** is met or not met per implementation: `node contract/run.js` exits non-zero if any
  implementation has a failing in-scope scenario or the suite references an unknown obligation ID.
- **Contract coverage** is published in [`../CONTRACT_COVERAGE.md`](../CONTRACT_COVERAGE.md). Obligations without
  executable in-scope proof are marked `Declared` — they are still binding, not optional.
- **Current executable slice (as of this writing):**
  - `mockup-engine` — 41 scenarios, 30 of 63 obligations: deterministic scheduling, pins, check-offs, gap ↑, late
    ↓, quick offsets, skip/add/retime, Weekdays plan inheritance, rolling seven-day day plans, source-aware
    also-update, future-dated one-off/recurring events, day-specific flow preview, and parent phone drag/resize
    flow rules.
  - `mockup-web` — 45 browser scenarios, 49 of 63 obligations: iPad/phone layout & readability structure, lane
    columns/shared events, iPad mode switch from both phone tabs and no iPad switch, now-centered timeline
    (manual scroll pause, Now button, next-block-start and 23-second idle auto-follow), lane/shared check-offs,
    gaps and expiry, shared pre-gap, late overrun lane/shared pushes, iPad Undo chip/history, parent-phone timing
    banner with Undo, quick-offset preview/toggle/cancel/apply/Undo, block editor title/pin/timing hints/skip/
    reopen/also-update-Weekdays, Add steppers/conflict/cascade, mouse drag + resize flow with bubble/live preview/
    Undo/activity, touch long-press and swipe scroll, edge auto-scroll, active/pinned/completed barriers, invalid
    drop red label/refusal toast, day-bounds refusal, Weekdays-plan drag/resize isolation, chores columns/claim/
    finish attribution/Mom-Dad conditional Done/undo/release/clear confirmations/add-edit-remove/no pushes,
    iPad feedback speakers/slide-off cancel/Inbox/playback/clipboard + fallback/status/delete undo, phone Admin
    view/persistent parent-app feedback/slide-off cancel, and More notification rules/30-day Activity log/phone
    timing Undo.
  - Shared suite total: 86 scenarios; 55 of 63 obligations have executable proof somewhere (87%).
- **Mock-only / partial fulfillment — read the notes in the report:**
  - Pass for `mockup-web` means "observed in the rendered HTML mockup in headless Chrome", not that the native
    product/cloud behavior exists. The mock has **no backend/APNs, cloud sync, accounts, or persistence across
    refresh**, and no native Single App Mode/sleep-wake hardware.
  - **Kept Declared for `mockup-web` rather than falsely marked fulfilled:** `NOTIF-1` (real APNs delivery to
    Admin and Parent — in-frame banner simulations and notification rules are tested under `CHECK-8`/`LOG-1`/
    `FB-1`, but those do not satisfy APNs push), `DATA-1` (managed-cloud sync/restart persistence), `DATA-2`
    (cloud bucket, row-level auth, on-device Speech transcription, audio removal after upload), `PRD-4` (real
    school week + iPad sleep/wake acceptance), `DEV-1`/`DEV-2`/`DEV-3` (fridge hardware/kiosk/sleep-wake), and
    `PRD-6` (native apps). `PRD-1`/`PRD-5` are account-scope/out-of-scope product obligations not testable in the
    single-tab mock. The mock phone shows only the Admin view (Dad); Parent-mode phone behavior (`FB-2`/`FB-4`:
    Mom attribution, no feedback notification or Inbox badge, Admin unread state unchanged) is a native iPhone
    compile-time build option and is declared rather than browser-exercised.
  - **Known browser UI gaps left Declared:** `OFFSET-4` (the mock's Template/Weekdays tab has no independent
    quick-offset control; quick offset is on Today with an optional "Also update recurring plan" choice that
    updates today and recurring sources together), `SCHED-7`/`SCHED-8`/`SCHED-9`/`FLOW-12` (rolling day tabs,
    inherited read-only Weekdays blocks, future one-off/recurring events, day-specific flow — proven by the engine
    slice only so far), and `EDIT-4` (the engine retime-into-pin jump is not reachable through phone timeline drags,
    which refuse drops into pins under `FLOW-4`).
  - **Simulated in the mock and labeled as such:** feedback transcripts are mock text labeled "Mock transcript";
    audio is real only when the browser permits (Chrome fake media device in tests) and stays in the tab; pushes are
    in-frame banners; the 30-day Activity log is seeded sample history plus the session; state resets on refresh.
    `DEV-4` browser proof checks structural readability (landscape width, computed font sizes, large clock), not an
    across-the-kitchen human study. `PRD-2` browser proof observes control availability in the mock's single phone/iPad
    frames, not real parent accounts/authentication.
- **Do not claim** any Declared obligation as verified until an in-scope executable scenario and appropriate
  UI/device harness exist.

## Porting recipe (same Contract on iOS, iPadOS, Android, web)

1. Keep `features/*.feature` as the source of truth; do not rewrite capability prose for a new platform. Add new
   scenarios for existing obligations in a feature file listed in the implementation's `features` scope (browser
   UI scenarios belong in `web-*.feature` and in `mockup-web`'s scope; engine scenarios apply to `mockup-engine`).
   Changing/removing existing scenarios or obligation wording must be human-directed per `AGENTS.md`;
   record the human direction in the `Contract-Approved-By` commit trailer.
2. Implement the capability operations in an adapter or native step bindings for the new platform. `mockup.js`
   shows the engine surface and `mockup-web.js` shows the UI surface (layout/mode observations, check-offs,
   gaps/late, quick offset, editor/skip/add, pointer/touch drag/resize, chores, feedback/inbox/clipboard, undo/
   activity). Browser tests must observe the real UI — do not call the scheduling engine as a shortcut for UI
   assertions.
3. Register the implementation in `implementations.json` (adapter + async lifecycle or native report, feature
   scope, tier, notes) and run it. Steps stay in Contract vocabulary and avoid toolkit details; platform-specific
   observation helpers live in the adapter, never in features.
4. Tag every scenario with obligation IDs from `CONTRACT.md` and publish coverage. New capabilities or bug fixes
   add the obligation to `CONTRACT.md` first (with human direction), then a tagged scenario (Rule 28).

## Notes on the Gherkin subset

Features use standard `Feature:`, `Scenario:`, tags, comments, and `Given`/`When`/`Then`/`And`/`But` steps. Put all
obligation tags for a scenario on one `@...` line. The bundled runner does not need tables, docstrings, outlines, or
backgrounds; it keeps `run.js` small. `steps.js` and `web-steps.js` are async; the adapter and step files are the
only platform glue. The `mockup-web` adapter uses the zero-dependency CDP helper in `browser/chrome.js`; no npm
install or build step is required.
