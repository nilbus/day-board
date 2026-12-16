'use strict';

/*
 * Capability adapter: drives the current HTML prototype's scheduling engine through
 * the domain vocabulary of the Contract. Feature files and step definitions never
 * touch engine internals; a native iOS adapter (or a future port) implements the
 * same capability operations instead of importing this file.
 */

const E = require('../../engine.js');
const clone = (value) => JSON.parse(JSON.stringify(value));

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
    this.templates = seed.templates;
    this.today = clone(seed.templates.wednesday);
    this.templateDay = 'wednesday';
    this.now = atMinutes;
    this.lastEdit = null;
    return this;
  }

  /** The prototype's in-progress demo day: Locke's Math and Play Outside done, Ed's Language Arts active at 9:52. */
  seedWednesday(atMinutes = 9 * 60 + 52) {
    const seed = E.createSeedData();
    this.templates = seed.templates;
    this.today = seed.todayBlocks;
    this.templateDay = 'wednesday';
    this.now = atMinutes;
    this.lastEdit = null;
    return this;
  }

  setClock(atMinutes) {
    this.now = atMinutes;
  }

  scopeBlocks(scope = 'today') {
    if (scope === 'today') return this.today;
    if (scope === 'template') return this.templates[this.templateDay];
    if (this.templates[scope]) return this.templates[scope];
    throw new Error(`Unknown scope "${scope}"`);
  }

  findBlock(owner, title, scope = 'today') {
    const lane = laneFor(owner);
    const block = this.scopeBlocks(scope).find((b) => b.lane === lane && b.title === title);
    if (!block) throw new Error(`No event "${title}" for ${owner} in ${scope}`);
    return block;
  }

  hasEvent(owner, title, scope = 'today') {
    const lane = laneFor(owner);
    return this.scopeBlocks(scope).some((b) => b.lane === lane && b.title === title);
  }

  event(owner, title, scope = 'today') {
    const b = this.findBlock(owner, title, scope);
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
    };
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
    if (scope === 'template') {
      const result = E.applyQuickOffset(this.scopeBlocks('template'), delta, { template: true });
      if (result.ok) this.templates[this.templateDay] = result.blocks;
      return result;
    }
    const result = E.applyQuickOffset(this.today, delta, { simNow: this.now });
    if (result.ok) this.today = result.blocks;
    return result;
  }

  flowDrag(owner, title, start, { scope = 'today', alsoUpdateTemplate = false } = {}) {
    const block = this.findBlock(owner, title, scope);
    const before = clone(this.scopeBlocks(scope));
    const opts = scope === 'template' ? { template: true } : { simNow: this.now };
    const result = E.applyFlowEdit(this.scopeBlocks(scope), block.id, { start }, opts);
    if (result.ok) {
      if (scope === 'template') {
        this.templates[this.templateDay] = result.blocks;
      } else {
        this.today = result.blocks;
        this.lastEdit = { kind: 'flow', before, after: result.blocks, removedIds: [] };
        if (alsoUpdateTemplate) {
          const updated = E.applyDeltasToTemplate(this.templates[this.templateDay], before, result.blocks, []);
          if (updated.ok) this.templates[this.templateDay] = updated.blocks;
          result.templateUpdated = updated.ok;
        }
      }
    }
    return result;
  }

  flowResize(owner, title, duration, { scope = 'today' } = {}) {
    const block = this.findBlock(owner, title, scope);
    const opts = scope === 'template' ? { template: true } : { simNow: this.now };
    const result = E.applyFlowEdit(this.scopeBlocks(scope), block.id, { duration }, opts);
    if (result.ok) {
      if (scope === 'template') this.templates[this.templateDay] = result.blocks;
      else this.today = result.blocks;
    }
    return result;
  }

  retime(owner, title, start) {
    const block = this.findBlock(owner, title, 'today');
    const result = E.applyEdit(this.today, block.id, { start }, { simNow: this.now });
    if (result.ok) this.today = result.blocks;
    return result;
  }

  skip(owner, title, { keepGap = false } = {}) {
    const block = this.findBlock(owner, title, 'today');
    const result = E.applySkip(this.today, block.id, { keepGap }, { simNow: this.now });
    if (result.ok) this.today = result.blocks;
    return result;
  }

  addBlock({ title, owner, start, duration }) {
    const result = E.applyAdd(
      this.today,
      { title, lane: laneFor(owner), start, duration },
      { simNow: this.now }
    );
    if (result.ok) this.today = result.blocks;
    return result;
  }

  editBlock(owner, title, input, { scope = 'today' } = {}) {
    const block = this.findBlock(owner, title, scope);
    const opts = scope === 'template' ? { template: true } : { simNow: this.now };
    const result = E.applyEdit(this.scopeBlocks(scope), block.id, input, opts);
    if (result.ok) {
      if (scope === 'template') this.templates[this.templateDay] = result.blocks;
      else this.today = result.blocks;
    }
    return result;
  }

  updateTemplateFromLastEdit() {
    if (!this.lastEdit || !this.lastEdit.before) return { ok: false, error: 'No today edit to carry over' };
    const result = E.applyDeltasToTemplate(
      this.templates[this.templateDay],
      this.lastEdit.before,
      this.lastEdit.after,
      this.lastEdit.removedIds
    );
    if (result.ok) this.templates[this.templateDay] = result.blocks;
    return result;
  }
}

module.exports = { MockupAdapter };
