'use strict';

/*
 * Capability adapter: drives the current HTML prototype's scheduling engine through
 * the domain vocabulary of the Contract. Feature files and step definitions never
 * touch engine internals; a native iOS adapter (or a future port) implements the
 * same capability operations instead of importing this file.
 */

const E = require('../../engine.js');
const clone = (value) => JSON.parse(JSON.stringify(value));
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const LANE_FOR_OWNER = {
  locke: 'locke',
  ed: 'ed',
  everyone: 'shared',
  shared: 'shared',
  family: 'shared',
};

function laneFor(owner) {
  const lane = LANE_FOR_OWNER[String(owner).toLowerCase()];
  if (!lane) throw new Error(`Unknown owner "${owner}"`);
  return lane;
}

class MockupAdapter {
  constructor() {
    this.freshWednesday(8 * 60 + 45);
  }

  /** A clean Wednesday with every block still upcoming. */
  freshWednesday(atMinutes = 8 * 60 + 45) {
    const seed = E.createSeedData();
    this.todayDate = seed.todayDate;
    this.templateDate = seed.todayDate;
    this.weekdays = clone(seed.weekdaysBlocks);
    this.dayEvents = clone(seed.dayEvents);
    const resolved = E.resolveDayPlan(this.todayDate, this.weekdays, this.dayEvents);
    this.today = resolved.ok ? resolved.blocks : clone(seed.weekdaysBlocks);
    this.now = atMinutes;
    this.lastEdit = null;
    this.lastPreview = null;
    return this;
  }

  /** The prototype's in-progress demo day: Locke's Math and Play Outside done, Ed's Language Arts active at 9:52. */
  seedWednesday(atMinutes = 9 * 60 + 52) {
    const seed = E.createSeedData();
    this.todayDate = seed.todayDate;
    this.templateDate = seed.todayDate;
    this.weekdays = clone(seed.weekdaysBlocks);
    this.dayEvents = clone(seed.dayEvents);
    this.today = clone(seed.todayBlocks);
    this.now = atMinutes;
    this.lastEdit = null;
    this.lastPreview = null;
    return this;
  }

  setClock(atMinutes) {
    this.now = atMinutes;
  }

  setTemplateDate(dateIso) {
    this.templateDate = dateIso;
  }

  dayTabs() {
    return E.nextDays(this.todayDate, 7);
  }

  planResult(dateIso) {
    return E.resolveDayPlan(dateIso, this.weekdays, this.dayEvents);
  }

  planBlocks(dateIso) {
    const res = this.planResult(dateIso);
    if (!res.ok) throw new Error(res.error);
    return res.blocks;
  }

  scopeBlocks(scope = 'today') {
    if (scope === 'today') return this.today;
    if (scope === 'weekdays') return this.weekdays;
    if (scope === 'day' || scope === 'template') return this.planBlocks(this.templateDate);
    if (ISO_DATE.test(String(scope))) return this.planBlocks(scope);
    throw new Error(`Unknown scope "${scope}"`);
  }

  scopeDate(scope) {
    if (scope === 'day' || scope === 'template') return this.templateDate;
    if (ISO_DATE.test(String(scope))) return scope;
    return null;
  }

  findBlock(owner, title, scope = 'today') {
    const lane = laneFor(owner);
    const block = this.scopeBlocks(scope).find((b) => b.lane === lane && b.title === title);
    if (!block) throw new Error(`No event "${title}" for ${owner} in ${scope}`);
    return block;
  }

  findBlockOnDate(owner, title, dateIso) {
    const lane = laneFor(owner);
    const block = this.planBlocks(dateIso).find((b) => b.lane === lane && b.title === title);
    if (!block) throw new Error(`No event "${title}" for ${owner} on ${dateIso}`);
    return block;
  }

  hasEvent(owner, title, scope = 'today') {
    const lane = laneFor(owner);
    return this.scopeBlocks(scope).some((b) => b.lane === lane && b.title === title);
  }

  hasEventOnDate(owner, title, dateIso) {
    const lane = laneFor(owner);
    return this.planBlocks(dateIso).some((b) => b.lane === lane && b.title === title);
  }

  blockView(b) {
    const earlyDone = b.status === 'done' && b.doneAt != null && !b.latePending && b.doneAt < b.start + b.duration;
    return {
      title: b.title,
      lane: b.lane,
      start: b.start,
      end: earlyDone ? b.doneAt : b.start + b.duration,
      duration: b.duration,
      pinned: !!b.pinned,
      status: b.status,
      doneAt: b.doneAt,
      doneBy: b.doneBy,
      origin: b.origin || null,
      inherited: !!b.inherited,
      readOnly: !!b.readOnly,
      anchorDate: b.anchorDate || null,
      recurrence: b.recurrence ? clone(b.recurrence) : null,
    };
  }

  event(owner, title, scope = 'today') {
    return this.blockView(this.findBlock(owner, title, scope));
  }

  eventOnDate(owner, title, dateIso) {
    return this.blockView(this.findBlockOnDate(owner, title, dateIso));
  }

  titlesFor(owner, scope = 'today') {
    const lane = laneFor(owner);
    return this.scopeBlocks(scope)
      .filter((b) => b.lane === lane)
      .sort((a, b) => a.start - b.start || a.title.localeCompare(b.title))
      .map((b) => b.title);
  }

  familyNames() {
    return {
      locke: E.PEOPLE.locke.name,
      ed: E.PEOPLE.ed.name,
      mom: E.PEOPLE.mom.name,
      dad: E.PEOPLE.dad.name,
    };
  }

  scheduleValid(scope = 'today') {
    if (scope === 'today') return E.validateSchedule(this.today).ok;
    if (scope === 'weekdays') return E.validateSchedule(this.weekdays).ok;
    if (scope === 'day' || scope === 'template' || ISO_DATE.test(String(scope))) {
      const res = this.planResult(this.scopeDate(scope));
      return res.ok && E.validateSchedule(res.blocks).ok;
    }
    return E.validateSchedule(this.scopeBlocks(scope)).ok;
  }

  checkOff(owner, title, { at, by } = {}) {
    const block = this.findBlock(owner, title, 'today');
    const actor = by || (block.lane === 'shared' ? 'family' : block.lane);
    const result = E.completeBlock(this.today, block.id, actor, at == null ? this.now : at);
    if (result.ok) this.today = result.blocks;
    return result;
  }

  gapControl(owner, title, scope = 'today') {
    const block = this.findBlock(owner, title, scope);
    if (block.lane === 'shared') {
      if (block.status === 'done') {
        const gap = E.getSharedPostGap(this.today, block.id, this.now);
        return gap ? { kind: 'shared-done', minutes: gap.remaining } : null;
      }
      const gaps = E.getSharedPreGap(this.today, this.now);
      return gaps[block.id] ? { kind: 'shared-free', minutes: gaps[block.id].delta } : null;
    }
    const gap = E.getLaneGap(this.today, block.id, this.now);
    return gap ? { kind: 'lane', minutes: gap.remaining } : null;
  }

  closeGap(owner, title) {
    const block = this.findBlock(owner, title, 'today');
    let result;
    if (block.lane === 'shared') {
      result = block.status === 'done'
        ? E.closeSharedDoneGap(this.today, block.id, this.now)
        : E.closeSharedGap(this.today, block.id, this.now);
    } else {
      result = E.closeLaneGap(this.today, block.id, this.now);
    }
    if (result.ok) {
      this.today = result.blocks;
      this.lastEdit = { kind: 'gap', before: null, after: result.blocks, removedIds: [] };
    }
    return result;
  }

  lateOverrun(owner, title) {
    const block = this.findBlock(owner, title, 'today');
    const over = E.getLateOverrun(this.today, block.id);
    return over ? { minutes: over.minutes } : null;
  }

  pushLate(owner, title) {
    const block = this.findBlock(owner, title, 'today');
    const result = E.pushLateOverrun(this.today, block.id, this.now);
    if (result.ok) this.today = result.blocks;
    return result;
  }

  quickOffset(delta, { scope = 'today' } = {}) {
    if (scope === 'weekdays') {
      const result = E.applyQuickOffset(this.weekdays, delta, { template: true });
      if (result.ok) this.weekdays = result.blocks;
      return result;
    }
    if (scope === 'day' || scope === 'template' || ISO_DATE.test(String(scope))) {
      const dateIso = this.scopeDate(scope) || this.templateDate;
      const result = E.applyQuickOffsetToRecurring(this.weekdays, this.dayEvents, dateIso, delta);
      if (result.ok) {
        this.weekdays = result.weekdaysBlocks;
        this.dayEvents = result.dayEvents;
      }
      return result;
    }
    const result = E.applyQuickOffset(this.today, delta, { simNow: this.now });
    if (result.ok) this.today = result.blocks;
    return result;
  }

  updateSourceFromLastEdit() {
    if (!this.lastEdit || !this.lastEdit.before) return { ok: false, error: 'No today edit to carry over' };
    const beforeBlock = this.lastEdit.id
      ? this.lastEdit.before.find((b) => b.id === this.lastEdit.id)
      : null;
    if (beforeBlock && beforeBlock.origin === 'weekdays') {
      const result = E.applyDeltasToTemplate(
        this.weekdays,
        this.lastEdit.before,
        this.lastEdit.after,
        this.lastEdit.removedIds
      );
      if (result.ok) this.weekdays = result.blocks;
      return Object.assign({ source: 'weekdays' }, result);
    }
    const result = E.applyDeltasToDayEvents(
      this.weekdays,
      this.dayEvents,
      this.todayDate,
      this.lastEdit.before,
      this.lastEdit.after,
      this.lastEdit.removedIds
    );
    if (result.ok) this.dayEvents = result.dayEvents;
    return Object.assign({ source: 'day' }, result);
  }

  // Compatibility alias for older step wording.
  updateTemplateFromLastEdit() {
    return this.updateSourceFromLastEdit();
  }

  flowDrag(owner, title, start, { scope = 'today', alsoUpdateTemplate = false, alsoUpdateSource = false } = {}) {
    const block = this.findBlock(owner, title, scope);
    if (scope === 'weekdays') {
      const result = E.applyFlowEdit(this.weekdays, block.id, { start }, { template: true });
      if (result.ok) this.weekdays = result.blocks;
      return result;
    }
    const dateIso = this.scopeDate(scope);
    if (dateIso) {
      if (block.readOnly) {
        return { ok: false, error: 'Weekdays events are read-only on day plans — edit them in the Weekdays plan.' };
      }
      const result = E.applyDayFlowEdit(this.weekdays, this.dayEvents, dateIso, block.id, { start });
      if (result.ok) this.dayEvents = result.dayEvents;
      return result;
    }
    const before = clone(this.today);
    const result = E.applyFlowEdit(this.today, block.id, { start }, { simNow: this.now });
    if (result.ok) {
      this.today = result.blocks;
      this.lastEdit = { kind: 'flow', id: block.id, before, after: result.blocks, removedIds: [] };
      if (alsoUpdateTemplate || alsoUpdateSource) {
        const updated = this.updateSourceFromLastEdit();
        result.sourceUpdated = updated.ok;
        result.templateUpdated = updated.ok;
      }
    }
    return result;
  }

  previewFlowDragOnDate(owner, title, dateIso, start) {
    const block = this.findBlockOnDate(owner, title, dateIso);
    if (block.readOnly) return { ok: false, error: 'Weekdays events are read-only on day plans.' };
    const result = E.applyDayFlowEdit(this.weekdays, this.dayEvents, dateIso, block.id, { start });
    this.lastPreview = result;
    return result;
  }

  previewEventOnDate(owner, title, dateIso) {
    if (!this.lastPreview || !this.lastPreview.ok) throw new Error('No valid preview to inspect');
    const lane = laneFor(owner);
    const b = this.lastPreview.blocks.find((x) => x.lane === lane && x.title === title);
    if (!b) throw new Error(`No event "${title}" for ${owner} in preview`);
    return this.blockView(b);
  }

  flowResize(owner, title, duration, { scope = 'today' } = {}) {
    const block = this.findBlock(owner, title, scope);
    if (scope === 'weekdays') {
      const result = E.applyFlowEdit(this.weekdays, block.id, { duration }, { template: true });
      if (result.ok) this.weekdays = result.blocks;
      return result;
    }
    const dateIso = this.scopeDate(scope);
    if (dateIso) {
      if (block.readOnly) return { ok: false, error: 'Weekdays events are read-only on day plans.' };
      const result = E.applyDayFlowEdit(this.weekdays, this.dayEvents, dateIso, block.id, { duration });
      if (result.ok) this.dayEvents = result.dayEvents;
      return result;
    }
    const result = E.applyFlowEdit(this.today, block.id, { duration }, { simNow: this.now });
    if (result.ok) this.today = result.blocks;
    return result;
  }

  retime(owner, title, start) {
    const block = this.findBlock(owner, title, 'today');
    const result = E.applyEdit(this.today, block.id, { start }, { simNow: this.now });
    if (result.ok) this.today = result.blocks;
    return result;
  }

  skip(owner, title, { keepGap = false, scope = 'today', date } = {}) {
    const block = this.findBlock(owner, title, scope);
    if (scope === 'weekdays') {
      const result = E.applySkip(this.weekdays, block.id, { keepGap }, { template: true });
      if (result.ok) this.weekdays = result.blocks;
      return result;
    }
    const dateIso = date || this.scopeDate(scope);
    if (dateIso) {
      if (block.readOnly) return { ok: false, error: 'Weekdays events are read-only on day plans.' };
      const result = E.skipDayEvent(this.weekdays, this.dayEvents, dateIso, block.id, { keepGap });
      if (result.ok) this.dayEvents = result.dayEvents;
      return result;
    }
    const before = clone(this.today);
    const result = E.applySkip(this.today, block.id, { keepGap }, { simNow: this.now });
    if (result.ok) {
      this.today = result.blocks;
      this.lastEdit = { kind: 'skip', id: block.id, before, after: result.blocks, removedIds: [block.id] };
    }
    return result;
  }

  addBlock({ title, owner, start, duration, pinned = false }) {
    const result = E.applyAdd(
      this.today,
      { title, lane: laneFor(owner), start, duration, pinned },
      { simNow: this.now }
    );
    if (result.ok) this.today = result.blocks;
    return result;
  }

  addDayEvent({ date, title, owner, start, duration, pinned = false, recurrence = null }) {
    const result = E.addDayEvent(this.weekdays, this.dayEvents, {
      date,
      title,
      lane: laneFor(owner),
      start,
      duration,
      pinned,
      recurrence,
    });
    if (result.ok) this.dayEvents = result.dayEvents;
    return result;
  }

  rebuildToday() {
    const res = this.planResult(this.todayDate);
    if (!res.ok) return res;
    this.today = clone(res.blocks);
    return { ok: true, blocks: this.today };
  }

  editBlock(owner, title, input, { scope = 'today' } = {}) {
    const block = this.findBlock(owner, title, scope);
    if (scope === 'weekdays') {
      const result = E.applyEdit(this.weekdays, block.id, input, { template: true });
      if (result.ok) this.weekdays = result.blocks;
      return result;
    }
    const dateIso = this.scopeDate(scope);
    if (dateIso) {
      if (block.readOnly) return { ok: false, error: 'Weekdays events are read-only on day plans.' };
      const result = E.updateDayEvent(this.weekdays, this.dayEvents, dateIso, block.id, input);
      if (result.ok) this.dayEvents = result.dayEvents;
      return result;
    }
    const result = E.applyEdit(this.today, block.id, input, { simNow: this.now });
    if (result.ok) this.today = result.blocks;
    return result;
  }
}

module.exports = { MockupAdapter };
