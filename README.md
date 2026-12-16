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
- **Demo day:** Play Outside (9:00), Locke — Math, Language Arts, Typing, Personal Reading, Scripture Study (fixed), Handwriting; Ed — Language Arts, Math, Handwriting, Duolingo, Piano (fixed), Scripture Study; shared Family Hike, Lunch, and **Star Wars (3:15–5:15, 2 hours)**. Ed’s lane has six slots, so it carries four of the six core subjects plus his two extras (Piano, Duolingo); Locke’s lane carries all six core subjects. The iPad timeline now runs to 6:00 PM so shifted versions of Star Wars still fit.
- **Manual scroll + auto-follow**: scrolling pauses auto-follow and highlights **Now**; after ~22 seconds idle (or when the next block starts via the demo clock) it glides back to now. Tapping **Now** returns immediately.
- **Check off blocks**: tap a circle on a lane block. Shared events finish for everyone with one tap. Completing early shortens the block and shows a live gap strip (`↑ Close N min gap`); the arrow shifts only that lane and disappears when the next block starts. Completing late shows a `↓ Push N min` button (never auto-shifts).
- **Shared events are sync barriers**: when both lanes are free above a shared event, a strip appears (`↑ Both free · start N min earlier`). Moving it pulls the following segment in both lanes up to the next pinned block. A shared event running over delays both lanes’ following segment up to the next pin.
- **Undo history** sheet listing timing changes made on the iPad today; kids can undo any of them. Parents can undo from the phone.
- **Verbal feedback**: persistent Feedback button → pick Locke / Ed / Parent / Family → press and hold the mic button → release to send (slide off to cancel, 60s cap). If the browser permits, real audio is recorded; transcripts are simulated in the mockup and labeled as such. New notes land in the phone Inbox with a push.
- **Chores mode** (switched only from the parent phone): rolling list laid out in **Locke / Ed columns** like the schedule. Assigned chores sit under each kid; unclaimed **Anyone** chores are centered below the two columns, and claimed Anyone chores move into the claimer’s column. **Done** is two columns grouped by who finished the chore, with no center column. Take or Done on shared items, with a Locke/Ed picker to record who took/did it. Undo/release is allowed until a parent clears the list.
- **True sleep is device-level**: the real app will allow the hardware top button to sleep/wake under Single App Mode.

### Parent iPhone

- **Today**: switch the iPad between Homeschool and Chores; quick-shift chips (−15, −10, −5, +5, +10, +15) with live preview, optional “Also update Wednesday template,” and Undo; agenda list for today where any block opens a retiming sheet.
- **Block editor**: tap a block → adjust start/duration with −/+ steppers, pin/unpin, optional “Also update Wednesday template,” live preview of every block that moves, Apply, Skip (close gap or leave gap), and Reopen for completed blocks. In-progress blocks keep their start time locked; duration can still change.
- **Template**: Mon–Fri weekday templates, independent from today. Editing a template never changes today. “Also update … template” on a today edit applies the same change to future weeks.
- **Chores**: add/edit/remove chores, assign to Anyone/Locke/Ed, Release claims, Undo Done, Clear Done and Clear all (confirmation required). No notifications for chores.
- **Inbox**: plays feedback (real audio when captured; otherwise a simulated player), shows speaker, time, mode/active-block context, transcript, one-tap **Copy transcript** (with a selected-text fallback if the browser blocks clipboard access), status triage (New / Planned / Done / Dismissed), and Delete. Opening the Inbox marks notes read; new notes push only to “you”.
- **More**: notification rules, 30-day activity log with Undo for today’s timing edits, and demo notes/reset.
- **Push simulations**: iOS-style banners appear inside the phone frame for block starts, completions, shared-event completions, iPad timing changes (with Undo), and new feedback. Pushes fire from the demo clock crossing block starts and from iPad actions; meeting no push noise for chores.

## Rules baked into the scheduling engine (`engine.js`)

- Staggered, independent kid lanes plus shared events.
- Pins (fixed clock blocks) never move; flexible blocks that collide with a pin jump after it and push from there. Pins also cap pull-ups, so blocks after a pin stay anchored.
- Lane-local edits (move/extend/↑/↓/skip) affect that kid’s lane and only push a flexible shared event if they actually run into it.
- Flexible shared events are sync barriers: when they move, both lanes’ following segment shifts with them.
- Family quick-offset extends active blocks in both lanes and shifts all later flexible blocks and shared events; pins stay.
- Late completion never auto-shifts; the ↓ button applies the delay.
- Completing early creates a gap; closing it uses only the time remaining before the next block starts.
- Template operations are isolated from today; “also update template” is explicit.

Run engine tests:

```bash
node tests/engine.test.js
```

## Mockup shortcuts / known limits

- Sample day only: Locke (10), Ed (13), two parents, a Wednesday demo day. Names and subjects reflect the family’s plan; exact times are sample times.
- No backend, real sync, accounts, or APNs. Both device frames share one JS state; the demo clock advances starts/completions only while you press ±5m.
- Transcripts are mocked; real on-device Speech and native audio capture are for the real apps. Audio captured in the mockup lives only in this tab and is discarded on refresh.
- “30-day” activity is seeded sample history plus this session; no persistence across reloads.
- Days are not editable in the future. Only today and the Mon–Fri template exist, matching the agreed scope. (Today follows Wednesday in this demo.)
- The iPad-only view on a narrow phone screen is a compressed preview; use **Phone** on a phone for the realistic touch experience.

## Single App Mode vs Guided Access (deployment note)

- **Single App Mode via Apple Configurator for Mac is free.** You need a Mac, a USB cable, and the free Apple Configurator app. Connect the iPad, **Prepare → Manual Configuration → Supervise devices** (no MDM needed). **This erases the iPad.** Then, with the app installed, choose **Actions → Advanced → Start Single App Mode**, pick the app, and enable the **Sleep/Wake Button** option if you want the top button to sleep/wake it. The app reopens automatically after a restart or power loss. End Single App Mode from the same Mac (it uses the supervision identity). Apple docs: [Set Single App Mode](https://support.apple.com/guide/apple-configurator-mac/set-single-app-mode-cadbf9c172/mac), [Supervise devices](https://support.apple.com/guide/apple-configurator-mac/supervise-devices-apd9e4f64088/mac).
- **Autonomous Single App Mode** (the app locks/unlocks itself) is not available through Configurator; it needs an MDM-delivered profile allowlisting the app. Not worth it for one fridge iPad. Use plain Single App Mode.
- Verify top-button wake behavior on the actual iPad once the native app exists. If iPadOS asks for a lock-screen swipe or passcode, that was accepted as the fallback; an in-app blackout Wake screen remains the alternative if you later want tap-to-wake with no lock screen at all.

## Files

- `index.html` — demo shell, device frames, guide modal
- `styles.css` — all styling (responsive desktop / tablet / phone)
- `engine.js` — pure scheduling engine + seed data
- `app.js` — UI state, renderers, interactions, audio/feedback, pushes
- `tests/engine.test.js` — Node regression tests for the scheduling rules
