# Our Day — clickable mockup

![Our Day mockup — fridge iPad and parent iPhone](preview.png)

A no-build, mostly-functional HTML prototype of the fridge-iPad family schedule + parent-iPhone companion, built for family feedback **before** we write the native SwiftUI apps. Working name: **Our Day**.

## Run it

Open `index.html` directly in a browser, or serve the folder:

```bash
python3 -m http.server 8765
# then open http://localhost:8765
```

No dependencies, no build step. Use the top bar to switch between **Both / iPad / Phone** views, move the **demo clock** by ±5 minutes, open **Try this**, or **Reset**.

Everything is shared between the fake iPad and fake iPhone in the same browser tab. Data is in memory and **resets on refresh**.

## What works in the mockup

### Fridge iPad (landscape)

- **Now-centered timeline** with Locke and Ed’s staggered lanes, shared events spanning both lanes, pinned blocks (`Fixed`), hour labels, and a red now line. On open, the now line sits around the top 25%, leaving most of the screen for what’s ahead.
- **Demo day:** Play Outside (9:00), Locke — Math, Language Arts, Typing, Personal Reading, Scripture Study (fixed), Handwriting; Ed — Language Arts, Math, Handwriting, Duolingo, Piano (fixed), Scripture Study; shared Family Hike, Lunch, and **Star Wars (3:15–5:15, 2 hours)**. Ed’s lane has six slots, so it carries four of the six core subjects plus his two extras (Piano, Duolingo); Locke’s lane carries all six core subjects. The timeline runs to 7:00 PM so shifted versions of Star Wars and flow cascades still fit.
- **Manual scroll + auto-follow**: scrolling pauses auto-follow and highlights **Now**; after ~22 seconds idle (or when the next block starts via the demo clock) it glides back to now. Tapping **Now** returns immediately.
- **Check off blocks**: tap a circle on a lane block. Shared events finish for everyone with one tap. Completing early shortens the block and shows a live gap strip (`↑ Close N min gap`); the arrow shifts only that lane and disappears when the next block starts. Completing late shows a `↓ Push N min` button (never auto-shifts).
- **Shared events are sync barriers**: when both lanes are free above a shared event, a strip appears (`↑ Both free · start N min earlier`). Moving it pulls the following segment in both lanes up to the next pinned block. A shared event running over delays both lanes’ following segment up to the next pin.
- **Undo history** sheet listing timing changes made on the iPad today; kids can undo any of them. Parents can undo from the phone.
- **Verbal feedback**: persistent Feedback button → pick Locke / Ed / Parent / Family → press and hold the mic button → release to send (slide off to cancel, 60s cap). If the browser permits, real audio is recorded; transcripts are simulated in the mockup and labeled as such. New notes land in the phone Inbox with a push.
- **Chores mode** (switched only from the parent phone): rolling list laid out in **Locke / Ed columns** like the schedule. Assigned chores sit under each kid; unclaimed **Anyone** chores are centered below the two columns, and claimed Anyone chores move into the claimer’s column. **Done** is two columns for Locke and Ed, with no center column. Tapping **Done** opens a chooser for Locke, Ed, **Mom**, or **Dad**. When a parent finishes a chore, their done list appears below the kids’ done lists; Mom and Dad columns only show up once that parent has actually completed something. Take records who claimed a shared chore (Locke/Ed), and Undo/release is allowed until a parent clears the list.
- **True sleep is device-level**: the real app will allow the hardware top button to sleep/wake under Single App Mode.

### Parent iPhone

- **Today**: compact header; switch the iPad between Homeschool and Chores; quick-shift chips (−15, −10, −5, +5, +10, +15) with live preview, optional “Also update recurring plan,” and Undo; **full-day drag-and-drop timeline** with side-by-side **Locke / Ed columns** and Everyone events spanning both. The hour gutter ticks in 15-minute steps and labels hours without AM/PM (9, 10, 11, 12, 1…); event cards show no times, just titles and pin/check icons.
- **Direct manipulation on the timeline**: press and hold a block (350 ms on touch, or drag with a mouse) to move it in snapped 15-minute start steps; a time bubble follows above the dragged card and the rest of the day previews live. Drag the bottom edge to resize in 15-minute steps (minimum 15 minutes); existing odd times stay as they are until touched. Pinned and completed blocks can’t be dragged or resized; the in-progress block can be resized but not moved. Invalid targets (pinned barriers, overlaps, past, end of day) turn the ghost red with a “can’t drop / can’t resize” label and a refusal toast. Valid drops commit with an Undo toast, update the iPad, and log a timing entry. Tap a block to open its editor. On touch, swiping before the long-press activates scrolls the day normally, and dragging near the top/bottom edge auto-scrolls.
- **Block editor**: tap a block → edit title, pin/unpin, optional source-aware also-update choice on Today (Weekdays-inherited blocks show “Also update Weekdays”; day-specific blocks show “Also update Wednesday” and update that event/series where it lives), Apply, Skip (close gap or leave gap), and Reopen for completed blocks. Timing comes from the timeline drag/resize; the sheet shows a hint instead of start/duration steppers (those remain in **Add block**). Pinned blocks can be unpinned to make them movable; the in-progress block can only be resized.
- **Template**: a shared **Weekdays** plan (Mon–Fri, edited once) followed by seven rolling day tabs starting from today (`Wed 16 … Tue 22`), including Saturday and Sunday. Weekday day tabs show inherited Weekdays blocks read-only (lock icon) and let day-specific events flow the inherited schedule around them with live preview; weekends inherit nothing from Weekdays and can hold their own events. Adding an event on a day tab has a **Recurring** checkbox: off creates a one-off on that date, on supports Weekly, Every N weeks, or Nth weekday (for example 1st & 3rd). Editing a day tab or the Weekdays plan never changes today.
- **Chores**: add/edit/remove chores, assign to Anyone/Locke/Ed, Release claims, Undo Done (including Mom/Dad completions), Clear Done and Clear all (confirmation required). Done cards show who finished the chore, including Mom and Dad. No notifications for chores.
- **Inbox**: plays feedback (real audio when captured; otherwise a simulated player), shows speaker, time, mode/active-block context, transcript, one-tap **Copy transcript** (with a selected-text fallback if the browser blocks clipboard access), status triage (New / Planned / Done / Dismissed), and Delete. Deleting feedback is undoable from the toast or the Activity log. Opening the Inbox marks notes read; new notes push only to “you”.
- **More**: notification rules, 30-day activity log with Undo for today’s timing edits and deleted feedback, and demo notes/reset.
- **Push simulations**: iOS-style banners appear inside the phone frame for block starts, completions, shared-event completions, iPad timing changes (with Undo), and new feedback. Pushes fire from the demo clock crossing block starts and from iPad actions; meeting no push noise for chores.

## Rules baked into the scheduling engine (`engine.js`)

- Staggered, independent kid lanes plus shared events.
- Pins (fixed clock blocks) never move; flexible blocks that collide with a pin jump after it and push from there. Pins also cap pull-ups, so blocks after a pin stay anchored.
- Lane-local edits (move/extend/↑/↓/skip) affect that kid’s lane and only push a flexible shared event if they actually run into it.
- Flexible shared events are sync barriers: when they move, both lanes’ following segment shifts with them.
- Family quick-offset extends active blocks in both lanes and shifts all later flexible blocks and shared events; pins stay.
- Late completion never auto-shifts; the ↓ button applies the delay.
- Completing early creates a gap; closing it uses only the time remaining before the next block starts.
- **Weekdays plan + day-specific events**: one reusable Mon–Fri plan holds the daily recurring blocks; every Mon–Fri day tab inherits those blocks read-only, while weekends inherit nothing from Weekdays. Each day plan resolves as Weekdays (Monday–Friday only) plus day-specific events matching that date, with inherited flexible blocks flowing around day-specific anchors using the same flow rules; inherited pins remain fixed barriers. Template/day edits are isolated from today; the also-update option on Today targets the edited block's origin (Weekdays events update every weekday; day events update their own event/series).
- **Rolling seven days and recurrence**: the Template tab lists the Weekdays plan plus today and the next six dates starting from today, including weekends. Day-specific events are one-off by default; enabling Recurring supports weekly, every-N-weeks (N ≥ 2), and nth-weekday monthly rules (for example 1st & 3rd), anchored to the creation date.
- **Phone drag/resize flow rules** (`applyFlowEdit`): pinned, completed, and in-progress blocks are barriers; dragging or resizing onto a barrier is refused (no-drop). Only the dragged/resized event can move an Everyone event: overlapped flexible Everyone events stack after it and cascade to other Everyone events they hit. Lane events pushed by that move or by the dragged event flow after Everyone events and fixed barriers without moving them. Dragging an Everyone event is collision-only — only events it actually overlaps move; later events with spare room stay put. Shrinking a lane event pulls following lane blocks up to the next barrier; shrinking an Everyone event pulls both lanes and the Everyone segment up to the next fixed barrier. All moves validate the final schedule and refuse pushes past 7:00 PM.

Run engine tests:

```bash
node tests/engine.test.js
```

## Mockup shortcuts / known limits

- Sample day only: Locke (10), Ed (13), two parents, a Wednesday demo day. Names and subjects reflect the family’s plan; exact times are sample times.
- No backend, real sync, accounts, or APNs. Both device frames share one JS state; the demo clock advances starts/completions only while you press ±5m.
- Transcripts are mocked; real on-device Speech and native audio capture are for the real apps. Audio captured in the mockup lives only in this tab and is discarded on refresh.
- “30-day” activity is seeded sample history plus this session; no persistence across reloads.
- The mockup is anchored to Wednesday, December 16, 2026. The Template tab exposes the Weekdays plan plus the rolling next seven dates (Dec 16–22) and seeds sample day-specific events: Thursday Co-op Day (weekly, flows the daily plan around it), Friday Park Day (every 2 weeks), Saturday Soccer Game (weekly) plus a one-off Birthday Party, Monday Library Trip (1st & 3rd Monday), and an open Sunday. Future-dated events beyond the visible seven-day window are supported by the engine/Contract but not reachable from the phone UI tabs until they enter the window.
- The iPad-only view on a narrow phone screen is a compressed preview; use **Phone** on a phone for the realistic touch experience.

## Single App Mode vs Guided Access (deployment note)

- **Single App Mode via Apple Configurator for Mac is free.** You need a Mac, a USB cable, and the free Apple Configurator app. Connect the iPad, **Prepare → Manual Configuration → Supervise devices** (no MDM needed). **This erases the iPad.** Then, with the app installed, choose **Actions → Advanced → Start Single App Mode**, pick the app, and enable the **Sleep/Wake Button** option if you want the top button to sleep/wake it. The app reopens automatically after a restart or power loss. End Single App Mode from the same Mac (it uses the supervision identity). Apple docs: [Set Single App Mode](https://support.apple.com/guide/apple-configurator-mac/set-single-app-mode-cadbf9c172/mac), [Supervise devices](https://support.apple.com/guide/apple-configurator-mac/supervise-devices-apd9e4f64088/mac).
- **Autonomous Single App Mode** (the app locks/unlocks itself) is not available through Configurator; it needs an MDM-delivered profile allowlisting the app. Not worth it for one fridge iPad. Use plain Single App Mode.
- Verify top-button wake behavior on the actual iPad once the native app exists. If iPadOS asks for a lock-screen swipe or passcode, that was accepted as the fallback; an in-app blackout Wake screen remains the alternative if you later want tap-to-wake with no lock screen at all.

## Contract

The product requirements extracted from the Fridge iPad session (pre- and post-compaction) live in
[`CONTRACT.md`](CONTRACT.md). They are stated as capabilities rather than implementation details so the same
Contract can later judge the native iPad/iPhone apps or a port.

The executable Contract is standard Gherkin feature files in [`contract/features/`](contract/features), run against
capability adapters by a zero-dependency Node runner:

```bash
node contract/run.js                      # run every registered implementation
node contract/run.js --impl mockup-engine # pure scheduling engine slice (fast)
node contract/run.js --impl mockup-web    # rendered HTML mockup in headless Chrome (CDP)
node contract/run.js --write-coverage     # regenerate CONTRACT_COVERAGE.md
node tests/engine.test.js                 # engine unit regression tests
bin/contract-check --fast                 # fast local gate (engine + fast-tier implementations)
bin/contract-check --full                 # full local gate (includes browser UI + coverage)
```

`mockup-web` drives the actual rendered HTML mockup in headless Chrome (no npm dependencies; requires Chrome and
Node 22+, or set `CHROME_PATH`). It exercises real pointer/touch drag and resize, layout/modes, check-offs/gaps/late
push, quick offset, editor/skip/add, chores, feedback capture/Inbox/clipboard fallback, undo/activity, and
notification-rule simulations, publishing per-implementation coverage and mock-only limitations in
[`CONTRACT_COVERAGE.md`](CONTRACT_COVERAGE.md). Obligations the mock merely simulates (real APNs pushes, cloud sync
and privacy, native kiosk/sleep-wake, etc.) stay Declared and are explained in the report notes.

See [`contract/README.md`](contract/README.md) for the chosen approach (Gherkin + capability adapters), browser
requirements, feature scoping, what is executable vs declared, the multi-implementation tracking model, and the
porting recipe.

## Files

- `index.html` — demo shell, device frames, guide modal
- `styles.css` — all styling (responsive desktop / tablet / phone)
- `engine.js` — pure scheduling engine + seed data
- `app.js` — UI state, renderers, interactions, audio/feedback, pushes
- `tests/engine.test.js` — Node regression tests for the scheduling rules
- `CONTRACT.md` — capability Contract (source of truth for requirements)
- `contract/` — executable Gherkin features, step definitions, mockup capability adapter, runner
- `CONTRACT_COVERAGE.md` — published contract coverage (generated by `node contract/run.js --write-coverage`)
