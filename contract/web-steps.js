'use strict';

/*
 * Browser/UI capability steps for the shared feature suite.
 * They speak Contract vocabulary and delegate all observation/interaction to world.adapter.
 */

const assert = require('node:assert/strict');

const TIME_PATTERN = '(\\d{1,2}:\\d{2} (?:AM|PM))';
const EVENT_PATTERN = '(Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano|Piano Practice|Piano Lesson|Lunch Bunch|Meet-up|Dentist)';
const TITLE_PATTERN = '(.+)';

function parseTime(text) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(text).trim());
  if (!m) throw new Error(`Cannot parse time "${text}"`);
  let hour = Number(m[1]);
  const minute = Number(m[2]);
  const mer = m[3].toUpperCase();
  if (hour === 12) hour = 0;
  if (mer === 'PM') hour += 12;
  return hour * 60 + minute;
}

function fmt(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const mer = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return `${h12}:${String(m).padStart(2, '0')} ${mer}`;
}

function assertEventAt(event, title, startText, endText) {
  assert.equal(event.start, parseTime(startText), `${title} start (got ${fmt(event.start)})`);
  assert.equal(event.end, parseTime(endText), `${title} end (got ${fmt(event.end)})`);
}

module.exports = function registerWebSteps(define) {
  /* ----------------------------- Given / navigation ----------------------------- */

  define(/^the parent opens the phone (Today|Template|Chores|Inbox|More) tab$/, async (world, tab) => {
    await world.adapter.ensurePhoneTab(tab.toLowerCase());
  });

  define(/^the parent opens the (Today|Template|Chores|Inbox|More) tab$/, async (world, tab) => {
    await world.adapter.ensurePhoneTab(tab.toLowerCase());
  });

  define(/^the iPad is showing the (Homeschool timeline|Chores checklist)$/, async (world, which) => {
    const mode = await world.adapter.ipadMode();
    if (which === 'Homeschool timeline') assert.equal(mode, 'homeschool', 'iPad should be in Homeschool mode');
    else assert.equal(mode, 'chores', 'iPad should be in Chores mode');
  });

  /* ----------------------------- iPad layout / mode ----------------------------- */

  define(/^the iPad has no mode switch$/, async (world) => {
    const info = await world.adapter.ipadHasModeSwitch();
    assert.equal(info.hasSwitchControls, false, 'the iPad must not expose a mode switch control');
    assert.equal(info.modeLabelIsButton, false, 'the iPad mode label must not be a button');
  });

  define(/^the phone Today tab shows the iPad mode toggle$/, async (world) => {
    const snap = await world.adapter.phoneControlsSnapshot();
    assert.equal(snap.today.hasModeToggle, true, 'Today tab should show the iPad mode toggle');
    assert.deepEqual(snap.today.modeButtons.map((b) => b.mode), ['homeschool', 'chores']);
  });

  define(/^the phone Chores tab shows the iPad mode toggle at the top$/, async (world) => {
    const snap = await world.adapter.phoneControlsSnapshot();
    assert.equal(snap.chores.hasModeToggle, true, 'Chores tab should show the iPad mode toggle');
    assert.equal(snap.chores.stripBeforeControls, true, 'the mode toggle should sit above the chore controls');
  });

  define(/^the parent switches the iPad mode to (Homeschool|Chores) from the phone (Today|Chores) tab$/, async (world, mode, tab) => {
    world.lastResult = await world.adapter.switchIpadMode(mode.toLowerCase(), tab.toLowerCase());
  });

  define(/^the iPad displays Locke and Ed lanes with shared events spanning both lanes$/, async (world) => {
    const info = await world.adapter.ipadLayoutInfo();
    assert.equal(info.sharedSpanCheck, true, 'Everyone cards should span both lanes');
    assert.equal(info.laneColumnsCheck, true, 'Locke and Ed cards should sit in their own columns');
    assert.ok(info.laneHeaders.some((t) => t.includes('Locke')), 'Locke lane header should be visible');
    assert.ok(info.laneHeaders.some((t) => t.includes('Ed')), 'Ed lane header should be visible');
    assert.ok(info.sharedCards.length > 0, 'shared events should exist');
  });

  define(/^the iPad shows the sample family blocks (.+)$/, async (world, list) => {
    const expected = list.split(/,\s*/).map((s) => s.replace(/^and\s+/, '').trim());
    const cards = await world.adapter.ipadCardsNow();
    const titles = cards.map((c) => c.title);
    for (const title of expected) assert.ok(titles.includes(title), `iPad should show "${title}"`);
  });

  define(/^the iPad shows the current-time line at (\d{1,2}:\d{2} (?:AM|PM))$/, async (world, time) => {
    const text = await world.adapter.ipadNowVisibleText();
    assert.equal(text, time, 'iPad now line should show the current clock time');
  });

  define(/^the iPad now line sits near the top quarter of the timeline$/, async (world) => {
    const info = await world.adapter.ipadNowRatio();
    assert.ok(info, 'now line should exist');
    assert.ok(info.ratio >= 0.12 && info.ratio <= 0.35, `now line should be about 25% from the top (got ${(info.ratio * 100).toFixed(1)}%)`);
  });

  define(/^the iPad renders readable lane labels, block titles, and clock$/, async (world) => {
    const info = await world.adapter.ipadLayoutInfo();
    assert.ok(info.screenWidth >= 850, `iPad pane should have comfortable landscape width (got ${info.screenWidth}px)`);
    assert.ok(info.titleFontSizes.length > 0 && info.titleFontSizes.every((n) => n >= 13), 'block titles should render at readable size');
    assert.ok(info.laneHeadFontSizes.length === 2 && info.laneHeadFontSizes.every((n) => n >= 13), 'lane labels should render at readable size');
    assert.ok(info.clockFontSize >= 24, 'clock should render large enough for the kitchen');
  });

  define(new RegExp("^the iPad shows (Locke|Ed)'s " + EVENT_PATTERN + " in progress from " + TIME_PATTERN + " to " + TIME_PATTERN + "$"), async (world, kid, title, start, end) => {
    const e = await world.adapter.event(kid, title);
    assert.equal(e.status, 'active', `${kid}'s ${title} should be in progress`);
    assertEventAt(e, `${kid}'s ${title}`, start, end);
  });

  define(new RegExp("^the iPad shows (Locke|Ed)'s " + EVENT_PATTERN + " done early from " + TIME_PATTERN + " to " + TIME_PATTERN + "$"), async (world, kid, title, start, end) => {
    const e = await world.adapter.event(kid, title);
    assert.equal(e.status, 'done', `${kid}'s ${title} should be done`);
    assertEventAt(e, `${kid}'s ${title}`, start, end);
  });

  define(new RegExp("^the iPad shows (Locke|Ed)'s " + EVENT_PATTERN + " (in progress|done|fixed)$"), async (world, kid, title, state) => {
    const e = await world.adapter.event(kid, title);
    if (state === 'in progress') assert.equal(e.status, 'active');
    else if (state === 'done') assert.equal(e.status, 'done');
    else assert.equal(e.pinned, true);
  });

  /* ----------------------------- iPad now-centered timeline ----------------------------- */

  define(/^the parent manually scrolls the iPad timeline$/, async (world) => {
    world.scrollState = await world.adapter.manualScrollIpad();
    assert.ok(world.scrollState.scrollTop > 0, 'manual scroll should move the timeline');
  });

  define(/^the Now button indicates auto-follow is paused$/, async (world) => {
    const state = await world.adapter.rawIpadState();
    assert.equal(state.nowButtonAttention, true, 'Now button should highlight while auto-follow is paused');
  });

  define(/^the parent taps Now on the iPad$/, async (world) => {
    world.nowState = await world.adapter.tapIpadNow();
  });

  define(/^the iPad timeline is centered on now$/, async (world) => {
    const info = await world.adapter.ipadNowRatio();
    const state = await world.adapter.rawIpadState();
    assert.ok(info.ratio >= 0.12 && info.ratio <= 0.35, `now line should be centered near the top quarter (got ${(info.ratio * 100).toFixed(1)}%)`);
    assert.equal(state.nowButtonAttention, false, 'auto-follow should be active after returning to now');
  });

  define(/^the demo clock advances (\d+) minutes$/, async (world, minutes) => {
    await world.adapter.advanceClock(Number(minutes));
  });

  define(/^the parent waits 23 seconds for idle auto-follow$/, async (world) => {
    await world.adapter.waitForAutoFollow(23500);
  });

  define(/^the iPad timeline glides back to now$/, async (world) => {
    const info = await world.adapter.ipadNowRatio();
    const state = await world.adapter.rawIpadState();
    assert.ok(info.ratio >= 0.12 && info.ratio <= 0.35, `now line should return near the top quarter (got ${(info.ratio * 100).toFixed(1)}%)`);
    assert.equal(state.nowButtonAttention, false, 'Now button should no longer be highlighted');
  });

  /* ----------------------------- Phone timeline layout ----------------------------- */

  define(/^the phone (Today|Template) timeline shows side-by-side Locke and Ed columns with shared events spanning both columns$/, async (world, scope) => {
    const info = await world.adapter.phoneLayoutChecks(scope.toLowerCase());
    assert.equal(info.sharedSpanCheck, true, 'shared events should span both phone columns');
    assert.equal(info.laneColumnsCheck, true, 'lane events should sit inside their column');
    assert.ok(info.cards.length >= 16, 'timeline should render the sample day');
  });

  define(/^the phone (Today|Template) timeline labels hours 8 through 8 without AM or PM and shows 15-minute tick marks$/, async (world, scope) => {
    const info = await world.adapter.phoneLayoutChecks(scope.toLowerCase());
    assert.deepEqual(info.hourTexts, ['8', '9', '10', '11', '12', '1', '2', '3', '4', '5', '6', '7', '8']);
    assert.equal(info.hasQuarterTicks, true, '15-minute quarter ticks and half-hour lines should be present');
  });

  define(/^the phone (Today|Template) event cards omit clock times and show titles plus pin icons$/, async (world, scope) => {
    const info = await world.adapter.phoneLayoutChecks(scope.toLowerCase());
    assert.equal(info.cardsOmitTimes, true, 'event cards should not show clock times');
    assert.equal(info.hasPinIcon, true, 'pinned cards should show a pin icon');
    assert.ok(info.cards.every((c) => c.title.length > 0), 'cards should show titles');
  });

  define(/^the phone Today event cards also show check icons for completed blocks$/, async (world) => {
    const info = await world.adapter.phoneLayoutChecks('today');
    assert.equal(info.hasDoneIcon, true, 'completed cards should show a check icon');
  });

  define(/^the phone (Today|Template) timeline (shows|does not show) a now line$/, async (world, scope, expectation) => {
    const info = await world.adapter.phoneLayoutChecks(scope.toLowerCase());
    assert.equal(info.nowLine, expectation === 'shows', `${scope} timeline now line`);
  });

  /* ----------------------------- Notifications from iPad actions ----------------------------- */

  define(/^the phone shows a completed-block notification for Ed finishing Language Arts (early|late)$/, async (world, timing) => {
    const banners = await world.adapter.phoneBanners();
    const banner = banners.find((b) => b.title === 'Block completed');
    assert.ok(banner, 'expected a Block completed push banner');
    assert.ok(banner.body.includes('Ed finished Language Arts'), `banner should name Ed and Language Arts (got "${banner.body}")`);
    assert.ok(banner.body.includes(timing), `banner should say ${timing} (got "${banner.body}")`);
  });

  define(/^the phone shows a shared-event completion notification for Family Hike$/, async (world) => {
    const banners = await world.adapter.phoneBanners();
    const banner = banners.find((b) => b.title === 'Shared event finished');
    assert.ok(banner, 'expected a Shared event finished push banner');
    assert.ok(banner.body.includes('Family Hike is done for everyone'), `banner should mention Family Hike (got "${banner.body}")`);
  });

  define(/^the phone shows a "Starting now" push banner for Locke's Language Arts$/, async (world) => {
    const banners = await world.adapter.phoneBanners();
    const banner = banners.find((b) => b.title === 'Starting now' && b.body.includes('Locke · Language Arts starts now'));
    assert.ok(banner, 'expected an event-start push banner for Locke Language Arts');
  });

  /* ----------------------------- Block editor / skip / add ----------------------------- */

  define(new RegExp("^the parent taps (Locke|Ed)'s " + EVENT_PATTERN + " on the phone timeline$"), async (world, kid, title) => {
    const state = await world.adapter.openBlockEditor(kid, title);
    world.lastResult = { ok: !!state.open };
  });

  define(new RegExp("^the parent taps (Locke|Ed)'s " + EVENT_PATTERN + " on the phone timeline on the Weekdays plan$"), async (world, kid, title) => {
    const state = await world.adapter.openBlockEditor(kid, title, 'weekdays');
    world.lastResult = { ok: !!state.open };
  });

  define(/^the block editor shows a title field, Fixed time, also update Weekdays, Apply, Skip options, and a timing hint instead of start and duration steppers$/, async (world) => {
    const s = await world.adapter.editorState();
    assert.equal(s.open, true);
    assert.equal(s.hasTitleInput, true, 'title field');
    assert.equal(s.hasPinToggle, true, 'Fixed time toggle');
    assert.equal(s.hasAlsoTemplateToggle, true, 'also update Weekdays toggle');
    assert.ok(/Weekdays|Wednesday|recurring/i.test(s.alsoTemplateLabel), `also-update source label (got "${s.alsoTemplateLabel}")`);
    assert.equal(s.stepperCount, 0, 'the edit sheet must not show start/duration steppers');
    assert.ok(/Timing is on the timeline|Hold this event and drag/.test(s.hintText + ' ' + s.formText), 'timing hint');
    assert.ok(s.applyLabel.startsWith('Apply to'), `Apply button (got "${s.applyLabel}")`);
    assert.deepEqual(s.skipButtons, ['Skip & close gap', 'Skip & leave gap']);
  });

  define(/^the block editor shows an in-progress timing hint and no start or duration steppers$/, async (world) => {
    const s = await world.adapter.editorState();
    assert.equal(s.open, true);
    assert.equal(s.stepperCount, 0);
    assert.ok(/In progress/i.test(s.hintText), `in-progress hint (got "${s.hintText}")`);
  });

  define(/^the block editor shows the fixed timing hint$/, async (world) => {
    const s = await world.adapter.editorState();
    assert.equal(s.open, true);
    assert.equal(s.pinChecked, true, 'Fixed time should be on');
    assert.ok(/fixed/i.test(s.hintText) && /Turn off Fixed time/i.test(s.hintText), `fixed hint (got "${s.hintText}")`);
  });

  define(/^the parent renames the block to "(.+)"$/, async (world, title) => {
    await world.adapter.setEditorTitle(title);
  });

  define(/^the parent marks the block fixed$/, async (world) => {
    const s = await world.adapter.editorState();
    if (!s.pinChecked) await world.adapter.toggleEditorCheck('pinned');
  });

  define(/^the parent unmarks the block fixed$/, async (world) => {
    const s = await world.adapter.editorState();
    if (s.pinChecked) await world.adapter.toggleEditorCheck('pinned');
  });

  define(/^the parent ticks also update (?:the )?Weekdays in the block editor$/, async (world) => {
    const s = await world.adapter.editorState();
    assert.equal(s.hasAlsoTemplateToggle, true, 'also-update toggle should exist');
    if (!s.alsoTemplateChecked) await world.adapter.toggleEditorCheck(s.alsoCheckField || 'alsoRecurring');
  });

  define(/^the parent applies the block editor$/, async (world) => {
    world.lastResult = await world.adapter.applyEditor();
  });

  define(/^the parent closes the block editor$/, async (world) => {
    await world.adapter.closeEditor();
  });

  define(/^the block editor says the block is completed and offers Reopen block$/, async (world) => {
    const s = await world.adapter.editorState();
    assert.equal(s.open, true);
    assert.equal(s.hasReopen, true, 'Reopen block should be offered');
    assert.ok(/completed/i.test(s.formText), 'completed message');
    assert.equal(s.hasTitleInput, false, 'completed history has no title field');
    assert.equal(s.skipButtons.length, 0, 'completed history has no skip options');
  });

  define(/^the parent reopens the block$/, async (world) => {
    world.lastResult = await world.adapter.reopenBlock('locke', 'Math').catch(async () => world.adapter.reopenBlock('ed', 'Language Arts'));
  });

  define(new RegExp("^the parent reopens (Locke|Ed)'s " + EVENT_PATTERN + "$"), async (world, kid, title) => {
    world.lastResult = await world.adapter.reopenBlock(kid, title);
  });

  define(new RegExp("^(Locke|Ed)'s \"(.+)\" is from " + TIME_PATTERN + " to " + TIME_PATTERN + "$"), async (world, kid, title, start, end) => {
    const e = await world.adapter.event(kid, title);
    assertEventAt(e, `${kid}'s ${title}`, start, end);
  });

  define(new RegExp("^(Locke|Ed)'s \"(.+)\" is fixed from " + TIME_PATTERN + " to " + TIME_PATTERN + "$"), async (world, kid, title, start, end) => {
    const e = await world.adapter.event(kid, title);
    assert.equal(e.pinned, true, `${kid}'s ${title} should be fixed`);
    assertEventAt(e, `${kid}'s ${title}`, start, end);
  });

  define(/^the iPad shows (Locke|Ed)'s "(.+)" is not fixed$/, async (world, kid, title) => {
    const e = await world.adapter.event(kid, title);
    assert.equal(e.pinned, false, `${kid}'s ${title} should be movable`);
  });

  define(/^(Locke|Ed)'s "(.+)" is no longer done$/, async (world, kid, title) => {
    const e = await world.adapter.event(kid, title);
    assert.notEqual(e.status, 'done', `${kid}'s ${title} should no longer be completed`);
  });

  define(/^the Weekdays plan (still )?lists "(.+)" for (Locke|Ed)$/, async (world, still, title, kid) => {
    const titles = await world.adapter.titlesFor(kid, 'weekdays');
    assert.ok(titles.includes(title), `Weekdays plan should ${still ? 'still ' : ''}list "${title}" for ${kid} (have ${titles.join(', ')})`);
  });

  define(/^the Weekdays plan does not list "(.+)" for (Locke|Ed)$/, async (world, title, kid) => {
    const titles = await world.adapter.titlesFor(kid, 'weekdays');
    assert.ok(!titles.includes(title), `Weekdays plan should not list "${title}" for ${kid}`);
  });

  define(/^the Add block sheet shows title, lane choices for Locke, Ed, and Everyone, start and duration steppers, a preview, and an Add button$/, async (world) => {
    const s = await world.adapter.editorState();
    assert.equal(s.open, true);
    assert.equal(s.hasTitleInput, true, 'title field');
    assert.deepEqual(s.laneButtons, ['Locke', 'Ed', 'Everyone']);
    assert.equal(s.stepperCount, 4, 'start and duration steppers');
    assert.ok(s.applyLabel.includes('Add to today'), `Add button (got "${s.applyLabel}")`);
    assert.ok(s.formText.includes('STARTS') && s.formText.includes('DURATION'), 'start and duration labels');
  });

  define(/^the parent opens the Add block sheet$/, async (world) => {
    const s = await world.adapter.openAddSheet('today');
    world.lastResult = { ok: !!s.open };
  });

  define(/^the Add block preview showed "(.+)"$/, async (world, text) => {
    assert.ok(world.adapter.lastAddPreview.includes(text), `Add preview should mention "${text}" (got "${world.adapter.lastAddPreview}")`);
  });

  /* ----------------------------- Quick offset controls ----------------------------- */

  define(/^the phone Today tab shows quick offset chips -15, -10, -5, \+5, \+10, \+15$/, async (world) => {
    const deltas = await world.adapter.quickOffsetChips();
    assert.deepEqual(deltas, [-15, -10, -5, 5, 10, 15]);
  });

  define(/^the parent selects the ([+-]\d+) minute quick offset chip$/, async (world, delta) => {
    world.preview = await world.adapter.selectQuickOffsetChip(Number(delta));
  });

  define(/^the quick offset preview shows a live preview of ([+-]\d+) minutes with changes, an option to also update the recurring plan, Cancel, and Apply$/, async (world, delta) => {
    const p = world.preview || await world.adapter.quickOffsetPreviewInfo();
    assert.ok(p && p.open, 'preview should be open');
    assert.ok(p.title.includes(`${delta} min later`), `preview title (got "${p.title}")`);
    assert.ok(p.items.length > 0, 'preview should list resulting changes');
    assert.equal(p.hasAlsoTemplate, true, 'preview should offer an optional recurring-plan update');
    assert.ok(/recurring|Weekdays/i.test(p.alsoTemplateLabel), `update option label (got "${p.alsoTemplateLabel}")`);
    assert.equal(p.hasCancel, true, 'Cancel button');
    assert.ok(p.applyLabel.includes(`Apply shift ${delta}m`), `Apply button (got "${p.applyLabel}")`);
    assert.ok(p.note.includes('Only today changes'), `default note (got "${p.note}")`);
  });

  define(/^the parent ticks the recurring plan option in the quick offset preview$/, async (world) => {
    world.preview = await world.adapter.toggleQuickOffsetAlsoTemplate();
  });

  define(/^the parent unticks the recurring plan option in the quick offset preview$/, async (world) => {
    world.preview = await world.adapter.toggleQuickOffsetAlsoTemplate();
  });

  define(/^the quick offset preview says the recurring weekdays plan will get the same shift$/, async (world) => {
    const p = world.preview || await world.adapter.quickOffsetPreviewInfo();
    assert.equal(p.alsoTemplateChecked, true);
    assert.ok(/Weekdays/i.test(p.note) && /same shift/i.test(p.note), `preview note (got "${p.note}")`);
  });

  define(/^the quick offset preview again says only today changes$/, async (world) => {
    const p = world.preview || await world.adapter.quickOffsetPreviewInfo();
    assert.equal(p.alsoTemplateChecked, false);
    assert.ok(p.note.includes('Only today changes'), `preview note (got "${p.note}")`);
  });

  define(/^the parent cancels the quick offset preview$/, async (world) => {
    await world.adapter.cancelQuickOffsetPreview();
  });

  define(/^the quick offset preview is closed$/, async (world) => {
    const p = await world.adapter.quickOffsetPreviewInfo();
    assert.equal(p.open, false, 'quick offset preview should close');
  });

  define(/^the parent applies the previewed quick offset$/, async (world) => {
    world.lastResult = await world.adapter.applyPreviewedQuickOffset();
  });

  define(/^the phone shows an Undo toast$/, async (world) => {
    const toasts = await world.adapter.phoneToastState();
    assert.ok(toasts.some((t) => t.action === 'Undo' || /Undo/.test(t.text)), 'expected an Undo toast on the phone');
  });

  define(/^the phone shows a new-feedback notification from (Locke|Ed|Mom|Dad) marked only for Admin$/, async (world, speaker) => {
    const banners = await world.adapter.phoneBanners();
    const b = banners.find((x) => x.title === `New feedback from ${speaker}`);
    assert.ok(b, `expected New feedback from ${speaker} banner`);
    assert.ok(/Only Admin gets feedback pings/.test(b.footer), `feedback push footer (got "${b.footer}")`);
  });

  /* ----------------------------- Drag / resize / gestures ----------------------------- */

  define(/^the last drag bubble showed "(.+)"$/, async (world, text) => {
    assert.ok(world.adapter.lastGesture && world.adapter.lastGesture.bubbleText.includes(text), `drag bubble should show "${text}" (got "${world.adapter.lastGesture ? world.adapter.lastGesture.bubbleText : ''}")`);
  });

  define(/^the last drag was marked invalid with the label "(.+)"$/, async (world, label) => {
    const g = world.adapter.lastGesture;
    assert.ok(g && g.invalid === true, 'drag gesture should be marked invalid');
    assert.ok(g.bubbleText.includes(label) || (g.bubbleLabel && g.bubbleLabel.includes(label)), `drag bubble should show "${label}" (got "${g.bubbleText}")`);
  });

  define(/^the phone shows the refusal toast "(.+)"$/, async (world, text) => {
    const toasts = await world.adapter.phoneToastState();
    assert.ok(toasts.some((t) => t.text.includes(text)), `expected refusal toast containing "${text}" (got ${JSON.stringify(toasts.map((t) => t.text))})`);
  });

  define(/^the block editor did not open from the drag$/, async (world) => {
    const g = world.adapter.lastGesture;
    assert.ok(g && g.overlayOpen === false, 'drag should suppress the follow-up click/editor');
    const overlayOpen = await world.adapter.phoneOverlayOpen();
    assert.equal(overlayOpen, false, 'editor sheet should remain closed after a drag');
  });

  define(/^the phone Activity log records "(.+)"$/, async (world, text) => {
    const entries = await world.adapter.activityMatches(text);
    assert.ok(entries.length > 0, `Activity log should record "${text}"`);
  });

  define(/^the parent taps the phone toast Undo$/, async (world) => {
    world.lastResult = await world.adapter.clickPhoneToastAction('Undo');
  });

  define(new RegExp("^the phone shows (Locke|Ed)'s " + EVENT_PATTERN + " as (pinned|completed|in progress)$"), async (world, kid, title, state) => {
    const { raw } = await world.adapter.phoneCardNow(kid, title, 'today');
    const cls = state === 'pinned' ? 'is-pinned' : state === 'completed' ? 'is-done' : 'is-active';
    assert.ok(raw.cls.split(/\s+/).includes(cls), `${kid}'s ${title} should be ${state} (classes: ${raw.cls})`);
  });

  define(new RegExp("^the phone does not allow dragging (Locke|Ed)'s " + EVENT_PATTERN + "$"), async (world, kid, title) => {
    const { raw } = await world.adapter.phoneCardNow(kid, title, 'today');
    assert.equal(raw.drag, false, `${kid}'s ${title} should not be draggable`);
  });

  define(new RegExp("^the phone allows dragging (Locke|Ed)'s " + EVENT_PATTERN + "$"), async (world, kid, title) => {
    const { raw } = await world.adapter.phoneCardNow(kid, title, 'today');
    assert.equal(raw.drag, true, `${kid}'s ${title} should be draggable`);
  });

  define(new RegExp("^the phone does not offer a resize handle for (Locke|Ed)'s " + EVENT_PATTERN + "$"), async (world, kid, title) => {
    const { raw } = await world.adapter.phoneCardNow(kid, title, 'today');
    assert.equal(raw.hasResize, false, `${kid}'s ${title} should have no resize handle`);
  });

  define(new RegExp("^the phone allows resizing (Locke|Ed)'s " + EVENT_PATTERN + "$"), async (world, kid, title) => {
    const { raw } = await world.adapter.phoneCardNow(kid, title, 'today');
    assert.equal(raw.hasResize, true, `${kid}'s ${title} should be resizable`);
  });

  define(new RegExp("^the parent swipes on (Locke|Ed)'s " + EVENT_PATTERN + " to scroll the phone timeline$"), async (world, kid, title) => {
    world.lastResult = await world.adapter.touchSwipeCard(kid, title);
  });

  define(/^the phone timeline scrolls without starting a drag or opening the editor$/, async (world) => {
    const g = world.adapter.lastGesture;
    assert.ok(g && g.scrolled === true, 'swipe should scroll the timeline');
    assert.equal(g.ghost, false, 'no drag ghost should appear');
    assert.equal(g.overlayOpen, false, 'no editor should open');
  });

  define(new RegExp("^the parent long-presses and drags (Locke|Ed)'s " + EVENT_PATTERN + " to " + TIME_PATTERN + "$"), async (world, kid, title, time) => {
    world.lastResult = await world.adapter.flowDrag(kid, title, parseTime(time), { touch: true });
  });

  define(new RegExp("^the parent starts dragging (Locke|Ed)'s " + EVENT_PATTERN + " and holds near the bottom edge of the phone timeline$"), async (world, kid, title) => {
    world.lastResult = await world.adapter.holdDragNearBottom(kid, title);
  });

  define(/^the phone timeline auto-scrolls while the drag bubble is visible$/, async (world) => {
    const g = world.adapter.lastGesture;
    assert.ok(g && g.autoScrolled === true, 'timeline should auto-scroll near the edge');
    assert.ok(g.ghostVisible === true, 'drag ghost should be visible');
    assert.ok(g.bubbleText && g.bubbleText.length > 0, 'drag bubble should show a target time');
  });

  define(/^the parent releases the drag$/, async (world) => {
    await world.adapter.releaseHeldDrag();
  });

  /* ----------------------------- Chores ----------------------------- */

  define(/^the iPad chores layout shows assigned chores under Locke and Ed columns, unclaimed Anyone chores centered below them, and Done in two kid columns with no center column$/, async (world) => {
    const st = await world.adapter.ipadChoresState();
    assert.equal(st.visible, true, 'iPad should show chores');
    assert.equal(st.activeCols.length, 2, 'two active kid columns');
    assert.ok(st.activeCols.some((c) => c.label.includes('Locke')), 'Locke active column');
    assert.ok(st.activeCols.some((c) => c.label.includes('Ed')), 'Ed active column');
    assert.ok(st.anyone.cards.length > 0, 'unclaimed Anyone chores');
    assert.equal(st.activeColumnsAboveAnyone, true, 'Anyone chores should sit below the kid columns');
    assert.equal(st.anyoneCentered, true, 'Anyone section should be centered below both columns');
    assert.equal(st.doneCols.length, 2, 'Done should have two columns');
    assert.ok(st.doneCols.some((c) => c.label.includes('Locke')) && st.doneCols.some((c) => c.label.includes('Ed')));
    assert.deepEqual(st.parentDoneColumns, [], 'no Mom/Dad Done column at first');
    const doneText = st.doneCols.flatMap((c) => c.cards.map((x) => x.text)).join(' | ');
    assert.ok(/Done by Locke/.test(doneText) && /Done by Ed/.test(doneText), 'Done cards should credit the finisher');
  });

  define(/^the iPad shows "([^"]+)" under (Locke|Ed)'s active column$/, async (world, title, kid) => {
    const st = await world.adapter.ipadChoresState();
    const col = st.activeCols.find((c) => c.label.includes(kid));
    assert.ok(col && col.cards.some((c) => c.title === title), `${title} should be under ${kid}'s active column`);
  });

  define(/^the iPad shows "([^"]+)" under Locke's column claimed by Locke$/, async (world, title) => {
    const st = await world.adapter.ipadChoresState();
    const col = st.activeCols.find((c) => c.label.includes('Locke'));
    const card = col && col.cards.find((c) => c.title === title);
    assert.ok(card, `${title} should be under Locke's active column`);
    assert.ok(/Locke/.test(card.meta) && /took it|is on it|\bLocke\b/.test(card.meta), `card should show Locke's claim (got "${card.meta}")`);
    assert.ok(card.actions.includes('Release'), 'claimed chore should offer Release');
  });

  define(/^the iPad Anyone chores show "([^"]+)" and "([^"]+)"$/, async (world, a, b) => {
    const st = await world.adapter.ipadChoresState();
    const titles = st.anyone.cards.map((c) => c.title);
    assert.ok(titles.includes(a) && titles.includes(b), `Anyone chores should include ${a} and ${b} (got ${titles.join(', ')})`);
  });

  define(/^the iPad Anyone chores do not show "([^"]+)"$/, async (world, title) => {
    const st = await world.adapter.ipadChoresState();
    assert.ok(!st.anyone.cards.some((c) => c.title === title), `Anyone chores should not include ${title}`);
  });

  define(/^the iPad Done columns show "([^"]+)" done by (Locke|Ed) and "([^"]+)" done by (Locke|Ed)$/, async (world, t1, a1, t2, a2) => {
    const st = await world.adapter.ipadChoresState();
    const all = st.doneCols.flatMap((c) => c.cards);
    const c1 = all.find((c) => c.title === t1);
    const c2 = all.find((c) => c.title === t2);
    assert.ok(c1 && c1.meta.includes(`Done by ${a1}`), `${t1} should be done by ${a1}`);
    assert.ok(c2 && c2.meta.includes(`Done by ${a2}`), `${t2} should be done by ${a2}`);
  });

  define(/^the iPad shows a (Mom|Dad) Done column containing "([^"]+)" done by (Mom|Dad)$/, async (world, parent, title, actor) => {
    const st = await world.adapter.ipadChoresState();
    const col = st.doneCols.find((c) => c.label.includes(parent));
    assert.ok(col, `${parent} Done column should appear`);
    const card = col.cards.find((c) => c.title === title);
    assert.ok(card && card.meta.includes(`Done by ${actor}`), `${title} should appear done by ${actor}`);
  });

  define(/^the iPad has no (Mom|Dad) Done column$/, async (world, parent) => {
    const st = await world.adapter.ipadChoresState();
    assert.ok(!st.doneCols.some((c) => c.label.includes(parent)), `${parent} Done column should not be present`);
  });

  define(/^the iPad shows "([^"]+)" done by (Locke|Ed|Mom|Dad)$/, async (world, title, actor) => {
    const st = await world.adapter.ipadChoresState();
    const all = st.doneCols.flatMap((c) => c.cards);
    const card = all.find((c) => c.title === title);
    assert.ok(card && card.meta.includes(`Done by ${actor}`), `${title} should show Done by ${actor}`);
  });

  define(/^the iPad shows "([^"]+)" back in the Anyone pool$/, async (world, title) => {
    const st = await world.adapter.ipadChoresState();
    assert.ok(st.anyone.cards.some((c) => c.title === title), `${title} should be back in the Anyone pool`);
  });

  define(/^the iPad chores list does not show "([^"]+)"$/, async (world, title) => {
    const st = await world.adapter.ipadChoresState();
    const all = [
      ...st.activeCols.flatMap((c) => c.cards),
      ...st.doneCols.flatMap((c) => c.cards),
      ...st.anyone.cards,
    ];
    assert.ok(!all.some((c) => c.title === title), `iPad chores should not show ${title}`);
  });

  define(/^the iPad shows the all-clear chores state$/, async (world) => {
    const st = await world.adapter.ipadChoresState();
    assert.equal(st.activeCols.length, 0, 'no active columns');
    assert.equal(st.anyone.cards.length, 0, 'no Anyone cards');
    assert.equal(st.doneCols.flatMap((c) => c.cards).length, 0, 'no done cards');
    assert.ok(/All clear/.test(st.hero + ' ' + st.emptyText), 'iPad should show the All clear message');
  });

  define(/^(Locke|Ed) takes "([^"]+)" on the iPad$/, async (world, actor, title) => {
    world.lastResult = await world.adapter.takeChoreOnIpad(title, actor);
  });

  define(/^(Locke|Ed|Mom|Dad) finishes "([^"]+)" on the iPad$/, async (world, actor, title) => {
    world.lastResult = await world.adapter.finishChoreOnIpad(title, actor);
  });

  define(/^(Locke|Ed) releases "([^"]+)" on the iPad$/, async (world, actor, title) => {
    world.lastResult = await world.adapter.releaseChoreOnIpad(title);
  });

  define(/^(Locke|Ed) undoes "([^"]+)" done on the iPad$/, async (world, actor, title) => {
    world.lastResult = await world.adapter.undoChoreOnIpad(title);
  });

  define(/^the phone Chores To do section appears before Done and notes chores send no notifications$/, async (world) => {
    const st = await world.adapter.phoneChoresState();
    assert.deepEqual(st.heads, ['To do', 'Done']);
    assert.ok(/Notifications are off for chores/i.test(st.note), `chores notification note (got "${st.note}")`);
  });

  define(/^the parent adds the chore "([^"]+)" for (Anyone|Locke|Ed)$/, async (world, title, assignee) => {
    world.lastResult = await world.adapter.addChoreViaPhone({ title, assignee: assignee.toLowerCase() });
  });

  define(/^the parent edits the chore "([^"]+)" to "([^"]+)" for (Anyone|Locke|Ed)$/, async (world, oldTitle, newTitle, assignee) => {
    world.lastResult = await world.adapter.editChoreViaPhone(oldTitle, { newTitle, assignee: assignee.toLowerCase() });
  });

  define(/^the parent removes the chore "(.+)"$/, async (world, title) => {
    world.lastResult = await world.adapter.removeChoreViaPhone(title);
  });

  define(/^the parent releases "([^"]+)" from the phone Chores tab$/, async (world, title) => {
    world.lastResult = await world.adapter.releaseChoreViaPhone(title);
  });

  define(/^the parent undoes the done chore "([^"]+)" from the phone Chores tab$/, async (world, title) => {
    world.lastResult = await world.adapter.undoChoreViaPhone(title);
  });

  define(/^the phone Chores list shows "([^"]+)" done by (Locke|Ed|Mom|Dad)$/, async (world, title, actor) => {
    const st = await world.adapter.phoneChoresState();
    const card = st.doneCards.find((c) => c.title === title);
    assert.ok(card && card.meta.includes(`Done by ${actor}`), `phone Done list should show ${title} done by ${actor}`);
  });

  define(/^the phone Chores list does not show "([^"]+)"$/, async (world, title) => {
    const st = await world.adapter.phoneChoresState();
    const all = [...st.activeCards, ...st.doneCards];
    assert.ok(!all.some((c) => c.title === title), `phone Chores should not show ${title}`);
  });

  define(/^the phone Chores Done list does not show "([^"]+)"$/, async (world, title) => {
    const st = await world.adapter.phoneChoresState();
    assert.ok(!st.doneCards.some((c) => c.title === title), `phone Done list should not show ${title}`);
  });

  define(/^the phone Done list is empty$/, async (world) => {
    const st = await world.adapter.phoneChoresState();
    assert.equal(st.doneCards.length, 0, 'phone Done list should be empty');
    assert.equal(st.clearDoneDisabled, true, 'Clear Done should be disabled');
  });

  define(/^the phone has no chores$/, async (world) => {
    const st = await world.adapter.phoneChoresState();
    assert.equal(st.activeCards.length, 0);
    assert.equal(st.doneCards.length, 0);
  });

  define(/^the parent tries to clear done chores$/, async (world) => {
    world.lastResult = await world.adapter.tapPhoneAction('clear-done', { confirm: null });
  });

  define(/^the parent tries to clear all chores$/, async (world) => {
    world.lastResult = await world.adapter.tapPhoneAction('clear-all', { confirm: null });
  });

  define(/^the phone asks for confirmation to clear done chores with Cancel$/, async (world) => {
    const d = await world.adapter.confirmDialogState();
    assert.equal(d.open, true, 'confirmation sheet should open');
    assert.ok(/Clear completed chores/i.test(d.heading), `dialog heading (got "${d.heading}")`);
    assert.equal(d.hasCancel, true, 'Cancel option');
  });

  define(/^the phone asks for confirmation to clear all chores with Cancel$/, async (world) => {
    const d = await world.adapter.confirmDialogState();
    assert.equal(d.open, true, 'confirmation sheet should open');
    assert.ok(/Clear the whole chore list/i.test(d.heading), `dialog heading (got "${d.heading}")`);
    assert.equal(d.hasCancel, true, 'Cancel option');
  });

  define(/^the parent cancels the confirmation$/, async (world) => {
    world.lastResult = await world.adapter.cancelPhoneConfirm();
  });

  define(/^the phone Done list still shows "([^"]+)"$/, async (world, title) => {
    const st = await world.adapter.phoneChoresState();
    assert.ok(st.doneCards.some((c) => c.title === title), `Done list should still show ${title}`);
  });

  define(/^the parent clears done chores and confirms$/, async (world) => {
    const open = await world.adapter.confirmDialogState();
    if (!open.open) await world.adapter.tapPhoneAction('clear-done', { confirm: null });
    world.lastResult = await world.adapter.confirmPhoneDialog();
  });

  define(/^the parent clears all chores and confirms$/, async (world) => {
    const open = await world.adapter.confirmDialogState();
    if (!open.open) await world.adapter.tapPhoneAction('clear-all', { confirm: null });
    world.lastResult = await world.adapter.confirmPhoneDialog();
  });

  define(/^no push notification was sent for any chore action$/, async (world) => {
    const banners = await world.adapter.phoneBanners();
    assert.equal(banners.length, 0, `chores should not push notifications (got ${banners.map((b) => b.title).join(', ')})`);
  });

  /* ----------------------------- Feedback ----------------------------- */

  define(/^someone taps Feedback on the iPad$/, async (world) => {
    await world.adapter.openFeedbackOnIpad();
  });

  define(/^the feedback speaker picker offers Locke, Ed, Mom, and Dad$/, async (world) => {
    const picker = await world.adapter.feedbackPickerInfo();
    assert.equal(picker.open, true, 'speaker picker should open');
    assert.deepEqual(picker.speakers.map((s) => s.speaker), ['locke', 'ed', 'mom', 'dad']);
    for (const label of ['Locke', 'Ed', 'Mom', 'Dad']) {
      assert.ok(picker.speakers.some((s) => s.label.includes(label)), `picker should offer ${label}`);
    }
  });

  define(/^(Locke|Ed|Mom|Dad) is chosen and the mic is held and released$/, async (world, speaker) => {
    world.lastResult = await world.adapter.recordFeedback({ speaker: speaker.toLowerCase(), holdMs: 750 });
  });

  define(/^(Locke|Ed|Mom|Dad) is chosen and the mic is held, slid off, and released$/, async (world, speaker) => {
    world.lastResult = await world.adapter.recordFeedback({ speaker: speaker.toLowerCase(), holdMs: 500, cancelSlide: true });
  });

  define(/^the phone shows the Admin view$/, async (world) => {
    const role = await world.adapter.phoneRoleState();
    assert.equal(role.role, 'admin', `phone should show Admin view (got ${JSON.stringify(role)})`);
    assert.ok(/Admin/.test(role.label || ''), `role label should show Admin (got "${role.label}")`);
  });

  define(/^the parent app has a persistent Feedback button$/, async (world) => {
    const info = await world.adapter.phoneFeedbackButtonInfo();
    assert.equal(info.present, true, 'parent app should have a Feedback button');
    assert.equal(info.visible, true, 'Feedback button should be visible');
    assert.ok(/Feedback/.test(info.label || ''), `Feedback button label (got "${info.label}")`);
    assert.equal(info.persistentAcrossTabs, true, 'Feedback button should stay visible across phone tabs');
  });

  define(/^the parent records feedback in the parent app$/, async (world) => {
    world.lastResult = await world.adapter.recordPhoneFeedback({ holdMs: 750 });
  });

  define(/^the phone feedback recorder offers hold-to-record with a 60-second cap$/, async (world) => {
    const r = world.adapter.lastPhoneRecordResult;
    assert.ok(r && /Hold to record/.test(r.recordText), 'phone record overlay should offer hold to record');
    assert.ok(/Up to 60 seconds/.test(r.recordText), 'phone record overlay should show the 60-second cap');
  });

  define(/^the parent opens the feedback recorder in the parent app$/, async (world) => {
    await world.adapter.openFeedbackInPhone();
  });

  define(/^the parent holds the mic, slides off, and releases in the parent app$/, async (world) => {
    world.lastPhoneCancelResult = await world.adapter.cancelPhoneFeedback({ holdMs: 500 });
  });

  define(/^recording is canceled and the parent app shows a Recording cancelled toast$/, async (world) => {
    const r = world.lastPhoneCancelResult;
    assert.ok(r && r.cancelled === true, 'phone recording should be cancelled');
    assert.ok(r.after.toast.some((t) => /Recording cancelled/.test(t)), `toast (got ${JSON.stringify(r.after.toast)})`);
  });

  define(/^the feedback recorder offers hold-to-record with a 60-second cap$/, async (world) => {
    const r = world.adapter.lastRecordResult;
    assert.ok(r && /Hold to record/.test(r.recordText), 'record overlay should offer hold to record');
    assert.ok(/Up to 60 seconds/.test(r.recordText), 'record overlay should show the 60-second cap');
  });

  define(/^recording is canceled and the speaker picker returns with a Recording cancelled toast$/, async (world) => {
    const r = world.adapter.lastRecordResult;
    assert.ok(r && r.cancelled === true, 'recording should be cancelled');
    assert.equal(r.after.picker, true, 'speaker picker should return');
    assert.ok(r.after.toast.some((t) => /Recording cancelled/.test(t)), `toast (got ${JSON.stringify(r.after.toast)})`);
  });

  define(/^no new feedback note is added to the Inbox$/, async (world) => {
    const inbox = await world.adapter.feedbackInboxState();
    assert.equal(inbox.cards.length, 3, 'seed inbox should still have 3 notes');
  });

  define(/^no new-feedback notification is pushed$/, async (world) => {
    const banners = await world.adapter.phoneBanners();
    assert.ok(!banners.some((b) => b.title.startsWith('New feedback')), 'no feedback push should appear for a cancelled recording');
  });

  define(/^the Inbox tab shows one unread badge$/, async (world) => {
    const badge = await world.adapter.feedbackInboxBadge();
    assert.equal(badge.badge, 1, `Inbox should show 1 unread (got ${badge.badge})`);
  });

  define(/^the Inbox tab shows an unread badge$/, async (world) => {
    const badge = await world.adapter.feedbackInboxBadge();
    assert.ok(badge.badge >= 1, `Inbox should show an unread badge (got ${badge.badge})`);
  });

  define(/^the Inbox marks all notes read and clears the unread badge$/, async (world) => {
    const inbox = await world.adapter.feedbackInboxState();
    assert.equal(inbox.badge, 0, 'opening the Inbox should clear the badge');
    assert.ok(inbox.cards.every((c) => !c.unread), 'all notes should be read');
  });

  define(/^the Inbox notes show speaker, time, mode and active-block context, transcript, playback, Copy transcript, status choices, and Delete$/, async (world) => {
    const inbox = await world.adapter.feedbackInboxState();
    assert.ok(inbox.cards.length >= 3, 'seed feedback notes');
    for (const card of inbox.cards) {
      assert.ok(card.who.length > 0, 'speaker');
      assert.ok(/Today|Yesterday|Monday/.test(card.when), 'time/day');
      assert.ok(/Homeschool|Chores/.test(card.context), `mode/context (got "${card.context}")`);
      assert.ok(card.transcript.length > 10, 'transcript');
      assert.equal(card.hasPlay, true, 'playback');
      assert.ok(/Play feedback|Pause feedback/.test(card.playLabel), 'play button label');
      assert.equal(card.hasCopy, true, 'Copy transcript');
      assert.equal(card.hasDelete, true, 'Delete');
      assert.deepEqual(card.statusButtons, ['New', 'Planned', 'Done', 'Dismissed']);
    }
  });

  define(/^the newest Inbox note is from (Locke|Ed|Mom|Dad) at (\d{1,2}:\d{2} (?:AM|PM)) with context "([^"]+)"$/, async (world, speaker, time, context) => {
    const inbox = await world.adapter.feedbackInboxState();
    const card = inbox.cards[0];
    assert.ok(card, 'a feedback note should exist');
    assert.ok(card.who.includes(speaker), `speaker (got "${card.who}")`);
    assert.equal(card.when, `Today · ${time}`);
    assert.equal(card.context, context);
  });

  define(/^the newest Inbox note is labeled as a mock transcript$/, async (world) => {
    const inbox = await world.adapter.feedbackInboxState();
    const card = inbox.cards[0];
    assert.ok(/Mock transcript/.test(card.meta), `transcript label (got "${card.meta}")`);
  });

  define(/^the parent plays Locke's feedback$/, async (world) => {
    world.lastResult = await world.adapter.playFeedback('f1');
  });

  define(/^feedback playback starts and offers Pause with elapsed time$/, async (world) => {
    const p = world.adapter.lastFeedbackPlay;
    assert.ok(p && p.playLabel === 'Pause feedback', 'play button should switch to Pause');
    assert.ok(/\d+:\d{2} \/ \d+:\d{2}/.test(p.duration), `elapsed/duration display (got "${p.duration}")`);
  });

  define(/^the parent copies the transcript of Locke's feedback$/, async (world) => {
    world.copy = await world.adapter.copyFeedbackTranscript('f1');
  });

  define(/^the copied transcript matches Locke's note and the button shows Copied$/, async (world) => {
    const c = world.copy;
    assert.ok(c && !c.fallbackOpen, 'should copy via the clipboard API when permitted');
    assert.ok(c.buttonText.includes('Copied'), `button text (got "${c.buttonText}")`);
    assert.ok(c.clipboard && c.clipboard.includes('When I finish math early'), `clipboard should contain the transcript (got "${c.clipboard}")`);
  });

  define(/^the parent sets Locke's feedback status to Planned$/, async (world) => {
    world.lastResult = await world.adapter.setFeedbackStatus('f1', 'planned');
  });

  define(/^Locke's feedback status shows Planned$/, async (world) => {
    const note = await world.adapter.feedbackNote('f1');
    assert.equal(note.status, 'Planned');
    assert.equal(note.activeStatus, 'Planned');
  });

  define(/^the browser blocks clipboard copy$/, async (world) => {
    await world.adapter.blockClipboardForFallback();
  });

  define(/^the parent taps Copy transcript on Locke's feedback$/, async (world) => {
    world.copy = await world.adapter.copyFeedbackTranscript('f1');
  });

  define(/^the copy fallback sheet shows the transcript selected in a textarea and explains the clipboard is blocked$/, async (world) => {
    const c = world.copy;
    assert.ok(c && c.fallbackOpen === true, 'fallback sheet should open');
    assert.equal(c.fallbackLabel, 'Copy transcript');
    assert.ok(c.fallbackText && c.fallbackText.includes('When I finish math early'), 'transcript should be in textarea');
    assert.equal(c.selectionStart, 0, 'text should be selected from start');
    assert.equal(c.selectionEnd, c.fallbackText.length, 'full text should be selected');
    assert.equal(c.focused, true, 'textarea should have focus');
    assert.ok(/blocked clipboard access/i.test(c.fallbackInstruction), 'should explain clipboard block');
  });

  define(/^the parent closes the copy fallback sheet$/, async (world) => {
    world.lastResult = await world.adapter.closeCopyFallback();
  });

  define(/^the copy fallback sheet closes$/, async (world) => {
    const open = await world.adapter.phoneOverlayOpen();
    assert.equal(open, false, 'fallback sheet should close');
  });

  define(/^the parent deletes Dad's feedback$/, async (world) => {
    world.lastResult = await world.adapter.deleteFeedback('f3');
  });

  define(/^Dad's feedback disappears from the Inbox with an Undo toast$/, async (world) => {
    const r = world.lastResult;
    assert.equal(r.exists, false, 'note should disappear from the Inbox');
    assert.ok(/Feedback deleted/.test(r.toast) && /Undo/.test(r.toast), `Undo toast (got "${r.toast}")`);
  });

  define(/^Dad's feedback is restored in the Inbox$/, async (world) => {
    const inbox = await world.adapter.feedbackInboxState();
    assert.ok(inbox.cards.some((c) => c.id === 'f3'), 'Dad note should be restored in the Inbox');
  });

  define(/^the Activity log shows an Undo action for deleted feedback$/, async (world) => {
    const more = await world.adapter.moreState();
    const entry = more.activity.find((a) => a.undoAction === 'undo-delete-feedback');
    assert.ok(entry, 'Activity log should offer Undo for deleted feedback');
    assert.ok(/Deleted Dad/i.test(entry.body), `activity text (got "${entry.body}")`);
  });

  define(/^the parent undoes the deleted feedback from the Activity log$/, async (world) => {
    world.lastResult = await world.adapter.activityUndoFirst('undo-delete-feedback');
  });

  /* ----------------------------- Notifications / undo / activity ----------------------------- */

  define(/^the iPad shows an Undo chip on its toast$/, async (world) => {
    const toasts = await world.adapter.ipadToastState();
    assert.ok(toasts.some((t) => t.action === 'Undo'), `iPad toast should offer Undo (got ${JSON.stringify(toasts)})`);
  });

  define(/^the phone shows a timing-change notification with an Undo action naming Locke$/, async (world) => {
    const banners = await world.adapter.phoneBanners();
    const b = banners.find((x) => x.title === 'Schedule changed');
    assert.ok(b, 'expected a Schedule changed notification');
    assert.equal(b.action, 'Undo', 'timing change push should offer Undo');
    assert.ok(b.body.includes('Locke') && b.body.includes('closed the gap'), `notification body (got "${b.body}")`);
  });

  define(/^the parent taps Undo on the phone notification$/, async (world) => {
    world.lastResult = await world.adapter.clickLatestBannerAction('Undo');
  });

  define(/^the phone Activity log records the undo$/, async (world) => {
    const entries = await world.adapter.activityMatches('Undid');
    assert.ok(entries.length > 0, 'Activity log should record the undo');
  });

  define(/^the parent opens Undo history on the iPad$/, async (world) => {
    world.history = await world.adapter.openIpadUndoHistory();
  });

  define(/^the Undo history lists "(.+)" with an Undo action$/, async (world, label) => {
    const entries = await world.adapter.ipadUndoHistory();
    const entry = entries.find((e) => e.label.includes(label) || e.text.includes(label));
    assert.ok(entry, `Undo history should list "${label}"`);
    assert.equal(entry.canUndo, true, 'entry should offer Undo');
  });

  define(/^someone undoes the latest timing change on the iPad$/, async (world) => {
    world.lastResult = await world.adapter.undoLatestIpadHistory();
  });

  define(/^the Undo history shows that timing change as undone$/, async (world) => {
    const entries = await world.adapter.ipadUndoHistory();
    assert.ok(entries.some((e) => e.undone === true), 'latest timing change should be marked undone');
  });

  define(/^the More tab shows notification rules for Admin and Parent for starts, completions, and timing changes with Undo, feedback only for Admin, and chores off$/, async (world) => {
    const more = await world.adapter.moreState();
    const titles = more.rules.map((r) => r.title).join(' | ');
    assert.ok(/Event starts · Admin & Parent/.test(titles), 'starts rule');
    assert.ok(/Event completions · Admin & Parent/.test(titles), 'completions rule');
    assert.ok(/Timing changes \(↑\/↓\) · Admin & Parent/.test(titles), 'timing changes rule');
    const timingRule = more.rules.find((r) => r.title.includes('Timing changes'));
    assert.ok(/Undo/.test(timingRule.detail), 'timing changes rule mentions Undo');
    assert.ok(/Verbal feedback · Admin only/.test(titles), 'feedback-only-Admin rule');
    assert.ok(/Chores & todos · off/.test(titles), 'chores off rule');
  });

  define(/^the Activity log includes entries from today, yesterday, and earlier than yesterday$/, async (world) => {
    const more = await world.adapter.moreState();
    const whens = more.activity.map((a) => a.when);
    assert.ok(whens.some((w) => w.startsWith('Today')), 'today entry');
    assert.ok(whens.some((w) => w.startsWith('Yesterday')), 'yesterday entry');
    assert.ok(whens.some((w) => w.startsWith('Monday')), 'earlier entry');
  });

  define(/^the (?:phone )?Activity log shows Ed's completion with actor and time$/, async (world) => {
    const entries = await world.adapter.activityMatches('Language Arts completed 18 min early');
    const entry = entries[0];
    assert.ok(entry, 'completion activity entry');
    assert.equal(entry.actor, 'Ed');
    assert.equal(entry.when, 'Today · 9:52 AM');
  });

  define(/^the (?:phone )?Activity log records Locke closing the gap$/, async (world) => {
    const entries = await world.adapter.activityMatches('Closed 8-min gap after Math');
    assert.ok(entries.length > 0, 'Activity log should record Locke closing the gap');
    assert.equal(entries[0].actor, 'Locke');
  });

  define(/^the (?:phone )?Activity log records Mom finishing "([^"]+)"$/, async (world, title) => {
    const entries = await world.adapter.activityMatches(`Finished “${title}”`);
    assert.ok(entries.some((e) => e.actor === 'Mom'), `Activity log should record Mom finishing ${title}`);
  });

  define(/^the parent taps Undo in the Activity log$/, async (world) => {
    world.lastResult = await world.adapter.activityUndoFirst();
  });

  define(/^the Activity log marks that shift as undone$/, async (world) => {
    const more = await world.adapter.moreState();
    const entry = more.activity.find((a) => a.body.includes('Shifted the day later by 5 min') && !a.body.includes('Undid:'));
    assert.ok(entry, 'shift activity entry');
    assert.ok(entry.undone === true || /undone/.test(entry.when), `shift entry should be marked undone (got ${JSON.stringify(entry)})`);
  });

  /* ----------------------------- PRD-2 editing boundary ----------------------------- */

  define(/^the iPad exposes no schedule editing, add-block, quick-offset, or mode-switch controls$/, async (world) => {
    const snap = await world.adapter.ipadControlsSnapshot();
    assert.equal(snap.hasEditTitle, false, 'no editing/add controls on iPad');
    assert.equal(snap.hasModeSwitch, false, 'no mode switch on iPad');
    assert.equal(snap.hasQuickOffset, false, 'no quick offset on iPad');
    assert.ok(snap.buttons.some((b) => b.action === 'open-feedback'), 'Feedback button present');
    assert.ok(snap.buttons.some((b) => b.action === 'open-undo'), 'Undo history button present');
  });

  define(/^the iPad still exposes check-off, gap or late, feedback, and undo controls$/, async (world) => {
    const snap = await world.adapter.ipadControlsSnapshot();
    assert.ok(snap.buttons.some((b) => b.action === 'complete-lane'), 'lane check-off control');
    assert.ok(snap.buttons.some((b) => b.action === 'close-lane-gap' || b.action === 'push-late'), 'gap/late control');
    assert.ok(snap.buttons.some((b) => b.action === 'open-feedback'), 'feedback control');
    assert.ok(snap.buttons.some((b) => b.action === 'open-undo'), 'undo history control');
  });

  define(/^the phone exposes schedule editing, quick offset, chore management, and feedback inbox controls$/, async (world) => {
    const snap = await world.adapter.phoneControlsSnapshot();
    assert.equal(snap.today.hasModeToggle, true, 'Today mode toggle');
    assert.equal(snap.today.hasAddBlock, true, 'Today Add block');
    assert.equal(snap.today.hasQuickOffsetChips, 6, 'Today quick offset chips');
    assert.equal(snap.chores.hasModeToggle, true, 'Chores mode toggle');
    assert.equal(snap.chores.hasAddChore, true, 'Chores Add chore');
    assert.equal(snap.chores.hasClearDone, true, 'Chores Clear Done');
    assert.equal(snap.chores.hasClearAll, true, 'Chores Clear all');
    assert.equal(snap.template.hasAddBlock, true, 'Template Add block');
    assert.ok(snap.tabs.includes('inbox'), 'Inbox tab');
  });
};
