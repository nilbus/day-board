/* Quick regression tests for the mockup scheduling engine.
 * Run: node tests/engine.test.js
 */
const assert = require('node:assert/strict');
const E = require('../engine.js');

function seed() { return E.createSeedData(); }
function block(blocks, id) { return blocks.find((b) => b.id === id); }
function t(blocks, id) { const b = block(blocks, id); return [b.start, b.start + b.duration]; }

// Seed is valid, uses the real names/subjects, and exposes the demo's two gap controls.
{
  const d = seed();
  assert.equal(E.validateSchedule(d.todayBlocks).ok, true);
  assert.equal(block(d.todayBlocks, 'outside').title, 'Play Outside');
  assert.equal(block(d.todayBlocks, 'locke-math').title, 'Math');
  assert.equal(block(d.todayBlocks, 'ed-la').title, 'Language Arts');
  assert.equal(block(d.todayBlocks, 'locke-reading').title, 'Personal Reading');
  assert.equal(block(d.todayBlocks, 'ed-duolingo').title, 'Duolingo');
  assert.equal(block(d.todayBlocks, 'ed-piano').title, 'Piano');
  assert.equal(block(d.todayBlocks, 'locke-hand').title, 'Handwriting');
  assert.equal(block(d.todayBlocks, 'ed-scripture').title, 'Scripture Study');
  assert.equal(block(d.todayBlocks, 'starwars').title, 'Star Wars');
  assert.equal(block(d.todayBlocks, 'starwars').duration, 120);
  assert.deepEqual(E.getLaneGap(d.todayBlocks, 'locke-math', d.simNow).remaining, 8);
  assert.equal(E.getSharedPreGap(d.todayBlocks, d.simNow).hike.delta, 15);
  assert.equal(E.getLaneGap(d.todayBlocks, 'outside', d.simNow), null);
}

// Closing Locke's gap pulls only Locke's lane, and only up to the next barrier.
{
  const d = seed();
  const r = E.closeLaneGap(d.todayBlocks, 'locke-math', d.simNow);
  assert.equal(r.ok, true);
  assert.equal(r.delta, 8);
  assert.equal(E.validateSchedule(r.blocks).ok, true);
  assert.deepEqual(t(r.blocks, 'locke-la'), [592, 637]);
  assert.deepEqual(t(r.blocks, 'locke-typing'), [637, 667]);
  assert.deepEqual(t(r.blocks, 'hike'), [690, 750]);
  assert.deepEqual(t(r.blocks, 'ed-la'), [560, 610]);
  assert.deepEqual(t(r.blocks, 'locke-scripture'), [840, 870]);
  assert.deepEqual(t(r.blocks, 'ed-piano'), [840, 870]);
}

// Shared-event gap ↑ moves the event and both lanes' following segment up to the pins.
{
  const d = seed();
  const r = E.closeSharedGap(d.todayBlocks, 'hike', d.simNow);
  assert.equal(r.ok, true);
  assert.equal(r.delta, 15);
  assert.equal(E.validateSchedule(r.blocks).ok, true);
  assert.deepEqual(t(r.blocks, 'hike'), [675, 735]);
  assert.deepEqual(t(r.blocks, 'lunch'), [735, 765]);
  assert.deepEqual(t(r.blocks, 'locke-reading'), [765, 795]);
  assert.deepEqual(t(r.blocks, 'ed-duolingo'), [765, 795]);
  assert.deepEqual(t(r.blocks, 'locke-scripture'), [840, 870]);
  assert.deepEqual(t(r.blocks, 'locke-hand'), [870, 915]);
  assert.deepEqual(t(r.blocks, 'ed-scripture'), [870, 915]);
  assert.deepEqual(t(r.blocks, 'starwars'), [915, 1035]);
}

// Family-wide quick offsets: active blocks extend, future blocks move, pins stay.
{
  const d = seed();
  const later = E.applyQuickOffset(d.todayBlocks, 15, { simNow: d.simNow });
  assert.equal(later.ok, true);
  assert.equal(E.validateSchedule(later.blocks).ok, true);
  assert.equal(block(later.blocks, 'ed-la').duration, 65);
  assert.deepEqual(t(later.blocks, 'locke-la'), [615, 660]);
  assert.deepEqual(t(later.blocks, 'hike'), [705, 765]);
  assert.deepEqual(t(later.blocks, 'locke-scripture'), [840, 870]);
  assert.deepEqual(t(later.blocks, 'locke-hand'), [885, 930]);
  assert.deepEqual(t(later.blocks, 'ed-scripture'), [885, 930]);
  assert.deepEqual(t(later.blocks, 'starwars'), [930, 1050]);

  const earlier = E.applyQuickOffset(d.todayBlocks, -15, { simNow: d.simNow });
  assert.equal(earlier.ok, true);
  assert.equal(E.validateSchedule(earlier.blocks).ok, true);
  assert.deepEqual(t(earlier.blocks, 'locke-la'), [592, 637]);
  assert.deepEqual(t(earlier.blocks, 'hike'), [675, 735]);
  assert.deepEqual(t(earlier.blocks, 'ed-math'), [610, 655]); // can't move before active Language Arts ends
  assert.deepEqual(t(earlier.blocks, 'ed-piano'), [840, 870]);
}

// Early completion opens a gap; the next block start expires it.
{
  const d = seed();
  const c = E.completeBlock(d.todayBlocks, 'ed-la', 'ed', 594);
  assert.equal(c.ok, true);
  assert.equal(E.getLaneGap(c.blocks, 'ed-la', 594).remaining, 16);
  assert.equal(E.getLaneGap(c.blocks, 'ed-la', 610), null);
}

// Late completion shows ↓, never auto-shifts; pushing delays only that lane until a barrier/pin.
{
  const d = seed();
  const c = E.completeBlock(d.todayBlocks, 'ed-la', 'ed', 620);
  assert.equal(c.ok, true);
  assert.equal(E.getLateOverrun(c.blocks, 'ed-la').minutes, 10);
  assert.deepEqual(t(c.blocks, 'ed-math'), [610, 655]); // untouched until ↓
  const p = E.pushLateOverrun(c.blocks, 'ed-la', 620);
  assert.equal(p.ok, true);
  assert.equal(E.validateSchedule(p.blocks).ok, true);
  assert.deepEqual(t(p.blocks, 'ed-la'), [560, 620]);
  assert.deepEqual(t(p.blocks, 'ed-math'), [620, 665]);
  assert.deepEqual(t(p.blocks, 'ed-hand'), [665, 685]);
  assert.deepEqual(t(p.blocks, 'hike'), [690, 750]);
  assert.deepEqual(t(p.blocks, 'ed-duolingo'), [780, 810]); // after shared hike + pin, lane re-anchors
}

// Shared event lateness delays the family's following segment, stopping at pins.
{
  const d = seed();
  const now = 12 * 60 + 45; // hike 11:30–12:30 finished 15 min late
  const c = E.completeBlock(d.todayBlocks, 'hike', 'family', now);
  const p = E.pushLateOverrun(c.blocks, 'hike', now);
  assert.equal(p.ok, true);
  assert.equal(E.validateSchedule(p.blocks).ok, true);
  assert.deepEqual(t(p.blocks, 'hike'), [690, 765]);
  assert.deepEqual(t(p.blocks, 'lunch'), [765, 795]);
  assert.deepEqual(t(p.blocks, 'locke-reading'), [795, 825]);
  assert.deepEqual(t(p.blocks, 'locke-scripture'), [840, 870]);
  assert.deepEqual(t(p.blocks, 'locke-hand'), [870, 915]); // after pin, unchanged
}

// Edit previews: moving later pushes the lane tail; moving into a pin pushes after it; earlier pull stops at barriers.
{
  const d = seed();
  const r = E.applyEdit(d.todayBlocks, 'locke-la', { start: 610, duration: 45 }, { simNow: d.simNow });
  assert.equal(r.ok, true);
  assert.equal(E.validateSchedule(r.blocks).ok, true);
  assert.deepEqual(t(r.blocks, 'locke-la'), [610, 655]);
  assert.deepEqual(t(r.blocks, 'locke-typing'), [655, 685]);
  assert.deepEqual(t(r.blocks, 'locke-reading'), [780, 810]);
  assert.deepEqual(t(r.blocks, 'hike'), [690, 750]);

  // Moving into the still-open 9:46–10:00 gap is allowed: the finished Math block's
  // real span ends at 9:46, so the unused tail is free time.
  const intoGap = E.applyEdit(d.todayBlocks, 'locke-la', { start: 595, duration: 45 }, { simNow: d.simNow });
  assert.equal(intoGap.ok, true);
  assert.equal(E.validateSchedule(intoGap.blocks).ok, true);
  assert.deepEqual(t(intoGap.blocks, 'locke-math'), [560, 586]);
  assert.deepEqual(t(intoGap.blocks, 'locke-la'), [595, 640]);
  assert.deepEqual(t(intoGap.blocks, 'locke-typing'), [640, 670]);

  const past = E.applyEdit(d.todayBlocks, 'locke-la', { start: 590, duration: 45 }, { simNow: d.simNow });
  assert.equal(past.ok, false);
}

// Skip: close gap pulls the following segment up; keep gap leaves clock times untouched.
{
  const d = seed();
  const close = E.applySkip(d.todayBlocks, 'lunch', { keepGap: false }, { simNow: d.simNow });
  assert.equal(close.ok, true);
  assert.equal(E.validateSchedule(close.blocks).ok, true);
  assert.deepEqual(t(close.blocks, 'locke-reading'), [750, 780]);
  assert.deepEqual(t(close.blocks, 'locke-scripture'), [840, 870]);

  const keep = E.applySkip(d.todayBlocks, 'lunch', { keepGap: true }, { simNow: d.simNow });
  assert.equal(keep.ok, true);
  assert.equal(block(keep.blocks, 'lunch'), undefined);
  assert.deepEqual(t(keep.blocks, 'locke-reading'), [780, 810]);
}

// Add: shared conflict is refused; free slot is clean; overlapping flex block pushes safely.
{
  const d = seed();
  const conflict = E.applyAdd(d.todayBlocks, { title: 'Piano Practice', lane: 'ed', start: 700, duration: 20 }, { simNow: d.simNow });
  assert.equal(conflict.ok, false); // overlaps the shared hike
  const clean = E.applyAdd(d.todayBlocks, { title: 'Piano Practice', lane: 'ed', start: 1120, duration: 20 }, { simNow: d.simNow });
  assert.equal(clean.ok, true);
  assert.equal(E.validateSchedule(clean.blocks).ok, true);

  const push = E.applyAdd(d.todayBlocks, { title: 'Piano Practice', lane: 'ed', start: 670, duration: 20 }, { simNow: d.simNow });
  assert.equal(push.ok, true);
  assert.equal(E.validateSchedule(push.blocks).ok, true);
}

// Templates are separate from today and quick-offset cleanly.
{
  const d = seed();
  const tq = E.applyQuickOffset(d.templates.wednesday, 15, { template: true });
  assert.equal(tq.ok, true);
  assert.equal(E.validateSchedule(tq.blocks).ok, true);
  assert.equal(d.todayBlocks.find((b) => b.id === 'locke-la').start, 600);
  const tq2 = E.applyQuickOffset(d.templates.wednesday, -15, { template: true });
  assert.equal(tq2.ok, true);
  assert.equal(E.validateSchedule(tq2.blocks).ok, true);
}

// Flow: headline drag of Duolingo to 10:15 pushes Ed's Math and Handwriting around
// the fixed Everyone events without moving them or touching Locke's lane.
{
  const d = seed();
  const r = E.applyFlowEdit(d.todayBlocks, 'ed-duolingo', { start: 615 }, { simNow: d.simNow });
  assert.equal(r.ok, true);
  assert.equal(E.validateSchedule(r.blocks).ok, true);
  assert.deepEqual(t(r.blocks, 'ed-la'), [560, 610]); // active block stays put
  assert.deepEqual(t(r.blocks, 'ed-duolingo'), [615, 645]);
  assert.deepEqual(t(r.blocks, 'ed-math'), [645, 690]);
  assert.deepEqual(t(r.blocks, 'hike'), [690, 750]); // Everyone stays
  assert.deepEqual(t(r.blocks, 'lunch'), [750, 780]); // Everyone stays
  assert.deepEqual(t(r.blocks, 'ed-hand'), [780, 800]); // skipped past Hike + Lunch
  assert.deepEqual(t(r.blocks, 'ed-piano'), [840, 870]);
  assert.deepEqual(t(r.blocks, 'ed-scripture'), [870, 915]);
  assert.deepEqual(t(r.blocks, 'locke-la'), [600, 645]);
  assert.deepEqual(t(r.blocks, 'locke-typing'), [645, 675]);
  assert.deepEqual(t(r.blocks, 'locke-reading'), [780, 810]);
  assert.deepEqual(t(r.blocks, 'locke-hand'), [870, 915]);
  assert.deepEqual(t(r.blocks, 'starwars'), [915, 1035]);
  assert.deepEqual(r.movedEveryoneIds, []);
  assert.deepEqual(r.pushedLaneIds, ['ed-math', 'ed-hand']);

  // Pure: base blocks are not mutated.
  assert.deepEqual(t(d.todayBlocks, 'ed-duolingo'), [780, 810]);
  assert.deepEqual(t(d.todayBlocks, 'ed-math'), [610, 655]);
}

// Flow: dragging a lane event onto an Everyone event pushes it and cascades the
// following Everyone chain; lane events then flow around the moved Everyone events.
{
  const d = seed();
  const ontoHike = E.applyFlowEdit(d.todayBlocks, 'ed-duolingo', { start: 690 }, { simNow: d.simNow });
  assert.equal(ontoHike.ok, true);
  assert.equal(E.validateSchedule(ontoHike.blocks).ok, true);
  assert.deepEqual(t(ontoHike.blocks, 'ed-duolingo'), [690, 720]);
  assert.deepEqual(t(ontoHike.blocks, 'hike'), [720, 780]);
  assert.deepEqual(t(ontoHike.blocks, 'lunch'), [780, 810]);
  assert.deepEqual(t(ontoHike.blocks, 'locke-reading'), [810, 840]);
  assert.deepEqual(t(ontoHike.blocks, 'ed-scripture'), [870, 915]);
  assert.deepEqual(t(ontoHike.blocks, 'starwars'), [915, 1035]);
  assert.deepEqual(ontoHike.movedEveryoneIds, ['hike', 'lunch']);
  assert.deepEqual(ontoHike.pushedLaneIds, ['locke-reading']);

  // Indirect push: pushed lane events flow around Everyone events without moving them.
  const offset = E.applyFlowEdit(d.todayBlocks, 'ed-duolingo', { start: 705 }, { simNow: d.simNow });
  assert.equal(offset.ok, true);
  assert.equal(E.validateSchedule(offset.blocks).ok, true);
  assert.deepEqual(t(offset.blocks, 'ed-duolingo'), [705, 735]);
  assert.deepEqual(t(offset.blocks, 'hike'), [735, 795]);
  assert.deepEqual(t(offset.blocks, 'lunch'), [795, 825]);
  assert.deepEqual(t(offset.blocks, 'locke-reading'), [870, 900]); // skips past Lunch, then pin
  assert.deepEqual(t(offset.blocks, 'locke-hand'), [1035, 1080]); // then skips past Star Wars
  assert.deepEqual(t(offset.blocks, 'starwars'), [915, 1035]); // Everyone not directly hit stays
  assert.deepEqual(t(offset.blocks, 'locke-scripture'), [840, 870]);
  assert.equal(offset.movedEveryoneIds.includes('starwars'), false);
}

// Flow: collision-only for Everyone drags — only overlapped events move; spare room stays.
{
  const d = seed();
  const earlier = E.applyFlowEdit(d.todayBlocks, 'hike', { start: 675 }, { simNow: d.simNow });
  assert.equal(earlier.ok, true);
  assert.equal(E.validateSchedule(earlier.blocks).ok, true);
  assert.deepEqual(t(earlier.blocks, 'hike'), [675, 735]);
  assert.deepEqual(t(earlier.blocks, 'lunch'), [750, 780]);
  assert.deepEqual(t(earlier.blocks, 'starwars'), [915, 1035]);
  assert.deepEqual(earlier.changes.map((c) => c.id), ['hike']);

  const later = E.applyFlowEdit(d.todayBlocks, 'hike', { start: 705 }, { simNow: d.simNow });
  assert.equal(later.ok, true);
  assert.equal(E.validateSchedule(later.blocks).ok, true);
  assert.deepEqual(t(later.blocks, 'hike'), [705, 765]);
  assert.deepEqual(t(later.blocks, 'lunch'), [765, 795]); // only overlapped Everyone moves
  assert.deepEqual(t(later.blocks, 'locke-reading'), [795, 825]);
  assert.deepEqual(t(later.blocks, 'ed-duolingo'), [795, 825]);
  assert.deepEqual(t(later.blocks, 'starwars'), [915, 1035]);
  assert.deepEqual(later.movedEveryoneIds, ['lunch']);
}

// Flow: resizing Everyone later pushes the chain; shrinking pulls both lanes up to pins.
{
  const d = seed();
  const grow = E.applyFlowEdit(d.todayBlocks, 'hike', { duration: 90 }, { simNow: d.simNow });
  assert.equal(grow.ok, true);
  assert.equal(E.validateSchedule(grow.blocks).ok, true);
  assert.deepEqual(t(grow.blocks, 'hike'), [690, 780]);
  assert.deepEqual(t(grow.blocks, 'lunch'), [780, 810]);
  assert.deepEqual(t(grow.blocks, 'locke-reading'), [810, 840]);
  assert.deepEqual(t(grow.blocks, 'ed-duolingo'), [810, 840]);
  assert.deepEqual(t(grow.blocks, 'locke-scripture'), [840, 870]);
  assert.deepEqual(t(grow.blocks, 'starwars'), [915, 1035]);

  const shrink = E.applyFlowEdit(d.todayBlocks, 'hike', { duration: 30 }, { simNow: d.simNow });
  assert.equal(shrink.ok, true);
  assert.equal(E.validateSchedule(shrink.blocks).ok, true);
  assert.equal(shrink.pulled, 30);
  assert.deepEqual(t(shrink.blocks, 'hike'), [690, 720]);
  assert.deepEqual(t(shrink.blocks, 'lunch'), [720, 750]);
  assert.deepEqual(t(shrink.blocks, 'locke-reading'), [750, 780]);
  assert.deepEqual(t(shrink.blocks, 'ed-duolingo'), [750, 780]);
  assert.deepEqual(t(shrink.blocks, 'ed-piano'), [840, 870]);
  assert.deepEqual(t(shrink.blocks, 'locke-scripture'), [840, 870]);
  assert.deepEqual(t(shrink.blocks, 'locke-hand'), [870, 915]);
  assert.deepEqual(t(shrink.blocks, 'starwars'), [915, 1035]);
  assert.deepEqual(shrink.affectedIds, ['lunch', 'locke-reading', 'ed-duolingo']);
}

// Flow: shrinking a lane event pulls only that lane up to the next barrier.
{
  const d = seed();
  const r = E.applyFlowEdit(d.todayBlocks, 'locke-la', { duration: 30 }, { simNow: d.simNow });
  assert.equal(r.ok, true);
  assert.equal(E.validateSchedule(r.blocks).ok, true);
  assert.equal(r.pulled, 15);
  assert.deepEqual(t(r.blocks, 'locke-la'), [600, 630]);
  assert.deepEqual(t(r.blocks, 'locke-typing'), [630, 660]);
  assert.deepEqual(t(r.blocks, 'hike'), [690, 750]);
  assert.deepEqual(t(r.blocks, 'locke-reading'), [780, 810]);
  assert.deepEqual(t(r.blocks, 'ed-duolingo'), [780, 810]);
  assert.deepEqual(t(r.blocks, 'ed-math'), [610, 655]);
  assert.deepEqual(r.affectedIds, ['locke-typing']);
}

// Flow: active blocks can resize (not move) and cannot shrink into the past.
{
  const d = seed();
  const shrink = E.applyFlowEdit(d.todayBlocks, 'ed-la', { duration: 45 }, { simNow: d.simNow });
  assert.equal(shrink.ok, true);
  assert.equal(E.validateSchedule(shrink.blocks).ok, true);
  assert.equal(shrink.pulled, 5);
  assert.deepEqual(t(shrink.blocks, 'ed-la'), [560, 605]);
  assert.deepEqual(t(shrink.blocks, 'ed-math'), [605, 650]);
  assert.deepEqual(t(shrink.blocks, 'ed-hand'), [650, 670]);

  const tooShort = E.applyFlowEdit(d.todayBlocks, 'ed-la', { duration: 30 }, { simNow: d.simNow });
  assert.equal(tooShort.ok, false);
  assert.match(tooShort.error, /in-progress event can’t end in the past/);

  const move = E.applyFlowEdit(d.todayBlocks, 'ed-la', { start: 570 }, { simNow: d.simNow });
  assert.equal(move.ok, false);
  assert.match(move.error, /in progress/);

  const grow = E.applyFlowEdit(d.todayBlocks, 'ed-la', { duration: 60 }, { simNow: d.simNow });
  assert.equal(grow.ok, true);
  assert.deepEqual(t(grow.blocks, 'ed-la'), [560, 620]);
  assert.deepEqual(t(grow.blocks, 'ed-math'), [620, 665]);
  assert.deepEqual(t(grow.blocks, 'ed-hand'), [665, 685]);
  assert.deepEqual(t(grow.blocks, 'hike'), [690, 750]);
}

// Flow: pinned, completed, min duration, past drops, and end-of-day overflow are refused.
{
  const d = seed();
  const pinDrop = E.applyFlowEdit(d.todayBlocks, 'ed-duolingo', { start: 840 }, { simNow: d.simNow });
  assert.equal(pinDrop.ok, false);
  assert.equal(pinDrop.invalidReason, 'pinned');
  assert.match(pinDrop.error, /fixed event is in the way/);

  const pinMove = E.applyFlowEdit(d.todayBlocks, 'ed-piano', { start: 700 }, { simNow: d.simNow });
  assert.equal(pinMove.ok, false);
  assert.match(pinMove.error, /Fixed events can’t be dragged/);

  const doneMove = E.applyFlowEdit(d.todayBlocks, 'locke-math', { start: 630 }, { simNow: d.simNow });
  assert.equal(doneMove.ok, false);
  assert.match(doneMove.error, /completed events are frozen/i);

  const tiny = E.applyFlowEdit(d.todayBlocks, 'hike', { duration: 10 }, { simNow: d.simNow });
  assert.equal(tiny.ok, false);
  assert.match(tiny.error, /minimum duration is 15/i);

  const past = E.applyFlowEdit(d.todayBlocks, 'ed-duolingo', { start: 540 }, { simNow: d.simNow });
  assert.equal(past.ok, false);

  const overflow = E.applyFlowEdit(d.todayBlocks, 'starwars', { start: 1080 }, { simNow: d.simNow });
  assert.equal(overflow.ok, false);
  assert.equal(overflow.invalidReason, 'overflow');

  const everyoneIntoPin = E.applyFlowEdit(d.todayBlocks, 'hike', { start: 765 }, { simNow: d.simNow });
  assert.equal(everyoneIntoPin.ok, false);
  assert.match(everyoneIntoPin.error, /push an Everyone event onto a fixed event/);
}

// Flow: templates use the same rules without active/past locks and stay isolated from today.
{
  const d = seed();
  const before = t(d.templates.wednesday, 'ed-duolingo');
  const r = E.applyFlowEdit(d.templates.wednesday, 'ed-duolingo', { start: 615 }, { template: true });
  assert.equal(r.ok, true);
  assert.equal(E.validateSchedule(r.blocks).ok, true);
  assert.deepEqual(t(r.blocks, 'ed-la'), [560, 610]);
  assert.deepEqual(t(r.blocks, 'ed-duolingo'), [615, 645]);
  assert.deepEqual(t(r.blocks, 'ed-math'), [645, 690]);
  assert.deepEqual(t(r.blocks, 'ed-hand'), [780, 800]);
  assert.deepEqual(t(r.blocks, 'hike'), [690, 750]);
  assert.deepEqual(t(d.templates.wednesday, 'ed-duolingo'), before);
  assert.deepEqual(t(d.todayBlocks, 'ed-duolingo'), [780, 810]);

  const pin = E.applyFlowEdit(d.templates.wednesday, 'ed-piano', { start: 700 }, { template: true });
  assert.equal(pin.ok, false);
  assert.match(pin.error, /Fixed events/);
}

console.log('engine tests passed');
