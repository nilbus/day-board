# Day Board

**A calm family schedule for the fridge — explored as a clickable HTML mockup and backed by an executable product contract.**

![Day Board mockup showing a fridge iPad timeline and parent iPhone companion](preview.png)

Day Board is a browser-based prototype of a shared family dashboard: a landscape iPad for the day's schedule and chores, paired with a parent's phone for planning, editing, and control. It runs with no build step and no dependencies, so you can open it, try the interactions, and evaluate the product model immediately.

The repository is also a self-contained template for building a contract-driven prototype of your own: a zero-build interactive mockup, a plain-language product contract, and an executable Gherkin suite that keeps behavior and requirements aligned.

## Quick start

Clone the repository and open the mockup:

```bash
git clone https://github.com/nilbus/day-board.git
cd day-board
python3 -m http.server 8765
# Open http://localhost:8765
```

You can also open `index.html` directly in a browser. There is nothing to install and no build step. Both device frames share state in the same tab, and everything resets on refresh.

The top bar lets you switch between **Both / iPad / Phone** views, move the **demo clock** in 5-minute steps, open **Try this** for a guided tour, or **Reset** the sample day.

## What to try

1. **Close an early-finish gap.** On the iPad, tap **↑ Close 8 min gap** above Locke's Language Arts block, then try **↑ Start 15 min earlier** above Family Hike.
2. **Check something off.** Tap Ed's in-progress Language Arts block. Finishing early opens a gap; advancing the demo clock past a block's planned end creates a late overrun with a **↓ Push** control.
3. **Switch the iPad to Chores.** On the phone's Today tab, change **Fridge iPad is showing** to Chores. Claim or complete chores as Locke, Ed, Mom, or Dad and watch the Done lists update.
4. **Leave verbal feedback.** Tap **Feedback** on the iPad, pick Locke, Ed, Mom, or Dad, then press and hold the mic button. Release to send; the note appears in the phone's Inbox. The phone also has a persistent **Feedback** button and is shown in the **Admin** view (Dad); the native iPhone app selects Admin or Parent mode at build time. Only Admin gets feedback pings and the Inbox unread badge.
5. **Drag and resize on the phone timeline.** Hold and drag a block to move it in 15-minute steps, or drag its bottom edge to resize it. Flexible blocks flow around barriers; pinned blocks refuse invalid drops.
6. **Edit the rolling plan.** On the Template tab, add a one-off or recurring event (weekly, every N weeks, or nth weekday) and watch inherited Weekday blocks flow around it.

## How it works

Day Board separates product intent, scheduling logic, and UI:

- **`CONTRACT.md`** describes the product as observable capabilities with stable obligation IDs such as `CHECK-2` and `FLOW-6`.
- **`contract/features/`** turns those capabilities into executable Gherkin scenarios.
- **Capability adapters** connect the shared scenarios to two implementations: the pure scheduling engine and the rendered browser UI.
- **`engine.js`** implements the schedule model: staggered kid lanes, shared events, fixed pins, gap/late rules, recurrence, and flow cascades.
- **`app.js` and `styles.css`** render and drive the iPad and phone mockups.

### Core scheduling rules

- Staggered, independent kid lanes plus shared Everyone events.
- Pinned blocks never move and cap cascades and pull-ups.
- A lane edit affects only that lane unless it reaches a shared event.
- Moving a flexible shared event shifts both following lane segments with it.
- Early completion shortens a block and opens a gap that can be closed later; late completion records an overrun and never shifts anything until **↓** is accepted.
- Weekdays form one reusable Monday–Friday plan; day-specific events layer on top and flow inherited blocks around themselves.

For the complete behavior specification, see [`CONTRACT.md`](CONTRACT.md) and [`contract/README.md`](contract/README.md).

## Testing and verification

Engine tests and the fast contract gate run with Node alone:

```bash
node tests/engine.test.js          # scheduling engine regression tests
bin/contract-check --fast          # engine tests + fast-tier contract implementations
```

The full gate also runs the rendered UI suite in headless Chrome and checks that the coverage report is current:

```bash
bin/contract-check --full          # all implementations + coverage check
node contract/run.js --write-coverage  # regenerate CONTRACT_COVERAGE.md
```

Run a single implementation while iterating:

```bash
node contract/run.js --impl mockup-engine
node contract/run.js --impl mockup-web
```

**Requirements:** Node 22+ for the contract runner and browser suite, plus Google Chrome or Chromium for `mockup-web` (set `CHROME_PATH` if needed). There are no npm packages to install.

Install the repository's git hooks once per clone:

```bash
bin/install-hooks
```

The pre-commit hook runs the fast gate. The pre-push hook runs the full gate and requires committed, up-to-date coverage.

Current published status: all 41 engine scenarios and 45 browser scenarios pass; 55 of 63 obligations have executable proof somewhere in the shared suite. Obligations marked **Declared** remain binding but are not yet automated. See [`CONTRACT_COVERAGE.md`](CONTRACT_COVERAGE.md) for the full matrix and notes.

## Project layout

| Path | Purpose |
|---|---|
| `index.html` | Demo shell, device frames, and guided tour modal |
| `styles.css` | Responsive styling for desktop, tablet, iPad, and phone layouts |
| `engine.js` | Pure scheduling engine and sample data |
| `app.js` | UI state, renderers, gestures, audio feedback, chores, and simulated pushes |
| `tests/engine.test.js` | Node regression tests for scheduling behavior |
| `CONTRACT.md` | Capability-based product requirements |
| `contract/` | Gherkin features, step definitions, adapters, browser driver, and runner |
| `CONTRACT_COVERAGE.md` | Generated obligation-by-implementation coverage report |
| `bin/contract-check` | Local fast and full verification gates |
| `AGENTS.md` | Working agreement for contributors and AI agents |

## Use it as a template

Day Board is designed to be forked and adapted:

1. **Make it yours.** Replace the sample family names, subjects, times, and demo date in `engine.js` and `app.js`, and update the preview image.
2. **Rewrite the Contract.** Edit `CONTRACT.md` for your own product, then update or add scenarios in `contract/features/`.
3. **Adapt the adapters.** Keep the shared Gherkin scenarios and point the capability adapter at your implementation — another web app, a native app behind a test bridge, or a conformance report from a platform runner.
4. **Publish honest coverage.** Keep declared obligations visible in `contract/implementations.json` so prototype-only behavior is never mistaken for a finished product.

## Prototype scope and known limits

Day Board is a clickable prototype, not yet the native iPadOS/iOS apps:

- No backend, accounts, cloud sync, real push notifications, or persistence. State is in memory and resets on refresh.
- Audio recording is real when the browser permits it; transcripts are simulated and labeled as such. Captured audio stays in the tab.
- Push notifications are in-frame simulations, and the 30-day Activity log combines seeded sample history with the current session.
- The phone app is shown in the Admin view (Dad); Parent mode (Mom, no feedback notifications or Inbox badge) is a native iPhone compile-time build option and is not previewed in the mockup.
- The sample day is anchored to Wednesday, December 16, 2026, with a rolling seven-day window from December 16–22.
- Kiosk deployment, hardware sleep/wake, real APNs delivery, cloud sync, and privacy controls remain **Declared** obligations until a native implementation and device harness exist.

## Fridge iPad deployment notes

For real fridge use, the intended kiosk path is free **Single App Mode** via Apple Configurator for Mac (no MDM required):

1. Connect the iPad and **Prepare → Manual Configuration → Supervise devices**. Supervising erases the device.
2. With the app installed, choose **Actions → Advanced → Start Single App Mode**, select the app, and enable the **Sleep/Wake Button** option if you want the hardware top button to sleep and wake it.
3. The app reopens after a restart or power loss. End Single App Mode from the same Mac using its supervision identity.

Autonomous Single App Mode requires an MDM-delivered profile and is not needed for a single fridge iPad. Verify top-button wake behavior on the actual device once the native app exists. Apple documentation: [Set Single App Mode](https://support.apple.com/guide/apple-configurator-mac/set-single-app-mode-cadbf9c172/mac) and [Supervise devices](https://support.apple.com/guide/apple-configurator-mac/supervise-devices-apd9e4f64088/mac).

## Further reading

- [`CONTRACT.md`](CONTRACT.md) — product requirements and domain vocabulary
- [`contract/README.md`](contract/README.md) — executable contract mechanics and porting recipe
- [`CONTRACT_COVERAGE.md`](CONTRACT_COVERAGE.md) — current verification matrix
- [`AGENTS.md`](AGENTS.md) — contract-first working agreement for changes
