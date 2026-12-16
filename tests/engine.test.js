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

console.log('engine tests passed');
