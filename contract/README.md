# Our Day — executable Contract

The requirements live in [`../CONTRACT.md`](../CONTRACT.md). This directory makes them executable.

## Chosen approach: Gherkin capabilities + a capability adapter

**Gherkin `.feature` files with a capability adapter seam** fits this app better than Swift-only behavior specs or
mockup-specific tests:

- The app is an iPadOS/iOS product that may be ported later. Gherkin is plain-language, platform-neutral, and has
  off-the-shelf runners on every likely platform (CucumberSwift/XCUITest or Quick-style iOS harnesses, Cucumber-JVM,
  cucumber-rs, Godog, Behave/pytest-bdd, Cucumber.js, .NET Reqnroll). The `.feature` files can be carried to a port
  unchanged.
- Requirements are written as **capabilities** (check off, close a gap, drag a lane event, complete a chore), not as
  UI or code details. That keeps the Contract valid if the native app is rewritten, redesigned, or ported.
- The mockup has no build step and no dependencies. A small zero-dependency runner executes the same standard
  Gherkin subset now, while the scenarios call a **capability adapter** rather than `engine.js` functions directly.
- The adapter seam separates *what must be true* (features) from *how a platform exposes it* (driver). Today the
  adapter drives the mockup's pure scheduling engine. The native apps can later keep the features and implement a
  Swift/XCUITest adapter (or another language's step definitions) for the same capabilities.

## Layout

| Path | Purpose |
|---|---|
| `features/*.feature` | Shared executable Gherkin obligations. Each scenario is tagged with the Contract obligation IDs it proves (`@FLOW-6`, `@CHECK-3`, ...). |
| `steps.js` | Step definitions in Contract vocabulary. They call only `world.adapter`. |
| `adapters/mockup.js` | Capability adapter for the current HTML mockup (`../engine.js`). Also holds the sample day fixture (fresh day vs. in-progress 9:52 seed). |
| `implementations.json` | Registry of every implementation tracked: id, role/platform/scope, and either an adapter module or a native conformance report path. |
| `run.js` | Zero-dependency Gherkin runner, multi-implementation coverage reporter, and obligation-tag validator. |

## Run

```bash
node contract/run.js                      # run every registered implementation
node contract/run.js --impl mockup-engine # run one implementation
node contract/run.js --write-coverage     # regenerate ../CONTRACT_COVERAGE.md
```

Run the existing unit regression tests too:

```bash
node tests/engine.test.js
```

## Multiple implementations (mockup engine, iOS engine, later ports)

There is **one shared feature suite** and one Contract. An implementation is added to
[`implementations.json`](implementations.json), and the runner evaluates every scenario against it:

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
      "export": "MockupAdapter"
    }
  ]
}
```

Two ways to register an implementation:

1. **Adapter module (Node bridge).** Add `"adapter": "./adapters/<id>.js"` and `"export": "AdapterClass"`. The class
   implements the capability surface used by `steps.js` (load/observe events, check off, read/close gaps, late push,
   quick offset, flow drag/resize, retime, skip, add, edit, apply-template). The runner instantiates a fresh adapter
   per scenario. This works for JS implementations directly and for a Swift/Kotlin/etc. engine behind a thin bridge
   (for example a command-line conformance driver or platform SDK exposed to Node).
2. **Native conformance report.** A native Gherkin/XCUITest/unit-test runner executes the same
   `contract/features/*.feature` scenarios and writes `contract/reports/<id>.json`. Add `"report":
   "./reports/<id>.json"` to the manifest entry. Report schema:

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

Every shared scenario must appear exactly once (missing, duplicate, or unknown scenario entries are rejected, so a
report cannot cherry-pick passing scenarios). Only `"passed"` counts as passing; `"failed"`/`"skipped"` count as
failing. The manifest supplies the implementation's id, role, platform, and scope.

### How coverage is tracked across implementations

`CONTRACT_COVERAGE.md` reports:

- **Implementation summary table** — per implementation: role, platform, scenarios passed, Contract status
  (MET/NOT MET for its executable obligations), verified obligations (passing/58), failures, declared count.
- **Obligation matrix** — every obligation × every implementation (`✓ Pass`, `✗ Fail`, `Declared`). Status is
  computed separately per implementation from the same scenarios and tags; **passing on the HTML mockup never
  counts for iOS** (and vice versa).
- **Cross-implementation status** — obligations passing on every implementation, plus the list of obligations whose
  status differs across implementations. This catches drift when an iOS reimplementation passes some rules and
  diverges on others.
- **Shared executable suite coverage** — global count of obligations in `CONTRACT.md` that have at least one
  executable scenario, independent of how many implementations currently pass them. Declared obligations are still
  binding; they simply await UI/device features.

When the iOS engine exists, register it in `implementations.json`, run `node contract/run.js --impl ios-engine
--write-coverage`, and the iOS column appears beside the mockup column. A Swift engine that only implements the
scheduling slice should start at the same engine-obligation count as the mockup; UI/hardware obligations remain
`Declared` until the shared suite gains executable scenarios for them and the iOS UI/device adapter or XCUITest
report covers them.

## Contract verdict and coverage (Rule 29)

- **Contract status** is met or not met per implementation: `node contract/run.js` exits non-zero if any
  implementation has a failing scenario or the suite references an unknown obligation ID.
- **Contract coverage** is published in [`../CONTRACT_COVERAGE.md`](../CONTRACT_COVERAGE.md): shared executable
  coverage plus per-implementation verified coverage. Obligations without executable proof are marked `Declared` —
  they are still binding, not optional.
- **Current executable slice:** the deterministic scheduling capabilities — day model, pins, check-offs, gap ↑, late
  ↓, quick offsets, skip/add/retime, Weekdays plan inheritance, rolling seven-day day plans, source-aware
  also-update, future-dated one-off/recurring events (weekly, every N weeks, nth weekday), day-specific flow
  preview, and parent phone drag/resize flow rules — against the mockup's scheduling engine (30 of 62 obligations).
- **Not yet executable:** UI layout/gestures, iPad mode toggle, chores, verbal feedback/inbox, push notifications,
  undo UI, activity log UI, sync/privacy, and kiosk/hardware sleep-wake. These are declared in `CONTRACT.md` and
  need a UI/device adapter (XCUITest on the native apps, browser driver for the mockup, or device harness for
  Single App Mode/sleep-wake) before they can earn `Pass` status. Do not claim them as verified until then.

## Porting recipe (same Contract on iOS, iPadOS, Android, web)

1. Keep `features/*.feature` as the source of truth; do not rewrite capability prose for a new platform.
2. Implement the capability operations in an adapter or native step bindings for the new platform. The current
   mockup adapter shows the domain surface used by the steps: load/observe events by owner + title, check off,
   read/close gaps, read/push late overruns, quick offset today/template, flow drag/resize, retime, skip, add, edit,
   and apply a today change to the weekday template.
3. Register the implementation in `implementations.json` (adapter or native report) and run it. Steps must stay in
   Contract vocabulary and avoid toolkit details.
4. Tag every scenario with obligation IDs from `CONTRACT.md` and publish coverage. New capabilities or bug fixes add
   the obligation to `CONTRACT.md` first, then a tagged scenario (Rule 28).

## Notes on the Gherkin subset

Features use standard `Feature:`, `Scenario:`, tags, comments, and `Given`/`When`/`Then`/`And`/`But` steps. The
bundled runner does not need tables, docstrings, outlines, or backgrounds, so it keeps `run.js` tiny; still, any
standard Cucumber-compatible runner can parse these files. The adapter and step files are the only platform glue.
