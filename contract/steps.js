'use strict';

/*
 * Step definitions for the Gherkin Contract.
 * Steps speak only the Contract vocabulary and call the capability adapter on the world.
 * A port can keep the .feature files unchanged and reimplement these steps against its
 * own adapter (Swift/XCUITest, Kotlin, .NET, web driver, etc.).
 */

const assert = require('node:assert/strict');

const EVENT_PATTERN = "(Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano)";
const TIME_PATTERN = "(\\d{1,2}:\\d{2} (?:AM|PM))";
const TITLE_PATTERN = "(.+)";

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

function assertEventAt(adapter, owner, title, startText, endText, scope = 'today') {
  const e = adapter.event(owner, title, scope);
  assert.equal(e.start, parseTime(startText), `${title} start (got ${fmt(e.start)})`);
  assert.equal(e.end, parseTime(endText), `${title} end (got ${fmt(e.end)})`);
}

function assertTime(adapter, owner, title, which, timeText, scope = 'today') {
  const e = adapter.event(owner, title, scope);
  const actual = which === 'starts' ? e.start : e.end;
  assert.equal(actual, parseTime(timeText), `${owner}'s ${title} ${which} (got ${fmt(actual)})`);
}

function assertResult(result, expectedOk) {
  if (expectedOk) assert.equal(result.ok, true, result.error || 'expected operation to succeed');
  else assert.equal(result.ok, false, 'expected operation to be refused');
}

module.exports = function registerSteps(define) {
  /* ---------------------------- Given ---------------------------- */

  define(new RegExp(`^a fresh Wednesday school day starting at ${TIME_PATTERN}$`), (world, time) => {
    world.adapter.freshWednesday(parseTime(time));
  });

  define(new RegExp(`^the sample Wednesday school day is in progress at ${TIME_PATTERN}$`), (world, time) => {
    world.adapter.seedWednesday(parseTime(time));
  });

  define(new RegExp(`^the clock advances to ${TIME_PATTERN}$`), (world, time) => {
    world.adapter.setClock(parseTime(time));
  });

  /* ---------------------------- When ----------------------------- */

  define(new RegExp(`^(Locke|Ed) checks off ${EVENT_PATTERN} at ${TIME_PATTERN}$`), (world, kid, title, time) => {
    world.lastResult = world.adapter.checkOff(kid, title, { at: parseTime(time) });
  });

  define(new RegExp(`^(Locke|Ed|a parent) checks off the shared ${TITLE_PATTERN} at ${TIME_PATTERN}$`), (world, actor, title, time) => {
    const by = actor === 'Locke' ? 'locke' : actor === 'Ed' ? 'ed' : 'parent';
    world.lastResult = world.adapter.checkOff('everyone', title, { at: parseTime(time), by });
  });

  define(new RegExp(`^(Locke|Ed) closes the gap on ${EVENT_PATTERN}$`), (world, kid, title) => {
    world.lastResult = world.adapter.closeGap(kid, title);
  });

  define(new RegExp(`^someone closes the gap above ${TITLE_PATTERN}$`), (world, title) => {
    world.lastResult = world.adapter.closeGap('everyone', title);
  });

  define(new RegExp(`^someone pushes the late control on (Locke|Ed)'s ${EVENT_PATTERN}$`), (world, kid, title) => {
    world.lastResult = world.adapter.pushLate(kid, title);
  });

  define(new RegExp(`^someone pushes the late control on the shared ${TITLE_PATTERN}$`), (world, title) => {
    world.lastResult = world.adapter.pushLate('everyone', title);
  });

  define(/^the parent applies a family quick offset of ([+-]\d+) minutes$/, (world, delta) => {
    world.lastResult = world.adapter.quickOffset(Number(delta));
  });

  define(/^the parent applies a family quick offset of ([+-]\d+) minutes to the Wednesday template$/, (world, delta) => {
    world.lastResult = world.adapter.quickOffset(Number(delta), { scope: 'template' });
  });

  define(new RegExp(`^the parent drags (Locke|Ed)'s ${EVENT_PATTERN} to ${TIME_PATTERN}$`), (world, kid, title, time) => {
    world.lastResult = world.adapter.flowDrag(kid, title, parseTime(time));
  });

  define(new RegExp(`^the parent drags (Locke|Ed)'s ${EVENT_PATTERN} to ${TIME_PATTERN} and chooses also update the Wednesday template$`), (world, kid, title, time) => {
    world.lastResult = world.adapter.flowDrag(kid, title, parseTime(time), { alsoUpdateTemplate: true });
  });

  define(new RegExp(`^the parent drags (Locke|Ed)'s ${EVENT_PATTERN} on the Wednesday template to ${TIME_PATTERN}$`), (world, kid, title, time) => {
    world.lastResult = world.adapter.flowDrag(kid, title, parseTime(time), { scope: 'template' });
  });

  define(new RegExp(`^the parent drags the Everyone event ${TITLE_PATTERN} to ${TIME_PATTERN}$`), (world, title, time) => {
    world.lastResult = world.adapter.flowDrag('everyone', title, parseTime(time));
  });

  define(new RegExp(`^the parent resizes (Locke|Ed)'s ${EVENT_PATTERN} to (\\d+) minutes$`), (world, kid, title, minutes) => {
    world.lastResult = world.adapter.flowResize(kid, title, Number(minutes));
  });

  define(new RegExp(`^the parent resizes (Locke|Ed)'s ${EVENT_PATTERN} to (\\d+) minutes on the Wednesday template$`), (world, kid, title, minutes) => {
    world.lastResult = world.adapter.flowResize(kid, title, Number(minutes), { scope: 'template' });
  });

  define(new RegExp(`^the parent resizes the Everyone event ${TITLE_PATTERN} to (\\d+) minutes$`), (world, title, minutes) => {
    world.lastResult = world.adapter.flowResize('everyone', title, Number(minutes));
  });

  define(new RegExp(`^the parent retimes (Locke|Ed)'s ${EVENT_PATTERN} to start at ${TIME_PATTERN}$`), (world, kid, title, time) => {
    world.lastResult = world.adapter.retime(kid, title, parseTime(time));
  });

  define(/^the parent skips (.+) (closing|leaving) the gap$/, (world, title, mode) => {
    const sharedTitles = ['Lunch', 'Star Wars', 'Family Hike', 'Play Outside'];
    if (!sharedTitles.includes(title)) throw new Error(`Use "Locke's"/"Ed's" form for skipping "${title}"`);
    world.lastResult = world.adapter.skip('everyone', title, { keepGap: mode === 'leaving' });
  });

  define(/^the parent skips (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano) (closing|leaving) the gap$/, (world, kid, title, mode) => {
    world.lastResult = world.adapter.skip(kid, title, { keepGap: mode === 'leaving' });
  });

  define(new RegExp(`^the parent adds a block "(.+)" for (Everyone|Locke|Ed) at ${TIME_PATTERN} for (\\d+) minutes$`), (world, title, owner, time, minutes) => {
    world.lastResult = world.adapter.addBlock({
      title,
      owner,
      start: parseTime(time),
      duration: Number(minutes),
    });
  });

  define(/^the parent later chooses also update the Wednesday template$/, (world) => {
    world.lastResult = world.adapter.updateTemplateFromLastEdit();
  });

  /* ---------------------------- Then ----------------------------- */

  define(/^the schedule is valid$/, (world) => {
    assert.equal(world.adapter.scheduleValid('today'), true, 'today schedule should be valid');
  });

  define(/^the Wednesday template is valid$/, (world) => {
    assert.equal(world.adapter.scheduleValid('template'), true, 'template schedule should be valid');
  });

  define(/^the family includes kids Locke and Ed and parents Mom and Dad$/, (world) => {
    assert.deepEqual(world.adapter.familyNames(), { locke: 'Locke', ed: 'Ed', mom: 'Mom', dad: 'Dad' });
  });

  define(/^the (Locke|Ed) lane has blocks (.+)$/, (world, kid, list) => {
    const expected = list.split(/,\s*/).map((s) => s.replace(/^and\s+/, '').trim());
    const actual = world.adapter.titlesFor(kid, 'today');
    for (const title of expected) assert.ok(actual.includes(title), `${kid}'s lane should include "${title}"`);
  });

  define(/^the Everyone events include (.+)$/, (world, list) => {
    const expected = list.split(/,\s*/).map((s) => s.replace(/^and\s+/, '').trim());
    const actual = world.adapter.titlesFor('everyone', 'today');
    for (const title of expected) assert.ok(actual.includes(title), `Everyone events should include "${title}"`);
  });

  define(new RegExp(`^${TITLE_PATTERN} is an Everyone event lasting (\\d+) minutes$`), (world, title, minutes) => {
    assert.equal(world.adapter.event('everyone', title).duration, Number(minutes));
  });

  define(new RegExp(`^${TITLE_PATTERN} is an Everyone event from ${TIME_PATTERN} to ${TIME_PATTERN}$`), (world, title, start, end) => {
    assertEventAt(world.adapter, 'everyone', title, start, end);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} is from ${TIME_PATTERN} to ${TIME_PATTERN}$`), (world, kid, title, start, end) => {
    assertEventAt(world.adapter, kid, title, start, end);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} is fixed from ${TIME_PATTERN} to ${TIME_PATTERN}$`), (world, kid, title, start, end) => {
    const e = world.adapter.event(kid, title);
    assert.equal(e.pinned, true, `${kid}'s ${title} should be pinned`);
    assertEventAt(world.adapter, kid, title, start, end);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} is fixed from ${TIME_PATTERN} to ${TIME_PATTERN} on the Wednesday template$`), (world, kid, title, start, end) => {
    const e = world.adapter.event(kid, title, 'template');
    assert.equal(e.pinned, true, `${kid}'s ${title} should be pinned on the template`);
    assertEventAt(world.adapter, kid, title, start, end, 'template');
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} (starts|ends) at ${TIME_PATTERN}$`), (world, kid, title, which, time) => {
    assertTime(world.adapter, kid, title, which, time);
  });

  define(new RegExp(`^(Locke|Ed)'s ${EVENT_PATTERN} (starts|ends) at ${TIME_PATTERN} on the Wednesday template$`), (world, kid, title, which, time) => {
    assertTime(world.adapter, kid, title, which, time, 'template');
  });

  define(new RegExp(`^the Everyone event ${TITLE_PATTERN} (starts|ends) at ${TIME_PATTERN}$`), (world, title, which, time) => {
    assertTime(world.adapter, 'everyone', title, which, time);
  });

  define(new RegExp(`^the Everyone event ${TITLE_PATTERN} (starts|ends) at ${TIME_PATTERN} on the Wednesday template$`), (world, title, which, time) => {
    assertTime(world.adapter, 'everyone', title, which, time, 'template');
  });

  define(new RegExp(`^${TITLE_PATTERN} is done at ${TIME_PATTERN}$`), (world, title, time) => {
    const e = world.adapter.event('everyone', title);
    assert.equal(e.status, 'done');
    assert.equal(e.doneAt, parseTime(time));
  });

  define(/^the gap control on (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano) shows (\d+) minutes$/, (world, kid, title, minutes) => {
    const gap = world.adapter.gapControl(kid, title);
    assert.ok(gap, `expected a gap control on ${kid}'s ${title}`);
    assert.equal(gap.minutes, Number(minutes));
  });

  define(new RegExp(`^the gap control above ${TITLE_PATTERN} shows (\\d+) minutes$`), (world, title, minutes) => {
    const gap = world.adapter.gapControl('everyone', title);
    assert.ok(gap, `expected a shared gap control above ${title}`);
    assert.equal(gap.minutes, Number(minutes));
  });

  define(/^there is no gap control on (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano)$/, (world, kid, title) => {
    assert.equal(world.adapter.gapControl(kid, title), null);
  });

  define(/^the late control on (Locke|Ed)'s (Math|Language Arts|Typing|Personal Reading|Handwriting|Scripture Study|Duolingo|Piano) shows (\d+) minutes$/, (world, kid, title, minutes) => {
    const over = world.adapter.lateOverrun(kid, title);
    assert.ok(over, `expected a late control on ${kid}'s ${title}`);
    assert.equal(over.minutes, Number(minutes));
  });

  define(new RegExp(`^the late control on the Everyone event ${TITLE_PATTERN} shows (\\d+) minutes$`), (world, title, minutes) => {
    const over = world.adapter.lateOverrun('everyone', title);
    assert.ok(over, `expected a late control on ${title}`);
    assert.equal(over.minutes, Number(minutes));
  });

  define(/^the operation succeeds$/, (world) => {
    assertResult(world.lastResult, true);
  });

  define(/^the operation is refused$/, (world) => {
    assertResult(world.lastResult, false);
  });

  define(/^the refusal reason is "(.+)"$/, (world, reason) => {
    assert.equal(world.lastResult.invalidReason, reason);
  });

  define(/^the change moved no Everyone events$/, (world) => {
    assert.deepEqual(world.lastResult.movedEveryoneIds || [], []);
  });

  define(/^the change includes adding "(.+)" for (Locke|Ed|Everyone)$/, (world, title, owner) => {
    assert.equal(world.adapter.hasEvent(owner, title), true, `expected ${owner} to have "${title}"`);
  });
};
