'use strict';

/*
 * Step definitions for the Gherkin Contract.
 * Steps speak only the Contract vocabulary and call the capability adapter on the world.
 * A port can keep the .feature files unchanged and reimplement these steps against its
 * own adapter (Swift/XCUITest, Kotlin, .NET, web driver, etc.).
 */

const assert = require('node:assert/strict');

const EVENT_PATTERN = "(Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano Lesson|Piano|Lunch Bunch|Meet-up|Dentist|Piano Practice)";
const TIME_PATTERN = "(\\d{1,2}:\\d{2} (?:AM|PM))";
const TITLE_PATTERN = "(.+)";
const DATE_PATTERN = "((?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (?:January|February|March|April|May|June|July|August|September|October|November|December) \\d{1,2}(?:, \\d{4})?)";
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parseDate(text) {
  const m = /^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), ([A-Za-z]+) (\d{1,2})(?:, (\d{4}))?$/.exec(text.trim());
  if (!m) throw new Error(`Cannot parse date "${text}"`);
  const month = MONTHS.indexOf(m[1]);
  if (month === -1) throw new Error(`Cannot parse month "${m[1]}"`);
  const year = m[3] ? Number(m[3]) : 2026;
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(Number(m[2])).padStart(2, '0')}`;
}

function parseOrdinals(text) {
  const map = { '1st': 1, '2nd': 2, '3rd': 3, '4th': 4, '5th': 5 };
  return text.split(/\s*(?:,|&|and)\s*/).map((word) => {
    const n = map[word.trim()];
    if (!n) throw new Error(`Cannot parse ordinal "${word}" in "${text}"`);
    return n;
  });
}

function ownerLane(owner) {
  if (owner === 'everyone' || owner === 'Everyone') return 'everyone';
  return owner;
}

function parseTime(text) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(text.trim());
  if (!m) throw new Error(`Cannot parse time "${text}"`);
  let hour = Number(m[1]);
  const minute = Number(m[2]);
  const meridiem = m[3].toUpperCase();
  if (hour === 12) hour = 0;
  if (meridiem === 'PM') hour += 12;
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

async function assertEventAt(adapter, owner, title, startText, endText, scope = 'today') {
  const e = await adapter.event(owner, title, scope);
  assert.equal(e.start, parseTime(startText), `${title} start (got ${fmt(e.start)})`);
  assert.equal(e.end, parseTime(endText), `${title} end (got ${fmt(e.end)})`);
}

async function assertTime(adapter, owner, title, which, timeText, scope = 'today') {
  const e = await adapter.event(owner, title, scope);
  const actual = which === 'starts' ? e.start : e.end;
  assert.equal(actual, parseTime(timeText), `${owner}'s ${title} ${which} (got ${fmt(actual)})`);
}

function assertResult(result, expectedOk) {
  if (expectedOk) assert.equal(result.ok, true, result.error || 'expected operation to succeed');
  else assert.equal(result.ok, false, 'expected operation to be refused');
}

module.exports = function registerSteps(define) {
  /* ---------------------------- Given ---------------------------- */

  define(new RegExp(`^a fresh Wednesday school day starting at ${TIME_PATTERN}$`), async (world, time) => {
    await world.adapter.freshWednesday(parseTime(time));
  });

  define(new RegExp(`^the sample Wednesday school day is in progress at ${TIME_PATTERN}$`), async (world, time) => {
    await world.adapter.seedWednesday(parseTime(time));
  });

  define(new RegExp(`^the clock advances to ${TIME_PATTERN}$`), async (world, time) => {
    await world.adapter.setClock(parseTime(time));
  });

  /* ---------------------------- When ----------------------------- */

  define(new RegExp(`^(Locke|Ed) checks off ${EVENT_PATTERN} at ${TIME_PATTERN}$`), async (world, kid, title, time) => {
    world.lastResult = await world.adapter.checkOff(kid, title, { at: parseTime(time) });
  });

  define(new RegExp(`^(Locke|Ed|a parent) checks off the shared ${TITLE_PATTERN} at ${TIME_PATTERN}$`), async (world, actor, title, time) => {
    const by = actor === 'Locke' ? 'locke' : actor === 'Ed' ? 'ed' : 'parent';
    world.lastResult = await world.adapter.checkOff('everyone', title, { at: parseTime(time), by });
  });

  define(new RegExp(`^(Locke|Ed) closes the gap on ${EVENT_PATTERN}$`), async (world, kid, title) => {
    world.lastResult = await world.adapter.closeGap(kid, title);
  });

  define(new RegExp(`^someone closes the gap above ${TITLE_PATTERN}$`), async (world, title) => {
    world.lastResult = await world.adapter.closeGap('everyone', title);
  });

  define(new RegExp(`^someone pushes the late control on (Locke|Ed)'s ${EVENT_PATTERN}$`), async (world, kid, title) => {
    world.lastResult = await world.adapter.pushLate(kid, title);
  });

  define(new RegExp(`^someone pushes the late control on the shared ${TITLE_PATTERN}$`), async (world, title) => {
    world.lastResult = await world.adapter.pushLate('everyone', title);
  });

  define(/^the parent applies a family quick offset of ([+-]\d+) minutes$/, async (world, delta) => {
    world.lastResult = await world.adapter.quickOffset(Number(delta));
  });

  define(/^the parent applies a family quick offset of ([+-]\d+) minutes to the Weekdays plan$/, async (world, delta) => {
    world.lastResult = await world.adapter.quickOffset(Number(delta), { scope: 'weekdays' });
  });

  define(new RegExp(`^the parent drags (Locke|Ed)'s ${EVENT_PATTERN} to ${TIME_PATTERN}$`), async (world, kid, title, time) => {
    world.lastResult = await world.adapter.flowDrag(kid, title, parseTime(time));
  });

  define(new RegExp(`^the parent drags (Locke|Ed)'s ${EVENT_PATTERN} to ${TIME_PATTERN} and chooses also update the Weekdays plan$`), async (world, kid, title, time) => {
    world.lastResult = await world.adapter.flowDrag(kid, title, parseTime(time), { alsoUpdateSource: true });
  });

  define(new RegExp(`^the parent drags (Locke|Ed)'s ${EVENT_PATTERN} on the Weekdays plan to ${TIME_PATTERN}$`), async (world, kid, title, time) => {
    world.lastResult = await world.adapter.flowDrag(kid, title, parseTime(time), { scope: 'weekdays' });
  });

  define(new RegExp(`^the parent drags the Everyone event ((?:(?! on the ).)+) to ${TIME_PATTERN}$`), async (world, title, time) => {
    world.lastResult = await world.adapter.flowDrag('everyone', title, parseTime(time));
  });

  define(new RegExp(`^the parent drags the Everyone event ${TITLE_PATTERN} on the ${DATE_PATTERN} plan to ${TIME_PATTERN}$`), async (world, title, date, time) => {
    world.lastResult = await world.adapter.flowDrag('everyone', title, parseTime(time), { scope: parseDate(date) });
  });

  define(new RegExp(`^the parent previews dragging the Everyone event ${TITLE_PATTERN} on the ${DATE_PATTERN} plan to ${TIME_PATTERN}$`), async (world, title, date, time) => {
    world.lastResult = await world.adapter.previewFlowDragOnDate('everyone', title, parseDate(date), parseTime(time));
  });

  define(new RegExp(`^the parent resizes (Locke|Ed)'s ${EVENT_PATTERN} to (\\d+) minutes$`), async (world, kid, title, minutes) => {
    world.lastResult = await world.adapter.flowResize(kid, title, Number(minutes));
  });

  define(new RegExp(`^the parent resizes (Locke|Ed)'s ${EVENT_PATTERN} to (\\d+) minutes on the Weekdays plan$`), async (world, kid, title, minutes) => {
    world.lastResult = await world.adapter.flowResize(kid, title, Number(minutes), { scope: 'weekdays' });
  });

  define(new RegExp(`^the parent resizes the Everyone event ${TITLE_PATTERN} to (\\d+) minutes$`), async (world, title, minutes) => {
    world.lastResult = await world.adapter.flowResize('everyone', title, Number(minutes));
  });

  define(new RegExp(`^the parent retimes (Locke|Ed)'s ${EVENT_PATTERN} to start at ${TIME_PATTERN}$`), async (world, kid, title, time) => {
    world.lastResult = await world.adapter.retime(kid, title, parseTime(time));
  });

  define(/^the parent skips (.+) (closing|leaving) the gap$/, async (world, title, mode) => {
    const sharedTitles = ['Lunch', 'Star Wars', 'Family Hike', 'Play Outside'];
    if (!sharedTitles.includes(title)) throw new Error(`Use "Locke's"/"Ed's" form for skipping "${title}"`);
    world.lastResult = await world.adapter.skip('everyone', title, { keepGap: mode === 'leaving' });
  });

  define(/^the parent skips (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano) (closing|leaving) the gap$/, async (world, kid, title, mode) => {
    world.lastResult = await world.adapter.skip(kid, title, { keepGap: mode === 'leaving' });
  });

  define(new RegExp(`^the parent adds a block "(.+)" for (Everyone|Locke|Ed) at ${TIME_PATTERN} for (\\d+) minutes$`), async (world, title, owner, time, minutes) => {
    world.lastResult = await world.adapter.addBlock({
      title,
      owner,
      start: parseTime(time),
      duration: Number(minutes),
    });
  });

  define(/^the parent later chooses also update the Weekdays plan$/, async (world) => {
    world.lastResult = await world.adapter.updateSourceFromLastEdit();
  });

  define(/^the parent later chooses also update the Wednesday plan$/, async (world) => {
    world.lastResult = await world.adapter.updateSourceFromLastEdit();
  });

  define(/^today is rebuilt from the resolved Wednesday plan$/, async (world) => {
    world.lastResult = await world.adapter.rebuildToday();
  });

  define(new RegExp(`^the parent adds a one-off event "(.+)" for (Everyone|Locke|Ed) on ${DATE_PATTERN} at ${TIME_PATTERN} for (\\d+) minutes$`), async (world, title, owner, date, time, minutes) => {
    world.lastResult = await world.adapter.addDayEvent({
      date: parseDate(date), title, owner: ownerLane(owner), start: parseTime(time), duration: Number(minutes), recurrence: null,
    });
  });

  define(new RegExp(`^the parent adds a weekly event "(.+)" for (Everyone|Locke|Ed) on ${DATE_PATTERN} at ${TIME_PATTERN} for (\\d+) minutes$`), async (world, title, owner, date, time, minutes) => {
    world.lastResult = await world.adapter.addDayEvent({
      date: parseDate(date), title, owner: ownerLane(owner), start: parseTime(time), duration: Number(minutes),
      recurrence: { type: 'weekly', interval: 1 },
    });
  });

  define(new RegExp(`^the parent adds an event "(.+)" for (Everyone|Locke|Ed) on ${DATE_PATTERN} at ${TIME_PATTERN} for (\\d+) minutes recurring every (\\d+) weeks$`), async (world, title, owner, date, time, minutes, weeks) => {
    world.lastResult = await world.adapter.addDayEvent({
      date: parseDate(date), title, owner: ownerLane(owner), start: parseTime(time), duration: Number(minutes),
      recurrence: { type: 'weekly', interval: Number(weeks) },
    });
  });

  define(new RegExp(`^the parent adds a recurring event "(.+)" for (Everyone|Locke|Ed) on ${DATE_PATTERN} at ${TIME_PATTERN} for (\\d+) minutes on the ((?:1st|2nd|3rd|4th|5th)(?:(?:,|&| and) (?:1st|2nd|3rd|4th|5th))*) weekday of the month$`), async (world, title, owner, date, time, minutes, ordinals) => {
    world.lastResult = await world.adapter.addDayEvent({
      date: parseDate(date), title, owner: ownerLane(owner), start: parseTime(time), duration: Number(minutes),
      recurrence: { type: 'nth', ordinals: parseOrdinals(ordinals) },
    });
  });

  /* ---------------------------- Then ----------------------------- */

  define(/^the schedule is valid$/, async (world) => {
    assert.equal(await world.adapter.scheduleValid('today'), true, 'today schedule should be valid');
  });

  define(/^the Weekdays plan is valid$/, async (world) => {
    assert.equal(await world.adapter.scheduleValid('weekdays'), true, 'Weekdays plan should be valid');
  });

  define(new RegExp(`^the plan for ${DATE_PATTERN} is valid$`), async (world, date) => {
    const dateIso = parseDate(date);
    assert.equal(await world.adapter.scheduleValid(dateIso), true, `plan for ${date} should be valid`);
  });

  define(new RegExp(`^the template day tabs start on ${DATE_PATTERN} and list 7 days through ${DATE_PATTERN}$`), async (world, start, end) => {
    const tabs = await world.adapter.dayTabs();
    assert.equal(tabs.length, 7, 'template should show today plus the next six days');
    assert.equal(tabs[0], parseDate(start), 'first tab should be today');
    assert.equal(tabs[tabs.length - 1], parseDate(end), 'last tab should be the seventh day');
  });

  define(new RegExp(`^the plan for ${DATE_PATTERN} includes (.+) for (Everyone|Locke|Ed)$`), async (world, date, title, owner) => {
    const dateIso = parseDate(date);
    assert.equal(await world.adapter.hasEventOnDate(ownerLane(owner), title, dateIso), true, `expected ${title} for ${owner} on ${date}`);
  });

  define(new RegExp(`^the plan for ${DATE_PATTERN} does not include (.+) for (Everyone|Locke|Ed)$`), async (world, date, title, owner) => {
    const dateIso = parseDate(date);
    assert.equal(await world.adapter.hasEventOnDate(ownerLane(owner), title, dateIso), false, `did not expect ${title} for ${owner} on ${date}`);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} on the ${DATE_PATTERN} plan is read-only$`), async (world, kid, title, date) => {
    const e = await world.adapter.eventOnDate(kid, title, parseDate(date));
    assert.equal(e.readOnly, true, `${kid}'s ${title} on ${date} should be read-only`);
    assert.equal(e.inherited, true, `${kid}'s ${title} on ${date} should be inherited from Weekdays`);
  });

  define(new RegExp(`^the plan for ${DATE_PATTERN} does not include (Locke|Ed)'s ${EVENT_PATTERN}$`), async (world, date, kid, title) => {
    const dateIso = parseDate(date);
    assert.equal(await world.adapter.hasEventOnDate(kid, title, dateIso), false, `did not expect ${kid}'s ${title} on ${date}`);
  });

  define(new RegExp(`^the Weekdays plan does not include (Locke|Ed)'s ${EVENT_PATTERN}$`), async (world, kid, title) => {
    assert.equal(await world.adapter.hasEvent(kid, title, 'weekdays'), false, `did not expect ${kid}'s ${title} in the Weekdays plan`);
  });

  define(/^the family includes kids Locke and Ed and parents Mom and Dad$/, async (world) => {
    assert.deepEqual(await world.adapter.familyNames(), { locke: 'Locke', ed: 'Ed', mom: 'Mom', dad: 'Dad' });
  });

  define(/^the (Locke|Ed) lane has blocks (.+)$/, async (world, kid, list) => {
    const expected = list.split(/,\s*/).map((s) => s.replace(/^and\s+/, '').trim());
    const actual = await world.adapter.titlesFor(kid, 'today');
    for (const title of expected) assert.ok(actual.includes(title), `${kid}'s lane should include "${title}"`);
  });

  define(/^the Everyone events include (.+)$/, async (world, list) => {
    const expected = list.split(/,\s*/).map((s) => s.replace(/^and\s+/, '').trim());
    const actual = await world.adapter.titlesFor('everyone', 'today');
    for (const title of expected) assert.ok(actual.includes(title), `Everyone events should include "${title}"`);
  });

  define(new RegExp(`^${TITLE_PATTERN} is an Everyone event lasting (\\d+) minutes$`), async (world, title, minutes) => {
    assert.equal((await world.adapter.event('everyone', title)).duration, Number(minutes));
  });

  define(new RegExp(`^${TITLE_PATTERN} is an Everyone event from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, title, start, end) => {
    await assertEventAt(world.adapter, 'everyone', title, start, end);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} is from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, kid, title, start, end) => {
    await assertEventAt(world.adapter, kid, title, start, end);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} is fixed from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, kid, title, start, end) => {
    const e = await world.adapter.event(kid, title);
    assert.equal(e.pinned, true, `${kid}'s ${title} should be pinned`);
    await assertEventAt(world.adapter, kid, title, start, end);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} is fixed from ${TIME_PATTERN} to ${TIME_PATTERN} on the Weekdays plan$`), async (world, kid, title, start, end) => {
    const e = await world.adapter.event(kid, title, 'weekdays');
    assert.equal(e.pinned, true, `${kid}'s ${title} should be pinned on the Weekdays plan`);
    await assertEventAt(world.adapter, kid, title, start, end, 'weekdays');
  });

  define(new RegExp(`^on the Weekdays plan, (Locke|Ed)'s ${EVENT_PATTERN} is from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, kid, title, start, end) => {
    await assertEventAt(world.adapter, kid, title, start, end, 'weekdays');
  });

  define(new RegExp(`^on the Weekdays plan, the Everyone event ${TITLE_PATTERN} is from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, title, start, end) => {
    await assertEventAt(world.adapter, 'everyone', title, start, end, 'weekdays');
  });

  define(new RegExp(`^on the ${DATE_PATTERN} plan, (Locke|Ed)'s ${EVENT_PATTERN} is from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, date, kid, title, start, end) => {
    await assertEventAt(world.adapter, kid, title, start, end, parseDate(date));
  });

  define(new RegExp(`^on the ${DATE_PATTERN} plan, (Locke|Ed)'s ${EVENT_PATTERN} (starts|ends) at ${TIME_PATTERN}$`), async (world, date, kid, title, which, time) => {
    await assertTime(world.adapter, kid, title, which, time, parseDate(date));
  });

  define(new RegExp(`^on the ${DATE_PATTERN} plan, the Everyone event ${TITLE_PATTERN} is from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, date, title, start, end) => {
    await assertEventAt(world.adapter, 'everyone', title, start, end, parseDate(date));
  });

  define(new RegExp(`^on the ${DATE_PATTERN} plan, the Everyone event ${TITLE_PATTERN} (starts|ends) at ${TIME_PATTERN}$`), async (world, date, title, which, time) => {
    await assertTime(world.adapter, 'everyone', title, which, time, parseDate(date));
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} (starts|ends) at ${TIME_PATTERN}$`), async (world, kid, title, which, time) => {
    await assertTime(world.adapter, kid, title, which, time);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} (starts|ends) at ${TIME_PATTERN} on the Weekdays plan$`), async (world, kid, title, which, time) => {
    await assertTime(world.adapter, kid, title, which, time, 'weekdays');
  });

  define(new RegExp(`^the Everyone event ${TITLE_PATTERN} (starts|ends) at ${TIME_PATTERN}$`), async (world, title, which, time) => {
    await assertTime(world.adapter, 'everyone', title, which, time);
  });

  define(new RegExp(`^the Everyone event ${TITLE_PATTERN} (starts|ends) at ${TIME_PATTERN} on the Weekdays plan$`), async (world, title, which, time) => {
    await assertTime(world.adapter, 'everyone', title, which, time, 'weekdays');
  });

  define(new RegExp(`^on the Weekdays plan, (Locke|Ed)'s ${EVENT_PATTERN} is fixed from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, kid, title, start, end) => {
    const e = await world.adapter.event(kid, title, 'weekdays');
    assert.equal(e.pinned, true, `${kid}'s ${title} should be pinned on the Weekdays plan`);
    await assertEventAt(world.adapter, kid, title, start, end, 'weekdays');
  });

  define(new RegExp(`^the preview shows the Everyone event ${TITLE_PATTERN} on the ${DATE_PATTERN} plan is from ${TIME_PATTERN} to ${TIME_PATTERN}$`), async (world, title, date, start, end) => {
    const e = await world.adapter.previewEventOnDate('everyone', title, parseDate(date));
    assert.equal(e.start, parseTime(start), `${title} preview start (got ${fmt(e.start)})`);
    assert.equal(e.end, parseTime(end), `${title} preview end (got ${fmt(e.end)})`);
  });

  define(new RegExp(`^${TITLE_PATTERN} is done at ${TIME_PATTERN}$`), async (world, title, time) => {
    const e = await world.adapter.event('everyone', title);
    assert.equal(e.status, 'done');
    assert.equal(e.doneAt, parseTime(time));
  });

  define(/^the gap control on (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano) shows (\d+) minutes$/, async (world, kid, title, minutes) => {
    const gap = await world.adapter.gapControl(kid, title);
    assert.ok(gap, `expected a gap control on ${kid}'s ${title}`);
    assert.equal(gap.minutes, Number(minutes));
  });

  define(new RegExp(`^the gap control above ${TITLE_PATTERN} shows (\\d+) minutes$`), async (world, title, minutes) => {
    const gap = await world.adapter.gapControl('everyone', title);
    assert.ok(gap, `expected a shared gap control above ${title}`);
    assert.equal(gap.minutes, Number(minutes));
  });

  define(/^there is no gap control on (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano)$/, async (world, kid, title) => {
    assert.equal(await world.adapter.gapControl(kid, title), null);
  });

  define(/^the late control on (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano) shows (\d+) minutes$/, async (world, kid, title, minutes) => {
    const over = await world.adapter.lateOverrun(kid, title);
    assert.ok(over, `expected a late control on ${kid}'s ${title}`);
    assert.equal(over.minutes, Number(minutes));
  });

  define(new RegExp(`^the late control on the Everyone event ${TITLE_PATTERN} shows (\\d+) minutes$`), async (world, title, minutes) => {
    const over = await world.adapter.lateOverrun('everyone', title);
    assert.ok(over, `expected a late control on ${title}`);
    assert.equal(over.minutes, Number(minutes));
  });

  define(/^the operation succeeds$/, async (world) => {
    assertResult(world.lastResult, true);
  });

  define(/^the operation is refused$/, async (world) => {
    assertResult(world.lastResult, false);
  });

  define(/^the refusal reason is "(.+)"$/, async (world, reason) => {
    assert.equal(world.lastResult.invalidReason, reason);
  });

  define(/^the change moved no Everyone events$/, async (world) => {
    assert.deepEqual(world.lastResult.movedEveryoneIds || [], []);
  });

  define(/^the change includes adding "(.+)" for (Locke|Ed|Everyone)$/, async (world, title, owner) => {
    assert.equal(await world.adapter.hasEvent(owner, title), true, `expected ${owner} to have "${title}"`);
  });

  /* Browser/UI capability steps live in a sibling module to keep the core vocabulary lean. */
  try {
    require('./web-steps.js')(define);
  } catch (err) {
    if (!err || err.code !== 'MODULE_NOT_FOUND' || !/web-steps\.js/.test(err.message)) throw err;
  }
};
