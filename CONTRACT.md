# Day Board — Contract

> The team's shared description of what Day Board must do, functional and non-functional.
> Requirements are stated as capabilities, not implementation details, so the same Contract can judge the
> current HTML prototype, the native iPad/iPhone apps, and any later port.
>
> Executable contract: [`contract/features/`](contract/features/) — run `node contract/run.js`.
> Published contract coverage: [`CONTRACT_COVERAGE.md`](CONTRACT_COVERAGE.md).
> Extraction source: OpenCode session `ses_d7f9205ffffe08j7B9C9T9dCYD` ("Fridge iPad homeschool scheduling",
> 2026-12-16), before and after its single auto-compaction. See [Provenance and resolutions](#provenance-and-resolutions).

## How to read this Contract

- **Capability, not implementation.** An obligation describes an observable promise to the family, not a
  toolkit, file, database, CSS rule, or function. "A flexible block jumps after a fixed block" is Contract;
  `applyFlowEdit` is one implementation of it.
- **Contract status is met or not met; coverage is published.** Every executable obligation must pass for the
  Contract to be met. The share of obligations with executable proof is published in
  [`CONTRACT_COVERAGE.md`](CONTRACT_COVERAGE.md). Obligations marked *declared* are still binding; they are
  simply not yet automated.
- **When a bug is found in live code, add the missing obligation here first, make it executable, then fix
  the code** (Rule 28).
- **IDs are stable.** Reference an ID (for example `FLOW-6`) in issues, pull requests, and scenario tags.

## Domain vocabulary

These words are the system metaphor. Use them in UI copy, tests, issues, and code names.

| Term | Meaning |
|---|---|
| **Homeschool mode** | The timed day: two independent kid lanes plus shared Everyone blocks. |
| **Chores mode** | The rolling checklist of assigned and shared chores. Only the parent phone switches iPad modes. |
| **Kid lane** | One child's ordered chain of blocks (Locke or Ed). Lanes are staggered; they are not synchronized slots. |
| **Everyone event** | A shared activity (Family Hike, Lunch, Star Wars) that spans both lanes and all kids. |
| **Pin / fixed block** | An appointment that stays at its clock time. Pins never move and cap cascades and pull-ups. |
| **Weekdays plan** | The reusable Mon–Fri plan. Its events repeat every weekday and appear read-only on Monday–Friday day plans. |
| **Day plan** | The resolved plan for one calendar date: inherited Weekdays events (Mon–Fri only) flowed around that date's day-specific events. **Today** starts from today's resolved day plan and is editable separately. |
| **Day-specific event** | An event that lives on a calendar date: either a one-off or recurring (weekly, every N weeks, or nth weekday such as 1st & 3rd). Day-specific events on a day tab are editable and flow inherited Weekdays blocks around them. |
| **Rolling seven days** | The Template tab lists **Weekdays** followed by today and the next six dates, starting from today, so weekends are included and every weekday appears once. |
| **Barrier** | A pinned, completed, or currently in-progress block. Barriers cannot be crossed or moved by a drag/drop. |
| **Gap ↑** | An early-finish control showing minutes available to pull a lane (or a shared event when both lanes are free) earlier. |
| **Late ↓** | An overrun control showing minutes to push a following segment later. Lateness never shifts anything until ↓ is tapped. |
| **Macro offset** | The parent phone's family-wide "we're N minutes behind/ahead" control. |
| **Flow drag/resize** | Direct manipulation of a block on the parent phone timeline with the flow rules below. |

## 1. Product, family and v1 scope

| ID | Capability |
|---|---|
| PRD-1 | **Private family tool.** v1 serves one household: two parent-app accounts — **Admin** (the developer/me) and **Parent** (the other parent/my wife) — administer one shared family plan, and two children (Locke, 10, and Ed, 13) use the fridge display. The native iPhone app is built in either Admin or Parent mode (a compile-time choice); the mockup shows the Admin view. No multi-tenant accounts, billing, public signup, onboarding product, or extra account roles in v1. |
| PRD-2 | **Roles and editing boundary.** Both the Admin and Parent accounts can edit or shift the schedule, switch iPad modes, manage chores, give feedback from their phone, and act on feedback in the shared Inbox. An iPhone build fixes its role at compile time (Admin or Parent), so the phone has no in-app role switch; the mockup shows the Admin view. Children do not edit the schedule, templates, or settings from the iPad. The iPad is a display and check-off surface with gap/late controls, feedback capture, and chores check-off. |
| PRD-3 | **Family v1 content.** The family uses the names Locke and Ed for the kids and Mom and Dad for the two parents who hold the Admin and Parent accounts (Admin is Dad; Parent is Mom). Blocks are simple titles such as Math, Language Arts, Personal Reading, Handwriting, Typing, Scripture Study, Piano, Duolingo, Play Outside, Family Hike, Lunch, and Star Wars (2 hours). Pinned anchors (for example Piano and Scripture Study) stay at their clock times. |
| PRD-4 | **v1 is done when...** The family runs one full school week of real use including a disrupted day: at least one family shift, one ↑/↓ timing change, one chore claim/done, and one feedback note, with overnight hardware sleep/wake working on the actual iPad (target: returns straight to the app without a lock screen; a lock-screen swipe/passcode is the accepted fallback) and no terminal or manual fixes. |
| PRD-5 | **Out of scope for v1.** No lesson/curriculum notes, per-child notes, links, files, or videos; no grades or attendance; no rewards or points; no meal planning; no external calendar sync; no analytics; no Android; no recurrence beyond weekly, every-N-weeks, or nth-weekday patterns (no multi-day rules or per-occurrence exceptions); no chore/todo notifications; no third-party AI; no multi-tenant, onboarding, or billing. Fixed classes/appointments are added manually as pinned blocks. Future-dated one-off events and weekly/every-N-weeks/nth-weekday recurrence are in scope. |
| PRD-6 | **Target platforms and portability.** v1 targets native iPadOS and iOS companion apps. This Contract describes capabilities that must hold on any future port, not how the current prototype or native apps are built. |

## 2. Device, deployment and experience

| ID | Capability |
|---|---|
| DEV-1 | **Fridge display setup.** The fridge iPad is mounted landscape, cool and stable on or near the fridge, wired with a right-angle cable, and chosen around a recent iPad with an 80% charge limit to protect battery health. |
| DEV-2 | **Single-app kiosk.** For final fridge use the iPad runs locked to Day Board in Single App Mode deployed via free Apple Configurator supervision (no MDM needed), and returns to the app automatically after a restart or power loss. Guided Access is acceptable for development and testing. Autonomous Single App Mode is not required. |
| DEV-3 | **Sleep and wake.** The screen stays on during use; the hardware top button may put the iPad to sleep and wake it under Single App Mode. No app-scheduled blackout is required. Waking returns to the schedule; if iPadOS requires a lock-screen swipe or passcode, that is the accepted fallback (an in-app blackout Wake screen remains an optional alternative). |
| DEV-4 | **Readable, fast family UX.** The display reads comfortably from across the kitchen and feels fast and clear for two strong readers aged 10 and 13; good UX comes before an icon-first aesthetic, though icons may be used as visual anchors. |

## 3. Schedule model and templates

| ID | Capability |
|---|---|
| SCHED-1 | **Two iPad modes, switched only from the parent phone.** The iPad shows either the timed Homeschool day or the Chores checklist. A parent changes the mode from the phone; the iPad has no mode switch. The parent phone exposes the mode toggle at the top of both the Today tab and the Chores tab. |
| SCHED-2 | **Staggered lanes plus shared events.** The Homeschool day has two independent kid lanes, Locke and Ed, whose blocks start and end independently, plus Everyone events (outings, meals, movie) that span both lanes. |
| SCHED-3 | **Simple blocks.** A block has a title, an owner/lane (Locke, Ed, or Everyone), a start and end time, a pinned/fixed flag, and completion status. v1 has no per-kid notes, attachments, or lesson content. |
| SCHED-4 | **Weekdays plan plus day plans and today.** The reusable Weekdays plan holds events that recur every Monday–Friday. Each calendar date layers day-specific events on top; Monday–Friday inherit the Weekdays plan read-only, and weekends inherit nothing from Weekdays. Today starts from the resolved plan for today's date. A day-of edit changes today only unless the parent explicitly chooses to also update the event's source: a Weekdays event updates the Weekdays plan (every weekday), and a day-specific event updates that event/series where it lives (that weekday), leaving Weekdays and other days alone. Template and day-plan edits never change today. Parents may edit any remaining block earlier today. |
| SCHED-5 | **Pins are immovable anchors.** A pinned block never moves during an offset, shift, cascade, or drag/resize. Flexible blocks that collide with a pin move intact to after the pin and cascade from there; pins also cap pull-ups. A parent can unpin a block in its editor to make it movable. |
| SCHED-6 | **Now-centered timeline.** On the iPad the current-time line starts about 25% from the top so most of the screen shows what is upcoming, not what is done. Manual scrolling is allowed and pauses auto-follow. After 20–30 seconds idle, or when the next block starts, the view glides back to now. A persistent Now button returns immediately. |
| SCHED-7 | **Day-plan inheritance and read-only Weekdays blocks.** Weekdays events appear on every Monday–Friday day plan as read-only inherited blocks; only day-specific events are editable on a day tab. Weekends inherit no Weekdays events and may hold their own recurring or one-off events. Day-specific events reorganize inherited flexible blocks around them using the existing flow rules, with live preview, without mutating the authored Weekdays plan; conflicts with inherited pins are refused. |
| SCHED-8 | **Rolling seven-day template tabs.** The Template surface lists the Weekdays plan followed by today and the next six calendar dates in order starting from today, including Saturday and Sunday, so every weekday appears once in a rolling week. |
| SCHED-9 | **Future-dated one-off and recurring events.** Creating an event on a future date offers a recurring checkbox. Off (one-off) occurs only on that date. On supports weekly, every-N-weeks (N ≥ 2), and nth-weekday monthly recurrence (for example 1st & 3rd Wednesday). A recurring event keeps its anchor date and start weekday/time and occurs only on dates matching the rule on or after its anchor date. |

## 4. Check-offs, gaps, and late push

| ID | Capability |
|---|---|
| CHECK-1 | **Check off a block.** A started kid-lane block can be checked off and is attributed to its actor. Any single tap finishes a shared Everyone event for everyone. Completion records the actor and actual time; completed blocks are frozen history and must be reopened to edit. |
| CHECK-2 | **Finishing early shortens the block and opens a gap ↑.** Completing a block before its planned end shortens it to its actual end time and shows a live gap control with the remaining minutes (for example "↑ Close 8 min gap"). It never shifts anything automatically. An early-finished shared event gets its own gap control; closing it pulls the following shared segment (both lanes and shared events) earlier up to the next fixed barrier, while the event never moves on its own. |
| CHECK-3 | **Lane gap ↑ is lane-local and barrier-bounded.** Closing a lane gap pulls only that lane's following not-yet-started flexible blocks earlier by the gap amount, stopping at the next barrier (shared event or pin) and leaving any slack at that barrier. The other lane, shared events, and pins do not move. |
| CHECK-4 | **Gap ↑ expires when the next block starts.** If nobody closes the gap and the next block starts on time, the gap control disappears and the unused time becomes free/catch-up time. No block is shortened or moved into the past. |
| CHECK-5 | **Shared pre-gap ↑ needs both lanes free.** When both lanes have free time above an upcoming flexible Everyone event, that event shows a shared gap control ("↑ Both free · start N min earlier"). Closing it moves the shared event earlier and pulls both lanes' following flexible segment and shared events up by the same amount up to the next fixed block; pins stay put. |
| CHECK-6 | **Finishing late records an overrun, never a silent shift.** Completing a block after its planned end records the actual end time and shows a late control with the overrun minutes ("↓ Push N min"). Nothing moves until someone taps ↓. |
| CHECK-7 | **Late ↓ pushes the affected segment later.** Applying ↓ on a lane block pushes that lane's following flexible segment later by the overrun; for a shared Everyone event it pushes both lanes' following flexible segment and shared events later. Pins stay fixed and blocks settle around them. |
| CHECK-8 | **Anyone at the iPad can use timing controls, with accountability.** Kids and parents at the iPad can tap gap ↑ and late ↓ controls; the action is attributed, the parent phone gets a notification, and a parent can undo it. |

## 5. Family quick offset (parent phone)

| ID | Capability |
|---|---|
| OFFSET-1 | **Quick offset controls.** The parent phone Today tab offers family-wide offset chips (−15, −10, −5, +5, +10, +15 minutes) with a live preview of the resulting day before applying, an optional choice to also update the recurring sources of today's blocks (the Weekdays plan and today's day-specific events), and Undo after applying. |
| OFFSET-2 | **Offset later.** A positive family offset extends currently active blocks in both lanes, shifts every later flexible block and shared event later, and leaves pins fixed; the result is a valid schedule. |
| OFFSET-3 | **Offset earlier.** A negative family offset pulls upcoming flexible blocks and shared events earlier without shortening or moving active blocks and without moving pins; nothing moves into the past, and blocks stay after active/in-progress work. |
| OFFSET-4 | **Weekdays-plan offsets.** A family quick offset can be applied to the Weekdays plan independently of today, using template rules (no active or past locks) and leaving today unchanged. |

## 6. Parent editing: skip, add, block editor, template update

| ID | Capability |
|---|---|
| EDIT-1 | **Skip a block.** A parent can skip a flexible block. By default the gap closes and the following affected segment pulls earlier; a keep-gap option leaves all clock times unchanged. Completed blocks must be reopened first. |
| EDIT-2 | **Add a block.** A parent can add a block with a title, lane (Locke, Ed, or Everyone), start time, and duration. Past starts and conflicts with pins or shared events are refused; overlapping flexible blocks cascade safely. Add retains start/duration time entry. |
| EDIT-3 | **Block editor.** Tapping an existing block opens an editor to change its title, pin/unpin it, choose "also update \<weekday\> template", Apply, Skip (close gap or leave gap), and Reopen a completed block. Timing of an existing block is changed on the timeline, so the edit sheet shows a timing hint instead of start/duration steppers; the Add sheet keeps steppers. Pinned blocks can be unpinned to become movable; an in-progress block can only be resized. |
| EDIT-4 | **Retime or edit cascades compatibly.** Moving/retiming a flexible block later pushes its lane tail; colliding with a pin jumps it after the pin; pulling earlier stops at barriers, active work, and now. Completed blocks are frozen. |
| EDIT-5 | **Apply a today change to its source.** The also-update option on a today edit names and updates the block's origin: a Weekdays-inherited block updates the Weekdays plan for every weekday; a day-specific event updates that event or recurring series where it lives, leaving Weekdays and other days alone. The relative change (and any additions/removals chosen) keeps the resulting source plan valid. |

## 7. Parent phone timeline and direct manipulation

| ID | Capability |
|---|---|
| FLOW-1 | **Phone timeline renders like the iPad.** Today and Template tabs show side-by-side Locke and Ed columns with Everyone events spanning both. Hour gutter lines/ticks mark 15-minute steps and label hours without AM/PM (9, 10, 11, 12, 1…). Event cards omit times and show title plus pin/check icons; a now line is visible. |
| FLOW-2 | **Direct-manipulation gestures.** Tap opens the editor. Long-press on touch (or drag with a mouse) moves a flexible event in 15-minute start steps; swiping before activation scrolls normally, and dragging near top/bottom edges auto-scrolls. A bottom-edge resize handle changes duration snapped to 15-minute multiples (minimum 15 minutes). Untouched legacy odd times stay as they are until touched; touched starts/durations snap to the 15-minute grid. A floating bubble above the dragged/resized card shows the target start time or duration. |
| FLOW-3 | **Valid drop commits.** A valid drag/resize previews the resulting schedule live; releasing commits it, updates the iPad, logs a timing/activity entry, and offers an Undo toast. A click immediately after a drag is suppressed. Template-tab edits change only the template; Today-tab edits change today unless "also update template" is chosen. |
| FLOW-4 | **Barriers and refusal decision.** Pinned, completed, and active blocks are barriers. Pinned and completed blocks cannot be dragged or resized; an in-progress block can be resized but not moved and cannot end before now. Drops/resizes into a barrier, into the past, below 15 minutes, or past the end of the schedule day are refused. Flexible future events that start slightly earlier than the candidate are pushable, not barriers. |
| FLOW-5 | **Invalid drop feedback.** An invalid target stays at the snapped candidate position; the dragged card/ghost turns red with a "can't drop" or "can't resize" label, and releasing snaps back with a refusal toast and leaves the schedule unchanged. |
| FLOW-6 | **Lane drag/resize flow rules.** Only the dragged/resized event and events it pushes move. Flexible lane events overlapped by a dragged event are pushed after it in order and flow around (skip past) Everyone events and pins without moving those barriers. Only directly overlapped flexible Everyone events move: they stack after the dragged event and cascade to other Everyone events they hit. Pins never move. |
| FLOW-7 | **Everyone drag is collision-only.** Dragging a flexible Everyone event moves only events its new interval actually overlaps, cascading overlapped Everyone events and pushing overlapped lane events around barriers. Events with spare room and later untouched events stay put; pins never move. |
| FLOW-8 | **Resize flow runs both ways.** Growing an event pushes later events the same way a drag does. Shrinking a flexible lane event pulls following lane-only blocks earlier up to the next barrier; shrinking a flexible Everyone event pulls both lanes' following blocks and the shared segment earlier up to the next fixed barrier, leaving slack at that barrier. |
| FLOW-9 | **Legacy off-grid times remain until touched.** Existing off-grid starts/durations (for example 9:20, 10:10, 10:55, or 50-minute blocks) remain unchanged by other edits and stay until that event is interacted with. |
| FLOW-10 | **Weekdays and day plans use the same flow rules.** Drag/resize on the Weekdays plan applies the same flow rules without active/past locks and leaves today untouched. Drag/resize on a day tab applies the same rules to that date's day-specific events, and the resolved day plan updates around the inherited Weekdays blocks. |
| FLOW-11 | **Day bounds are enforced.** The schedule has a bounded day (8:00 AM–8:00 PM in the sample day); an edit that would push any block past the end of the day is refused rather than dropping blocks. |
| FLOW-12 | **Day-specific events flow inherited Weekdays blocks.** On a Monday–Friday day plan, adding, dragging, resizing, or editing a day-specific event reorganizes inherited flexible Weekdays blocks around it using the same lane and Everyone cascade rules; inherited pins stay fixed barriers and conflicts with them are refused. The resolved day plan previews live while a day-specific event is adjusted, and inherited blocks cannot be dragged or resized from a day tab. |

## 8. Chores

| ID | Capability |
|---|---|
| CHORE-1 | **Rolling chores list.** Chores are a rolling list with no daily reset: items stay until a parent clears them. Parents can add, edit, remove, and assign chores to Anyone, Locke, or Ed, and release claims, from the phone. Open/active chores keep priority visibility at the top when the list scrolls. Chores never send notifications. |
| CHORE-2 | **Columnar iPad chores layout.** Assigned chores appear under Locke and Ed columns like the schedule. Unclaimed Anyone chores are centered below both columns and move into the claimer's column once claimed. Done is a two-column Locke/Ed layout with no center column, and Done cards show who finished each chore. |
| CHORE-3 | **Claim and complete with attribution.** An Anyone chore offers Take (claims it for the taker, recorded and moved to their column) or Done directly (choosing who did it). An assigned chore offers Done. Done on the iPad asks who did it — Locke, Ed, Mom, or Dad — and records that person as finisher. |
| CHORE-4 | **Parent done lists appear only when earned.** Mom and Dad done lists/columns appear below the kids' done lists only when that parent has actually completed at least one chore, and disappear again if those completions are undone or cleared. Mom and Dad labels, avatars, colors, done cards, activity history, and phone undo lists stay consistent. |
| CHORE-5 | **Undo, release, and clearing.** Kids can undo/reopen or release any chore still on the list at any time, with no day boundary, until a parent clears it. Parents can undo Done including Mom/Dad completions from the phone. Parents can Clear Done and Clear all (with confirmation); Done stays visible until cleared so progress is obvious. |

## 9. Verbal feedback

| ID | Capability |
|---|---|
| FB-1 | **Capture verbal feedback at the iPad.** A persistent Feedback button starts: pick a speaker (Locke, Ed, Mom, or Dad) → press and hold the microphone to record → release to send (slide off to cancel, 60-second cap). The note records real audio plus an on-device transcript with no third-party AI and carries the speaker, date, time, current mode, and active-block context. Audio is removed from the iPad after upload. |
| FB-2 | **Shared parent Inbox.** Admin and Parent can both open the Feedback Inbox and act on notes. A new note notifies only Admin's phone (per-account notification settings), and only Admin's Inbox tab shows an unread badge; Parent never gets a feedback notification or unread badge. Opening the Inbox as Admin marks notes read and clears Admin's unread badge; Parent opening the Inbox leaves Admin's unread state unchanged. Each note shows speaker, time, mode/active-block context, transcript, audio playback, one-tap Copy transcript (with selected-text fallback if clipboard is blocked), triage status (New / Planned / Done / Dismissed), and Delete; notes stay until manually deleted. |
| FB-3 | **Delete feedback is undoable.** Deleting a feedback note can be undone from the toast and from the Activity log. |
| FB-4 | **Feedback from the parent app.** The parent app has a persistent Feedback button for both Admin and Parent modes. It uses the same press-and-hold record, release to send, slide-off cancel, 60-second cap, on-device transcript, date/time/mode/active-block context, and audio removal after upload as the iPad. A note recorded in the parent app is attributed to that parent's speaker name: Dad in Admin mode and Mom in Parent mode. |

## 10. Notifications, undo, and activity history

| ID | Capability |
|---|---|
| NOTIF-1 | **Parent push notifications.** Admin and Parent both get a push for every block start, every block completion, every shared-event completion, and every iPad ↑/↓ timing change (with an Undo action, so a shift never happens silently). New feedback pushes only to Admin. Nothing is pushed for chores or todos. |
| UNDO-1 | **Kids can undo timing shifts and chores on the iPad.** Every ↑/↓ on the iPad shows a brief Undo chip, and an Undo history sheet lists the timing changes made on the iPad today so kids can reverse any of them. Kids can undo/reopen or release chores until cleared. |
| UNDO-2 | **Parents can undo anything.** Parents can undo any timing change — including phone-made edits — from the phone/30-day Activity log, can undo chores including Mom/Dad completions, and can undo deleted feedback. Phone quick offsets and drag/resize edits offer Undo. |
| LOG-1 | **30-day activity log.** The app records planned vs actual times, completions, skips, undos, shifts, chore completions, and feedback deletions for 30 days. The parent phone's More area exposes notification rules and the Activity log, where today's timing edits and deleted feedback can be undone. |

## 11. Sync, data, and privacy

| ID | Capability |
|---|---|
| DATA-1 | **Both devices stay in sync.** Phone changes (timing, also-update-template, mode, chores, undo) appear on the iPad, and iPad actions (check-offs, shifts, feedback, pushes) appear for parents. Remote control works from anywhere through a managed cloud with minimal data. State survives app restart; no terminal/manual fixes are needed. |
| DATA-2 | **Minimal private data.** Use a US-region managed cloud with a private storage bucket for audio/transcripts, row-level auth for the two parent accounts, first names only, no third-party AI, on-device transcription, and audio removed from the iPad after upload. No public sharing, onboarding, or billing exists in v1. |

## Provenance and resolutions

### Extracted from

- Session: OpenCode `ses_d7f9205ffffe08j7B9C9T9dCYD`, **"Fridge iPad homeschool scheduling"**, directory
  `/Users/nilbus/git/day-board`, created 2026-12-16 12:57, last updated 15:31.
- **Pre-compaction (before seq 2531):**
  - Initial request: a fridge-mounted iPad app that keeps the screen on, shows the family's homeschool day schedule, lets parents offset/shift the schedule from a phone (pushing downstream blocks), and lets kids tick blocks off; research of existing options.
  - Added verbal feedback button for anyone at the iPad.
  - Grill-me interview decisions (batches 1–9): private family tool, two parents as admins, staggered kid lanes + shared events, simple blocks, weekday template + today, pins, lane-local edits vs shared sync barriers, early-finish lane pull and shared gap ↑ only when both lanes free, gap expiry at next block start, late ↓ never auto-shifts, shared event one-tap finish, quick offset + move-a-block, skip close/keep gap option, rolling chores list with Anyone take/done attribution, parent-only phone mode switching, now-centered timeline with manual scroll + auto-follow, feedback press-and-hold with on-device transcript and inbox triage/copy, Single App Mode preference, sleep/wake, undo/30-day log, push rules, native iPad + iPhone + managed cloud, v1 scope and done criteria.
  - Mockup edits: names Locke/Ed; subjects Math, Language Arts, Personal Reading, Handwriting, Typing, Scripture Study; Ed-only Piano/Duolingo; Play Outside; Star Wars 2h; columnar chores/Done layout; Try this X close fix; git init/commit; parent phone direct-manipulation drag/drop/resize request with Duolingo→Math example; Delete Feedback undoable.
  - Compaction summary retained all decisions above plus the resolved Duolingo→10:15 expected schedule and flow-engine decisions.
- **Post-compaction (after seq 2531):**
  - Put the Homeschool/Chores toggle at the top of the parent phone's Chores tab too.
  - Parents can mark themselves done on chores (labels Mom and Dad); parent done lists appear below the kids' done lists only when that parent has actually completed something.

### Resolved conflicts and superseded answers

These answers changed during the session; the later resolution governs the Contract.

1. **Lane delay scope.** An early answer chose "whole family shifts together"; a later answer clarified: for non-shared
   blocks, editing/shifting affects only that kid's lane. A flexible shared event that is actually reached slides
   later and acts as a sync barrier; fixed blocks never move.
2. **Early finish / shared events.** Early finishers pull only their own lane, not shared events. A shared event gets
   an ↑ only when both lanes have a gap above it; any single tap finishes a shared event.
3. **Gap availability.** "↑ stays available for a while" was resolved to: ↑ expires the moment the next block starts
   on time; unclosed time becomes free time.
4. **Phone editing.** The initial "tap block → steppers + live preview" choice was replaced after using the mockup:
   the phone timeline uses long-press drag/drop and bottom-edge resize with flow rules; the edit sheet keeps
   title/pin/skip/reopen/also-template/apply and shows a hint, while Add keeps steppers.
5. **Earlier-starting event contradiction.** A survey option called an overlapping event that starts before the drop
   position a no-drop conflict; that would block the headline Duolingo→10:15 example because Math starts at 10:10.
   Resolution: flexible future events that start slightly earlier are pushable. No-drop barriers are pinned, active,
   and completed blocks.
6. **Indirect pushes vs Everyone events.** Only the dragged/resized event can move an Everyone event. Events pushed
   indirectly by it flow around Everyone events and pins without moving those barriers. Dragging an Everyone event
   is collision-only (only overlapped events move); shrinking pulls following events up to the next barrier.
7. **15-minute grid.** Existing off-grid times stay until touched; starts and durations snap to 15 minutes on
   interaction. The sample day runs 8:00 AM–8:00 PM, with day end extended to 8:00 PM to fit cascades.
8. **Chores undo and parent completions.** Initially kids undo "today" only, then clarified: no day boundary — kids
   can undo anything still on the list until a parent clears it. Post-compaction added Mom/Dad completion labels and
   conditional parent done lists.
9. **iPad deployment.** Initially Guided Access; final preference is free Single App Mode via Apple Configurator with
   the top Sleep/Wake button allowed (Guided Access remains for development). If lock-screen swipe/passcode appears on
   wake, that is the accepted fallback; in-app blackout is an optional alternative.
10. **Roles, feedback privacy, and timing pushes.** The two parent-app accounts are Admin (the developer/me, Dad) and
    Parent (the other parent/my wife, Mom). Both can give feedback from the iPad (picking Locke, Ed, Mom, or Dad) and from
    the parent app (Dad in Admin mode, Mom in Parent mode), and both can open and act on the shared Inbox. Both get pushes
    for starts, completions, shared completions, and iPad ↑/↓ timing changes. Only Admin gets new-feedback pushes and an
    unread badge on the Inbox tab; the mockup shows the Admin phone view, while a native iPhone build selects Admin or
    Parent mode at compile time.
11. **Ahead-of-time edits.** Resolved to: any remaining block earlier today, plus weekday template edits; no per-date
    future overrides in v1.
12. **Current implementation status.** The repository holds the clickable HTML mockup built for family feedback, not
    the native apps. Prototype-only aids (Both/iPad/Phone view switch, demo clock ±5m, Reset, Try this guide, seeded
    demo history) are not product obligations. The mockup's real behavior is what the current executable Contract
    adapter checks; native apps must satisfy the same Contract.

13. **Weekdays plan, rolling day tabs, and future-dated recurrence.** A schedule that is nearly identical every
    weekday is modeled with one Weekdays plan (Mon–Fri) plus day-specific events layered per date, rather than five
    independent weekday templates. Monday–Friday day tabs inherit Weekdays events read-only; Saturday and Sunday
    inherit nothing from Weekdays. The Template tab's day tabs roll from today through the next six dates so weekends
    are included. Day-specific events flow inherited flexible blocks around them using the existing flow rules with
    live preview. The also-update option from Today updates the block's origin: Weekdays events update every weekday,
    and day events update where they live. Future-dated events were brought into v1 scope: creating an event on a
    future date has a recurring checkbox supporting weekly, every-N-weeks, and nth-weekday (for example 1st & 3rd)
    recurrence; non-recurring creates a one-off on that date.

### Delivery notes (not app capabilities)

- Build path chosen for v1: native iPad app + native iPhone app backed by a managed minimal cloud. Apple Developer
  Program membership is currently expired: the developer can still install on his own iPhone/iPad, but renewing it
  is required before installing on the other parent's phone and before push notifications reach her.
- Native implementation must keep the top-button sleep/wake behavior verified on the actual iPad; docs alone were
  not sufficient.

## Verification and contract coverage

- Executable scenarios live in [`contract/features/`](contract/features/) as standard Gherkin feature files. They call
  a **capability adapter** (`contract/adapters/mockup.js` today) instead of implementation functions directly. See
  [`contract/README.md`](contract/README.md) for why Gherkin + a capability adapter was chosen, how the current
  mockup is adapted, and how an iOS/Android/web port plugs in.
- Multiple implementations are tracked in `contract/implementations.json`: the mockup scheduling engine and, once
  built, the iOS Swift engine and any future port. Every implementation runs the exact same feature suite; coverage
  is published as an obligation-by-implementation matrix (plus cross-implementation status mismatches) in
  [`CONTRACT_COVERAGE.md`](CONTRACT_COVERAGE.md). Passing on one implementation never counts for another.
- Run `node contract/run.js` to execute every registered implementation. Run `node contract/run.js --impl ios-engine`
  for one implementation. Run `node contract/run.js --write-coverage` to regenerate
  [`CONTRACT_COVERAGE.md`](CONTRACT_COVERAGE.md).
- Current executable status covers the deterministic scheduling, check-off, quick-offset, editing, and flow rules
  against the mockup's scheduling engine. UI layout/gestures, chores, feedback, notifications, undo UI, sync, privacy,
  and hardware/kiosk obligations are **declared** and listed as not yet executable in the coverage report until a UI
  adapter (for example XCUITest on the native apps) exists.

## Change log

- **2026-12-16** — Initial Contract extracted from the pre- and post-compaction Fridge iPad session; Gherkin
  executable contract and coverage report added.
- **2026-12-16** — Replaced independent Mon–Fri templates with the Weekdays plan plus day-specific events, rolled
  template tabs from today across seven days, added read-only inheritance, day-specific flow preview, source-aware
  also-update from Today, and future-dated one-off/recurring events (weekly, every N weeks, nth weekday); added
  `SCHED-7`–`SCHED-9`, `FLOW-12`, and executable `day-plans.feature` scenarios.
- **2026-12-16** — Added parent-app feedback capture (`FB-4`); replaced feedback speakers with Locke, Ed, Mom, and Dad;
  clarified Admin (developer/me) and Parent (my wife) roles, with only Admin notified of new feedback and holding the
  Inbox unread badge; noted the native iPhone Admin/Parent compile-time mode and the mockup's Admin view.
