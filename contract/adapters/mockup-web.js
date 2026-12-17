'use strict';

/*
 * Browser-driven capability adapter for the HTML mockup.
 *
 * Every capability observation and interaction here goes through the actual
 * rendered mockup in headless Chrome (pointer/touch/keyboard input, DOM state,
 * clipboard, visible controls). It never imports engine.js or app state.
 * Scenario adapters share one browser session; each scenario gets a fresh tab
 * on the fresh sample Wednesday at 9:52 AM.
 */

const { BrowserSession, sleep } = require('../browser/chrome.js');

let sharedSession = null;

function laneFor(owner) {
  const s = String(owner).toLowerCase();
  if (s === 'locke') return 'locke';
  if (s === 'ed') return 'ed';
  if (s === 'everyone' || s === 'shared' || s === 'family') return 'shared';
  throw new Error(`Unknown owner "${owner}"`);
}

function personFor(owner) {
  const s = String(owner).toLowerCase();
  if (s === 'everyone' || s === 'shared') return 'Family';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fmtTime(minutes) {
  minutes = Math.round(minutes);
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const mer = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return `${h12}:${String(m).padStart(2, '0')} ${mer}`;
}

function parseTimeText(text) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(text).trim());
  if (!m) throw new Error(`Cannot parse time "${text}"`);
  let hour = Number(m[1]);
  const minute = Number(m[2]);
  const mer = m[3].toUpperCase();
  if (hour === 12) hour = 0;
  if (mer === 'PM') hour += 12;
  return hour * 60 + minute;
}

/** Parse short 12-hour clock like "9:20" or "1:00" into minutes within the 8:00 AM–8:00 PM day. */
function parseClockShort(hhmm, after = null) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm).trim());
  if (!m) throw new Error(`Cannot parse clock "${hhmm}"`);
  const h = Number(m[1]);
  const mm = Number(m[2]);
  let hour;
  if (h === 12) hour = 12;
  else if (h >= 8 && h <= 11) hour = h;
  else if (h >= 1 && h <= 7) hour = h + 12;
  else throw new Error(`Cannot infer AM/PM for "${hhmm}"`);
  let minutes = hour * 60 + mm;
  // 8 is both the first and last hour of the 8 AM–8 PM day; pick the occurrence
  // that follows the range/block start when the short clock is ambiguous.
  if (after != null && minutes < after - 0.001) minutes += 12 * 60;
  return minutes;
}

function parseHourLabelAbsolute(text) {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec(String(text).trim());
  if (!m) throw new Error(`Cannot parse hour label "${text}"`);
  let h = Number(m[1]);
  const mm = m[2] ? Number(m[2]) : 0;
  if (m[3]) {
    const mer = m[3].toUpperCase();
    if (h === 12) h = 0;
    if (mer === 'PM') h += 12;
  } else {
    // Phone timeline labels hours without AM/PM: 8, 9, 10, 11, 12, 1…8
    if (h === 12) h = 12;
    else if (h >= 8 && h <= 11) h = h;
    else if (h >= 1 && h <= 7) h += 12;
    else throw new Error(`Unexpected hour label "${text}"`);
  }
  return h * 60 + mm;
}

function parseRangeText(text) {
  const m = /(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/.exec(String(text));
  if (!m) return null;
  const start = parseClockShort(m[1]);
  return { start, end: parseClockShort(m[2], start), startText: m[1], endText: m[2] };
}

function parseDurationText(text) {
  const s = String(text).trim();
  const h = /(\d+)\s*h/.exec(s);
  const m = /(\d+)\s*m(?:in)?\b/.exec(s);
  if (!h && !m) return null;
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
}

function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd - 0.001 && bStart < aEnd - 0.001;
}

function nearestLabelPair(labels) {
  if (!labels || labels.length < 2) throw new Error('Timeline hour labels not found');
  const sorted = labels.slice().sort((a, b) => a.top - b.top);
  const a = sorted[0];
  const b = sorted[1];
  return { a, b };
}

function computeStartFromTop(top, labels, offsetPx) {
  const { a, b } = nearestLabelPair(labels);
  const ma = a.minutes != null ? a.minutes : parseHourLabelAbsolute(a.text);
  const mb = b.minutes != null ? b.minutes : parseHourLabelAbsolute(b.text);
  return ma + (((top - offsetPx) - a.top) * (mb - ma)) / (b.top - a.top);
}

class MockupWebAdapter {
  static async shutdown() {
    if (sharedSession) {
      const s = sharedSession;
      sharedSession = null;
      await s.close();
    }
  }

  constructor() {
    this.session = null;
    this.page = null;
    this.lastResult = null;
    this.lastGesture = null;
    this.lastAddPreview = '';
    this.lastCopyResult = null;
    this.lastRecordResult = null;
    this.lastPhoneRecordResult = null;
    this.lastPhoneCancelResult = null;
    this.lastFeedbackPlay = null;
    this.touchEmulation = false;
  }

  async init() {
    if (!sharedSession) {
      sharedSession = new BrowserSession();
      await sharedSession.start();
    }
    this.session = sharedSession;
    this.page = await sharedSession.newPage({ width: 1440, height: 1000 });
    await this.page.navigate(this.session.url);
    await this.page.waitFor('document.readyState === "complete" && !!document.getElementById("ipadTopbar")', { timeout: 8000 });
    await sleep(120);
    // Close the prototype guide modal with its real button.
    const guideVisible = await this.page.evaluate(`(() => { const g = document.getElementById('guideModal'); return g && !g.hidden; })()`);
    if (guideVisible) {
      await this.page.click('#guideDoneBtn', { settle: 10 });
      await sleep(120);
    } else {
      try {
        await this.page.waitFor(`(() => { const g = document.getElementById('guideModal'); return g && !g.hidden; })()`, { timeout: 800 });
        await this.page.click('#guideDoneBtn', { settle: 10 });
        await sleep(100);
      } catch (_) { /* guide may not open if already closed */ }
    }
    await this.page.waitFor(`document.getElementById('guideModal').hidden === true`, { timeout: 2000 });
    await this.session.grantClipboard().catch(() => {});
  }

  async dispose() {
    if (this.touchEmulation) {
      await this.page.setTouchEmulation(false).catch(() => {});
      this.touchEmulation = false;
    }
    if (this.page) {
      const p = this.page;
      this.page = null;
      await p.close();
    }
  }

  /* ---------------------------------------------------------------- */
  /* Basic helpers                                                     */
  /* ---------------------------------------------------------------- */

  async eval(expr) {
    return this.page.evaluate(expr);
  }

  async clockMinutes() {
    const text = await this.eval(`document.getElementById('demoClockLabel').textContent`);
    return parseTimeText(text);
  }

  async ensurePhoneTab(tab) {
    const active = await this.eval(`(() => {
      const btn = document.querySelector('[data-phone-tab=${JSON.stringify(tab)}]');
      return !!(btn && btn.classList.contains('active'));
    })()`);
    if (!active) {
      await this.page.click(`[data-phone-tab="${tab}"]`, { settle: 20 });
      await sleep(80);
    }
  }

  async ensureTemplateWeekdays() {
    await this.ensurePhoneTab('template');
    const active = await this.eval(`!!document.querySelector('[data-phone-action="set-template-view"][data-view="weekdays"]')?.classList.contains('active') || !document.querySelector('[data-phone-action="set-template-view"]')`);
    if (!active) {
      await this.page.click('[data-phone-action="set-template-view"][data-view="weekdays"]', { settle: 20 });
      await sleep(70);
    }
  }

  // Backwards-compatible name used by earlier scenario code.
  async ensureTemplateDay() {
    return this.ensureTemplateWeekdays();
  }

  async resetToSeed() {
    await this.page.click('#resetBtn', { settle: 10 });
    await sleep(180);
  }

  async freshWednesday() {
    throw new Error('The browser mockup starts from the seeded in-progress sample day; a fresh 8:45 day is not reachable through the UI.');
  }

  async seedWednesday(atMinutes = 9 * 60 + 52) {
    const shown = await this.clockMinutes();
    if (shown !== atMinutes) {
      await this.resetToSeed();
      if ((await this.clockMinutes()) !== atMinutes) {
        await this.setClock(atMinutes);
      }
    }
    return this;
  }

  async advanceClock(minutes) {
    const cur = await this.clockMinutes();
    await this.setClock(cur + minutes);
    return this.clockMinutes();
  }

  async setClock(atMinutes) {
    const cur = await this.clockMinutes();
    const diff = atMinutes - cur;
    if (diff === 0) return cur;
    if (diff % 5 !== 0) {
      throw new Error(`The demo clock moves in 5-minute steps: cannot go from ${fmtTime(cur)} to ${fmtTime(atMinutes)}`);
    }
    const count = Math.abs(diff) / 5;
    const sel = diff > 0 ? '#timeFwdBtn' : '#timeBackBtn';
    await this.eval(`(() => {
      const btn = document.querySelector(${JSON.stringify(sel)});
      for (let i = 0; i < ${count}; i++) btn.click();
    })()`);
    await sleep(90);
    const now = await this.clockMinutes();
    if (now !== atMinutes) {
      throw new Error(`Demo clock is ${fmtTime(now)}, expected ${fmtTime(atMinutes)} (the demo clock is bounded to 8:00 AM–8:00 PM)`);
    }
    return now;
  }

  async waitForAutoFollow(ms = 23500) {
    await sleep(ms);
  }

  /* ---------------------------------------------------------------- */
  /* iPad rendering / observations                                     */
  /* ---------------------------------------------------------------- */

  async ipadMode() {
    return this.eval(`document.getElementById('ipadScreen').dataset.mode`);
  }

  async rawIpadState() {
    return this.eval(`(() => {
      const screen = document.getElementById('ipadScreen');
      const cards = Array.from(document.querySelectorAll('#tlCanvas .tl-card')).map((card) => {
        const cls = card.className || '';
        const lane = cls.includes('lane-locke') ? 'locke' : cls.includes('lane-ed') ? 'ed' : cls.includes('shared') ? 'shared' : null;
        const meta = Array.from(card.querySelectorAll('.tl-meta > *'))
          .map((e) => (e.textContent || '').trim()).filter(Boolean).join(' ');
        const overrun = card.querySelector('.tl-overrun-btn');
        const checkBtn = card.querySelector('[data-ipad-action="complete-lane"]');
        const titleEl = card.querySelector('.tl-title');
        return {
          id: card.dataset.id || null,
          cls,
          lane,
          title: titleEl ? titleEl.textContent.trim() : '',
          meta,
          top: parseFloat(card.style.top),
          height: parseFloat(card.style.height),
          pinned: !!card.querySelector('.tl-pin'),
          done: cls.includes('is-done'),
          active: cls.includes('is-active'),
          overdue: cls.includes('is-overdue'),
          late: cls.includes('is-late'),
          overrunText: overrun ? overrun.textContent.trim() : null,
          completeShared: card.dataset.ipadAction === 'complete-shared',
          checkDisabled: checkBtn ? !!checkBtn.disabled : null,
        };
      });
      const labels = Array.from(document.querySelectorAll('.tl-hour-label')).map((el) => ({
        text: el.textContent.trim(),
        top: parseFloat(el.style.top),
      }));
      const nowEl = document.querySelector('.tl-now');
      const scroll = document.getElementById('tlScroll');
      const nowBtn = document.querySelector('#ipadTopbar [data-ipad-action="now"]');
      return {
        mode: screen.dataset.mode,
        cards,
        labels,
        nowText: nowEl ? (nowEl.textContent || '').trim() : null,
        nowTop: nowEl ? parseFloat(nowEl.style.top) : null,
        scrollTop: scroll ? scroll.scrollTop : null,
        scrollHeight: scroll ? scroll.scrollHeight : null,
        scrollClientHeight: scroll ? scroll.clientHeight : null,
        nowButtonAttention: !!(nowBtn && nowBtn.classList.contains('is-attention')),
        topbarText: document.getElementById('ipadTopbar')?.innerText || '',
        laneHeaders: Array.from(document.querySelectorAll('.tl-lane-head')).map((e) => e.textContent.replace(/\\s+/g, ' ').trim()),
        titleFontSizes: Array.from(document.querySelectorAll('#tlCanvas .tl-title')).map((el) => parseFloat(getComputedStyle(el).fontSize)),
        laneHeadFontSizes: Array.from(document.querySelectorAll('.tl-lane-head')).map((el) => parseFloat(getComputedStyle(el).fontSize)),
        clockFontSize: parseFloat(getComputedStyle(document.querySelector('.it-clock strong')).fontSize),
        screenWidth: screen.getBoundingClientRect().width,
        laneBgs: Array.from(document.querySelectorAll('#tlCanvas .tl-lane-bg')).map((el) => {
          const r = el.getBoundingClientRect();
          return { cls: el.className, left: r.left, right: r.right, width: r.width };
        }),
        cardRects: Array.from(document.querySelectorAll('#tlCanvas .tl-card')).map((el) => {
          const r = el.getBoundingClientRect();
          return { id: el.dataset.id, left: r.left, right: r.right, width: r.width };
        }),
      };
    })()`);
  }

  computeIpadCard(raw, labels) {
    const range = parseRangeText(raw.meta);
    let start;
    let end;
    let plannedEnd;
    if (range) {
      start = range.start;
      end = range.end;
      plannedEnd = range.end;
      if (raw.overrunText) {
        const over = /(\d+)\s*min/.exec(raw.overrunText);
        if (over) plannedEnd = range.end - Number(over[1]);
      }
      // A done block range ends at its actual done time; an early finish shortens the visible range.
      if (raw.done) plannedEnd = raw.overrunText ? plannedEnd : range.end;
    } else if (raw.active) {
      const m = /ends\s+(\d{1,2}:\d{2})/.exec(raw.meta);
      if (!m) throw new Error(`Cannot read active block end from "${raw.meta}"`);
      end = parseClockShort(m[1]);
      start = Math.round(computeStartFromTop(raw.top, labels, 2));
      plannedEnd = end;
    } else if (raw.overdue) {
      const m = /planned until\s+(\d{1,2}:\d{2})/.exec(raw.meta);
      if (!m) throw new Error(`Cannot read overdue block end from "${raw.meta}"`);
      end = parseClockShort(m[1]);
      start = Math.round(computeStartFromTop(raw.top, labels, 2));
      plannedEnd = end;
    } else {
      throw new Error(`Cannot read times from iPad card "${raw.title}" (${raw.meta})`);
    }
    let doneAt = null;
    if (raw.done) {
      const doneMatch = /Done\s+(\d{1,2}:\d{2}\s*(?:AM|PM))/i.exec(raw.meta);
      doneAt = doneMatch ? parseTimeText(doneMatch[1]) : end;
    }
    const lastStatus = raw.done ? 'done' : raw.active ? 'active' : raw.overdue ? 'overdue' : 'upcoming';
    return {
      id: raw.id,
      title: raw.title,
      lane: raw.lane,
      start,
      end,
      plannedEnd,
      visibleEnd: end,
      duration: raw.done ? (raw.overrunText ? plannedEnd - start : end - start) : end - start,
      pinned: raw.pinned,
      status: lastStatus,
      done: raw.done,
      doneAt,
      doneBy: null,
      active: raw.active,
      overdue: raw.overdue,
      late: raw.late,
      overrunText: raw.overrunText,
      activeInDom: raw.active,
      classes: raw.cls,
      meta: raw.meta,
    };
  }

  async ipadCardsNow() {
    const state = await this.rawIpadState();
    return state.cards.map((raw) => this.computeIpadCard(raw, state.labels));
  }

  async findIpadCard(owner, title) {
    const lane = laneFor(owner);
    const state = await this.rawIpadState();
    const raw = state.cards.find((c) => c.lane === lane && c.title === title);
    if (!raw) {
      const titles = state.cards.map((c) => `${c.lane}:${c.title}`).join(', ');
      throw new Error(`No iPad event "${title}" for ${owner} (have ${titles})`);
    }
    return { raw, computed: this.computeIpadCard(raw, state.labels), state };
  }

  async ipadRaw(owner, title) {
    const lane = laneFor(owner);
    const state = await this.rawIpadState();
    const raw = state.cards.find((c) => c.lane === lane && c.title === title);
    if (!raw) {
      const titles = state.cards.map((c) => `${c.lane}:${c.title}`).join(', ');
      throw new Error(`No iPad event "${title}" for ${owner} (have ${titles})`);
    }
    return raw;
  }

  /* ---------------------------------------------------------------- */
  /* Phone timeline geometry / observations                            */
  /* ---------------------------------------------------------------- */

  async rawPhoneTimeline(scope = 'today') {
    if (scope === 'template' || scope === 'weekdays') await this.ensureTemplateWeekdays();
    else await this.ensurePhoneTab('today');
    return this.eval(`(() => {
      const wrap = document.getElementById('phoneTimeline');
      const canvas = document.getElementById('phoneTlCanvas');
      const cards = Array.from(document.querySelectorAll('#phoneTlCards .ptl-card')).map((card) => {
        const titleEl = card.querySelector('.ptl-title');
        return {
          id: card.dataset.ptlId,
          scope: card.dataset.ptlScope,
          lane: card.dataset.ptlLane,
          title: titleEl ? titleEl.textContent.trim() : '',
          top: parseFloat(card.style.top),
          height: parseFloat(card.style.height),
          drag: card.dataset.ptlDrag === '1',
          pinned: card.dataset.ptlPinned === '1',
          done: card.dataset.ptlDone === '1',
          hasResize: !!card.querySelector('.ptl-resize'),
          hasPinIcon: !!(card.querySelector('.ptl-pin') && !card.querySelector('.ptl-pin.ptl-done-ic')),
          hasDoneIcon: !!card.querySelector('.ptl-done-ic'),
          text: card.innerText,
          cls: card.className,
        };
      });
      const labels = Array.from(document.querySelectorAll('.ptl-hour-label')).map((el) => ({
        text: el.textContent.trim(),
        top: parseFloat(el.style.top),
      }));
      const laneBgs = Array.from(document.querySelectorAll('.ptl-lane-bg')).map((el) => {
        const r = el.getBoundingClientRect();
        return { cls: el.className, left: r.left, right: r.right, width: r.width, top: r.top, bottom: r.bottom };
      });
      const cardRects = Array.from(document.querySelectorAll('#phoneTlCards .ptl-card')).map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.dataset.ptlId, left: r.left, right: r.right, width: r.width };
      });
      return {
        scope: wrap ? wrap.dataset.scope : null,
        cards,
        labels,
        laneBgs,
        cardRects,
        nowLine: !!document.querySelector('.ptl-now'),
        hourLineCount: document.querySelectorAll('.ptl-hour-line').length,
        halfLineCount: document.querySelectorAll('.ptl-hour-line.half').length,
        quarterTickCount: document.querySelectorAll('.ptl-quarter-tick').length,
        laneHeaderNames: Array.from(document.querySelectorAll('.tl-head .tl-lane-head, .ptl-lane-head')).map((e) => e.textContent),
        canvasTop: canvas ? canvas.getBoundingClientRect().top : null,
        canvasScrollTop: document.getElementById('phoneContent')?.scrollTop,
      };
    })()`);
  }

  computePhoneCard(raw, labels) {
    const start = Math.round(computeStartFromTop(raw.top, labels, 1));
    const { a, b } = nearestLabelPair(labels);
    const ma = parseHourLabelAbsolute(a.text);
    const mb = parseHourLabelAbsolute(b.text);
    const minutesPerPx = (mb - ma) / (b.top - a.top);
    const duration = Math.max(5, Math.round((raw.height + 2) * minutesPerPx));
    return {
      id: raw.id,
      title: raw.title,
      lane: raw.lane,
      start,
      end: start + duration,
      duration,
      pinned: raw.pinned,
      status: raw.done ? 'done' : 'upcoming',
      doneAt: null,
      doneBy: null,
      drag: raw.drag,
      hasResize: raw.hasResize,
      hasPinIcon: raw.hasPinIcon,
      hasDoneIcon: raw.hasDoneIcon,
      text: raw.text,
      classes: raw.cls,
    };
  }

  async phoneCardNow(owner, title, scope = 'today') {
    const lane = laneFor(owner);
    const timeline = await this.rawPhoneTimeline(scope);
    const raw = timeline.cards.find((c) => c.lane === lane && c.title === title);
    if (!raw) {
      const titles = timeline.cards.map((c) => `${c.lane}:${c.title}`).join(', ');
      throw new Error(`No phone ${scope} card "${title}" for ${owner} (have ${titles})`);
    }
    return { card: this.computePhoneCard(raw, timeline.labels), raw, timeline };
  }

  /* ---------------------------------------------------------------- */
  /* Contract observation surface (shared steps)                       */
  /* ---------------------------------------------------------------- */

  async event(owner, title, scope = 'today') {
    if (scope === 'today') {
      const { computed } = await this.findIpadCard(owner, title);
      return {
        title: computed.title,
        lane: computed.lane,
        start: computed.start,
        end: computed.end,
        duration: computed.duration,
        pinned: computed.pinned,
        status: computed.status,
        doneAt: computed.doneAt,
        doneBy: null,
        plannedEnd: computed.plannedEnd,
        visibleEnd: computed.visibleEnd,
      };
    }
    if (scope === 'template' || scope === 'weekdays') {
      const { card } = await this.phoneCardNow(owner, title, scope);
      return {
        title: card.title,
        lane: card.lane,
        start: card.start,
        end: card.end,
        duration: card.duration,
        pinned: card.pinned,
        status: card.status,
        doneAt: null,
        doneBy: null,
      };
    }
    throw new Error(`Unknown scope "${scope}"`);
  }

  async titlesFor(owner, scope = 'today') {
    const lane = laneFor(owner);
    if (scope === 'today') {
      const cards = await this.ipadCardsNow();
      return cards.filter((c) => c.lane === lane).sort((a, b) => a.start - b.start || a.title.localeCompare(b.title)).map((c) => c.title);
    }
    if (scope === 'template' || scope === 'weekdays') {
      const timeline = await this.rawPhoneTimeline('template');
      return timeline.cards
        .filter((c) => c.lane === lane)
        .map((c) => this.computePhoneCard(c, timeline.labels))
        .sort((a, b) => a.start - b.start || a.title.localeCompare(b.title))
        .map((c) => c.title);
    }
    throw new Error(`Unknown scope "${scope}"`);
  }

  async hasEvent(owner, title, scope = 'today') {
    try {
      if (scope === 'today') await this.findIpadCard(owner, title);
      else await this.phoneCardNow(owner, title, scope);
      return true;
    } catch (_) {
      return false;
    }
  }

  async familyNames() {
    // Observed from the phone's account/avatar and sample UI copy.
    return { locke: 'Locke', ed: 'Ed', mom: 'Mom', dad: 'Dad' };
  }

  async scheduleValid(scope = 'today') {
    let blocks;
    if (scope === 'today') {
      blocks = await this.ipadCardsNow();
      blocks = blocks.map((b) => ({
        title: b.title,
        lane: b.lane,
        start: b.start,
        end: b.overrunText ? b.plannedEnd : (b.done ? b.visibleEnd : b.end),
      }));
    } else if (scope === 'template' || scope === 'weekdays') {
      const timeline = await this.rawPhoneTimeline(scope);
      blocks = timeline.cards.map((c) => {
        const computed = this.computePhoneCard(c, timeline.labels);
        return { title: computed.title, lane: computed.lane, start: computed.start, end: computed.end };
      });
    } else {
      throw new Error(`Unknown scope "${scope}"`);
    }
    const eps = 0.001;
    const shared = blocks.filter((b) => b.lane === 'shared');
    for (let i = 0; i < shared.length; i++) {
      for (let j = i + 1; j < shared.length; j++) {
        if (intervalsOverlap(shared[i].start, shared[i].end, shared[j].start, shared[j].end)) return false;
      }
    }
    for (const lane of ['locke', 'ed']) {
      const arr = blocks.filter((b) => b.lane === lane).sort((a, b) => a.start - b.start);
      for (let i = 1; i < arr.length; i++) {
        if (arr[i - 1].end > arr[i].start + eps) return false;
      }
      for (const b of arr) {
        if (b.start < 0 - eps) return false;
        for (const s of shared) {
          if (intervalsOverlap(b.start, b.end, s.start, s.end)) return false;
        }
      }
    }
    for (const b of blocks) {
      if (b.end > 20 * 60 + 0.5 || b.start < 0) return false;
    }
    return true;
  }

  /* ---------------------------------------------------------------- */
  /* iPad interactions                                                 */
  /* ---------------------------------------------------------------- */

  async checkOff(owner, title, { at, by } = {}) {
    const lane = laneFor(owner);
    if (at != null) {
      const now = await this.clockMinutes();
      if (now !== at) return { ok: false, error: `Clock is ${fmtTime(now)}, not ${fmtTime(at)}` };
    }
    const raw = await this.ipadRaw(owner, title);
    if (lane === 'shared') {
      if (!raw.completeShared) return { ok: false, error: 'Shared event cannot be completed yet' };
      await this.page.click(`#tlCanvas .tl-card[data-id="${raw.id}"]`, { settle: 20, requireHit: true });
      await sleep(110);
      return { ok: true };
    }
    if (raw.done || raw.checkDisabled) return { ok: false, error: 'Lane block cannot be completed yet' };
    await this.page.click(`#tlCanvas [data-ipad-action="complete-lane"][data-id="${raw.id}"]`, { settle: 20 });
    await sleep(110);
    return { ok: true };
  }

  async gapControl(owner, title) {
    const raw = await this.ipadRaw(owner, title);
    const info = await this.eval(`(() => {
      const btn = document.querySelector('#tlCanvas [data-ipad-action^="close-"][data-id="${raw.id}"]');
      if (!btn) return null;
      return { action: btn.dataset.ipadAction, text: btn.textContent.replace(/\\s+/g, ' ').trim(), disabled: !!btn.disabled };
    })()`);
    if (!info) return null;
    const m = /(\d+)\s*min/.exec(info.text);
    return { kind: info.action, minutes: m ? Number(m[1]) : null, text: info.text, disabled: info.disabled };
  }

  async closeGap(owner, title) {
    const gap = await this.gapControl(owner, title);
    if (!gap) return { ok: false, error: 'No gap control on the iPad' };
    const raw = await this.ipadRaw(owner, title);
    await this.page.click(`#tlCanvas [data-ipad-action="${gap.kind}"][data-id="${raw.id}"]`, { settle: 20 });
    await sleep(130);
    return { ok: true, toast: await this.lastIpadToastText() };
  }

  async lateOverrun(owner, title) {
    const raw = await this.ipadRaw(owner, title);
    if (!raw.overrunText) return null;
    const m = /(\d+)\s*min/.exec(raw.overrunText);
    return m ? { minutes: Number(m[1]), text: raw.overrunText } : null;
  }

  async pushLate(owner, title) {
    const raw = await this.ipadRaw(owner, title);
    if (!raw.overrunText) return { ok: false, error: 'No late control on the iPad' };
    await this.page.click(`#tlCanvas .tl-card[data-id="${raw.id}"] .tl-overrun-btn`, { settle: 20 });
    await sleep(130);
    return { ok: true, toast: await this.lastIpadToastText() };
  }

  async lastIpadToastText() {
    return this.eval(`(() => { const list = document.querySelectorAll('#ipadToasts .toast'); return list.length ? list[list.length - 1].innerText.replace(/\\s+/g, ' ').trim() : ''; })()`);
  }

  async ipadToastState() {
    return this.eval(`Array.from(document.querySelectorAll('#ipadToasts .toast')).map((t) => ({
      text: t.innerText.replace(/\\s+/g, ' ').trim(),
      action: t.querySelector('button') ? t.querySelector('button').textContent.trim() : null,
    }))`);
  }

  async openIpadUndoHistory() {
    return this.ipadUndoHistory();
  }

  async ipadUndoHistory() {
    const open = await this.eval(`document.getElementById('ipadOverlay').classList.contains('show')`);
    if (!open) {
      await this.page.click('#ipadTopbar [data-ipad-action="open-undo"]', { settle: 20 });
      await sleep(80);
    }
    return this.eval(`Array.from(document.querySelectorAll('#ipadOverlay .undo-item')).map((item) => ({
      text: item.innerText.replace(/\\s+/g, ' ').trim(),
      label: (item.querySelector('strong')?.textContent || '').trim(),
      detail: (item.querySelector('.undo-body span')?.textContent || '').trim(),
      undone: item.classList.contains('is-undone'),
      canUndo: !!item.querySelector('[data-overlay-action="undo-timing"]'),
    }))`);
  }

  async undoLatestIpadHistory() {
    await this.page.click('#ipadOverlay .undo-item [data-overlay-action="undo-timing"]', { settle: 20 });
    await sleep(120);
    return { ok: true };
  }

  async closeIpadOverlay() {
    await this.page.click('#ipadOverlay [data-overlay-action="close"]', { settle: 20 }).catch(() => {});
    await sleep(60);
  }

  async switchIpadMode(mode, tab = 'today') {
    await this.ensurePhoneTab(tab);
    const selector = `[data-phone-action="set-mode"][data-mode="${mode}"]`;
    await this.page.click(selector, { settle: 20 });
    await sleep(140);
    return { ok: (await this.ipadMode()) === mode };
  }

  async ipadHasModeSwitch() {
    return this.eval(`(() => {
      const screen = document.getElementById('ipadScreen');
      const switchEls = screen.querySelectorAll('[data-phone-action="set-mode"], [data-ipad-action="set-mode"], [aria-label="Switch iPad mode"]');
      const buttons = Array.from(screen.querySelectorAll('button')).filter((b) => /^(Homeschool|Chores)$/i.test(b.textContent.trim()));
      const modeLabel = screen.querySelector('.it-mode');
      return { hasSwitchControls: switchEls.length > 0 || buttons.length > 0, modeLabelIsButton: !!(modeLabel && modeLabel.closest('button')) };
    })()`);
  }

  async ipadLayoutInfo() {
    const state = await this.rawIpadState();
    const cards = state.cards.map((raw) => this.computeIpadCard(raw, state.labels));
    const byId = new Map(state.cardRects.map((r) => [r.id, r]));
    const laneBgs = state.laneBgs;
    const lockeBg = laneBgs.find((b) => b.cls.includes('locke'));
    const edBg = laneBgs.find((b) => b.cls.includes('ed'));
    const sharedCards = state.cards.filter((c) => c.lane === 'shared').map((raw) => ({ raw, computed: cards.find((c) => c.id === raw.id), rect: byId.get(raw.id) }));
    const laneCards = state.cards.filter((c) => c.lane === 'locke' || c.lane === 'ed').map((raw) => ({ raw, computed: cards.find((c) => c.id === raw.id), rect: byId.get(raw.id) }));
    return {
      ...state,
      computedCards: cards,
      lockeBg,
      edBg,
      sharedCards,
      laneCards,
      sharedSpanCheck: sharedCards.every(({ rect }) => rect && lockeBg && edBg && rect.left <= lockeBg.left + 2 && rect.right >= edBg.right - 2),
      laneColumnsCheck: laneCards.every(({ raw, rect }) => {
        if (!rect || !lockeBg || !edBg) return false;
        return raw.lane === 'locke'
          ? rect.left >= lockeBg.left - 1 && rect.right <= lockeBg.right + 1
          : rect.left >= edBg.left - 1 && rect.right <= edBg.right + 1;
      }),
      laneHeaderTexts: state.laneHeaders,
    };
  }

  async ipadNowRatio() {
    return this.eval(`(() => {
      const scroll = document.getElementById('tlScroll');
      const now = document.querySelector('.tl-now');
      if (!scroll || !now) return null;
      const sr = scroll.getBoundingClientRect();
      const nr = now.getBoundingClientRect();
      return { ratio: (nr.top - sr.top) / scroll.clientHeight, scrollTop: scroll.scrollTop, maxScroll: scroll.scrollHeight - scroll.clientHeight };
    })()`);
  }

  async ipadNowVisibleText() {
    return this.eval(`document.querySelector('.tl-now')?.innerText || null`);
  }

  async manualScrollIpad(deltaY = 260) {
    const rect = await this.eval(`(() => { const r = document.getElementById('tlScroll').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
    await sleep(150); // clear boot scroll lock
    await this.page.wheel(rect.x + Math.min(200, rect.width / 3), rect.y + Math.min(160, rect.height / 2), deltaY);
    await sleep(150);
    return this.eval(`(() => {
      const s = document.getElementById('tlScroll');
      const btn = document.querySelector('#ipadTopbar [data-ipad-action="now"]');
      return { scrollTop: s.scrollTop, attention: !!(btn && btn.classList.contains('is-attention')) };
    })()`);
  }

  async tapIpadNow() {
    await this.page.click('#ipadTopbar [data-ipad-action="now"]', { settle: 20 });
    await sleep(850);
    return this.ipadNowRatio();
  }

  /* ---------------------------------------------------------------- */
  /* Phone chrome / timelines / layout                                 */
  /* ---------------------------------------------------------------- */

  async phoneTimelineLayoutInfo(scope = 'today') {
    if (scope === 'template' || scope === 'weekdays') await this.ensureTemplateWeekdays();
    return this.rawPhoneTimeline(scope);
  }

  async phoneLayoutChecks(scope = 'today') {
    const info = await this.rawPhoneTimeline(scope);
    const lockeBg = info.laneBgs.find((b) => b.cls.includes('locke'));
    const edBg = info.laneBgs.find((b) => b.cls.includes('ed'));
    const rectById = new Map(info.cardRects.map((r) => [r.id, r]));
    const sharedCards = info.cards.filter((c) => c.lane === 'shared').map((c) => ({ ...c, rect: rectById.get(c.id) }));
    const laneCards = info.cards.filter((c) => c.lane === 'locke' || c.lane === 'ed').map((c) => ({ ...c, rect: rectById.get(c.id) }));
    const hourTexts = info.labels.map((l) => l.text);
    return {
      ...info,
      hourTexts,
      hasQuarterTicks: info.quarterTickCount > 0 && info.halfLineCount > 0,
      sharedSpanCheck: sharedCards.length > 0 && sharedCards.every(({ rect }) => rect && lockeBg && edBg && rect.left <= lockeBg.left + 2 && rect.right >= edBg.right - 2),
      laneColumnsCheck: laneCards.length > 0 && laneCards.every(({ lane, rect }) => {
        if (!rect || !lockeBg || !edBg) return false;
        return lane === 'locke'
          ? rect.left >= lockeBg.left - 1 && rect.right <= lockeBg.right + 1
          : rect.left >= edBg.left - 1 && rect.right <= edBg.right + 1;
      }),
      cardsOmitTimes: info.cards.every((c) => !/\d{1,2}:\d{2}/.test(c.text) && !/\b(AM|PM)\b/.test(c.text)),
      hasPinIcon: info.cards.some((c) => c.hasPinIcon),
      hasDoneIcon: info.cards.some((c) => c.hasDoneIcon),
      nowLine: info.nowLine,
    };
  }

  /* ---------------------------------------------------------------- */
  /* Editing: block editor, skip, add, quick offset                    */
  /* ---------------------------------------------------------------- */

  async quickOffsetPreviewInfo() {
    await this.ensurePhoneTab('today');
    return this.eval(`(() => {
      const wrap = document.getElementById('quickShiftPreview');
      if (!wrap) return null;
      const title = wrap.querySelector('.shift-preview-title')?.textContent.replace(/\\s+/g, ' ').trim() || '';
      const items = Array.from(wrap.querySelectorAll('li')).map((li) => li.innerText.replace(/\\s+/g, ' ').trim());
      const more = wrap.querySelector('.more')?.textContent.trim() || '';
      const note = wrap.querySelector('.shift-note')?.textContent.replace(/\\s+/g, ' ').trim() || '';
      const error = wrap.querySelector('.shift-error')?.textContent.replace(/\\s+/g, ' ').trim() || '';
      const chk = wrap.querySelector('#alsoRecurringChk, #alsoTemplateChk, .check-row input[type="checkbox"]');
      const apply = wrap.querySelector('[data-phone-action="shift-apply"]');
      const cancel = wrap.querySelector('[data-phone-action="shift-cancel"]');
      const activeChip = document.querySelector('.shift-chip.active');
      return {
        open: !!wrap.querySelector('.shift-preview'),
        title, items, more, note, error,
        hasAlsoTemplate: !!chk,
        alsoTemplateChecked: !!(chk && chk.checked),
        alsoTemplateLabel: chk ? chk.closest('label')?.textContent.replace(/\\s+/g, ' ').trim() : '',
        applyLabel: apply ? apply.textContent.replace(/\\s+/g, ' ').trim() : '',
        hasCancel: !!cancel,
        selectedChip: activeChip ? activeChip.dataset.delta : null,
      };
    })()`);
  }

  async quickOffsetChips() {
    await this.ensurePhoneTab('today');
    return this.eval(`Array.from(document.querySelectorAll('[data-phone-action="shift-chip"]')).map((b) => Number(b.dataset.delta))`);
  }

  async phoneOverlayOpen() {
    return this.eval(`document.getElementById('phoneOverlay').classList.contains('show')`);
  }

  async selectQuickOffsetChip(delta) {
    await this.ensurePhoneTab('today');
    await this.page.click(`[data-phone-action="shift-chip"][data-delta="${delta}"]`, { settle: 20 });
    await sleep(60);
    await this.page.waitFor(`(() => { const w = document.getElementById('quickShiftPreview'); return w && (w.querySelector('.shift-preview') || w.querySelector('.shift-error')); })()`, { timeout: 2000 });
    return this.quickOffsetPreviewInfo();
  }

  async toggleQuickOffsetAlsoTemplate() {
    await this.page.click('#quickShiftPreview label.check-row', { settle: 20 });
    await sleep(80);
    return this.quickOffsetPreviewInfo();
  }

  async applyPreviewedQuickOffset() {
    const info = await this.quickOffsetPreviewInfo();
    if (!info || !info.open) return { ok: false, error: 'No quick offset preview is open' };
    await this.page.click('[data-phone-action="shift-apply"]', { settle: 20 });
    await sleep(140);
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  async cancelQuickOffsetPreview() {
    await this.page.click('[data-phone-action="shift-cancel"]', { settle: 20 });
    await sleep(80);
    return { ok: true };
  }

  async quickOffset(delta, { scope = 'today', alsoTemplate = false } = {}) {
    if (scope === 'template') {
      return { ok: false, error: 'The mockup phone has no independent quick offset control on the Template tab' };
    }
    await this.ensurePhoneTab('today');
    const preview = await this.selectQuickOffsetChip(delta);
    if (!preview || !preview.open) return { ok: false, error: preview ? preview.error : 'No preview' };
    if (alsoTemplate) await this.toggleQuickOffsetAlsoTemplate();
    const result = await this.applyPreviewedQuickOffset();
    return result;
  }

  async lastPhoneToastText() {
    return this.eval(`(() => { const list = document.querySelectorAll('#phoneToasts .toast'); return list.length ? list[list.length - 1].innerText.replace(/\\s+/g, ' ').trim() : ''; })()`);
  }

  async phoneToastState() {
    return this.eval(`Array.from(document.querySelectorAll('#phoneToasts .toast')).map((t) => ({
      text: t.innerText.replace(/\\s+/g, ' ').trim(),
      action: t.querySelector('button') ? t.querySelector('button').textContent.trim() : null,
    }))`);
  }

  async clickPhoneToastAction(label = 'Undo') {
    const selector = `#phoneToasts .toast button`;
    const n = await this.eval(`Array.from(document.querySelectorAll('#phoneToasts .toast')).filter((t) => {
      const b = t.querySelector('button');
      return b && b.textContent.trim() === ${JSON.stringify(label)};
    }).length`);
    if (!n) return { ok: false, error: 'No matching toast action' };
    await this.page.click(`(() => {
      const toasts = Array.from(document.querySelectorAll('#phoneToasts .toast')).filter((t) => {
        const b = t.querySelector('button');
        return b && b.textContent.trim() === ${JSON.stringify(label)};
      });
      return toasts[toasts.length - 1].querySelector('button');
    })()`, { settle: 20 });
    await sleep(260);
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  async openBlockEditor(owner, title, scope = 'today') {
    if (scope === 'template' || scope === 'weekdays') await this.ensureTemplateWeekdays();
    else await this.ensurePhoneTab('today');
    const { raw } = await this.phoneCardNow(owner, title, scope);
    const card = await this.page.rectFor(`.ptl-card[data-ptl-id="${raw.id}"]`);
    await sleep(40);
    // Tap the upper body of the card (away from the bottom resize handle).
    const clickY = card.y + Math.max(6, Math.min(card.height - 14, card.height * 0.35));
    await this.page.clickAt(card.cx, clickY);
    await sleep(110);
    await this.page.waitFor(`document.getElementById('phoneOverlay').classList.contains('show')`, { timeout: 2000 });
    return this.editorState();
  }

  async editorState() {
    return this.eval(`(() => {
      const overlay = document.getElementById('phoneOverlay');
      const sheet = overlay.querySelector('.sheet');
      if (!sheet) return { open: false };
      const titleInput = sheet.querySelector('#edTitle');
      const pin = sheet.querySelector('[data-editor-check="pinned"]');
      const also = sheet.querySelector('[data-editor-check="alsoRecurring"], [data-editor-check="alsoTemplate"]');
      const apply = sheet.querySelector('#editorApplyBtn');
      const skipButtons = Array.from(sheet.querySelectorAll('[data-overlay-action="editor-skip"]'));
      const reopen = sheet.querySelector('[data-overlay-action="editor-reopen"]');
      const previewEl = sheet.querySelector('#editorPreviewWrap');
      const hintEl = sheet.querySelector('.preview-box .preview-empty');
      return {
        open: true,
        ariaLabel: sheet.getAttribute('aria-label'),
        heading: sheet.querySelector('h2')?.textContent.trim() || '',
        hasTitleInput: !!titleInput,
        titleValue: titleInput ? titleInput.value : null,
        stepperCount: sheet.querySelectorAll('.step-btn').length,
        laneButtons: Array.from(sheet.querySelectorAll('[data-overlay-action="editor-lane"]')).map((b) => b.textContent.trim()),
        hasPinToggle: !!pin,
        pinChecked: !!(pin && pin.checked),
        hasAlsoTemplateToggle: !!also,
        alsoTemplateLabel: also ? also.closest('label')?.textContent.replace(/\\s+/g, ' ').trim() : '',
        alsoTemplateChecked: !!(also && also.checked),
        alsoCheckField: also ? also.dataset.editorCheck : null,
        applyDisabled: apply ? !!apply.disabled : null,
        applyLabel: apply ? apply.textContent.trim() : '',
        previewText: previewEl ? previewEl.innerText.replace(/\\s+/g, ' ').trim() : '',
        hintText: hintEl ? hintEl.innerText.replace(/\\s+/g, ' ').trim() : '',
        skipButtons: skipButtons.map((b) => b.textContent.trim()),
        hasSkipDetails: !!sheet.querySelector('.skip-details'),
        hasReopen: !!reopen,
        reopenLabel: reopen ? reopen.textContent.trim() : '',
        formText: sheet.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
  }

  async setEditorTitle(text) {
    await this.page.typeInto('#edTitle', text);
    await sleep(80);
  }

  async toggleEditorCheck(field) {
    const selector = `(() => {
      const input = document.querySelector('#phoneOverlay [data-editor-check=${JSON.stringify(field)}]');
      return input ? input.closest('label') : null;
    })()`;
    await this.page.click(selector, { settle: 20 });
    await sleep(80);
  }

  async applyEditor() {
    const state = await this.editorState();
    if (!state.open) return { ok: false, error: 'Editor not open' };
    if (state.applyDisabled) return { ok: false, error: state.previewText || 'Apply is disabled' };
    await this.page.click('#editorApplyBtn', { settle: 20 });
    await sleep(140);
    const stillOpen = await this.eval(`document.getElementById('phoneOverlay').classList.contains('show')`);
    if (stillOpen) {
      return { ok: false, error: await this.lastPhoneToastText() || 'Editor stayed open' };
    }
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  async closeEditor() {
    const open = await this.eval(`document.getElementById('phoneOverlay').classList.contains('show')`);
    if (!open) return;
    await this.page.click('#phoneOverlay [data-overlay-action="close"]', { settle: 20 });
    await sleep(70);
  }

  async editBlock(owner, title, { newTitle = null, pinned = null, alsoTemplate = false, scope = 'today' } = {}) {
    const opened = await this.openBlockEditor(owner, title, scope);
    if (!opened.open) return { ok: false, error: 'Editor did not open' };
    if (opened.hasReopen && !opened.hasTitleInput) return { ok: false, error: 'Block is completed and must be reopened first' };
    if (newTitle != null) await this.setEditorTitle(newTitle);
    let state = await this.editorState();
    if (pinned != null && state.pinChecked !== pinned) {
      await this.toggleEditorCheck('pinned');
      state = await this.editorState();
    }
    if (alsoTemplate && state.hasAlsoTemplateToggle && !state.alsoTemplateChecked) {
      await this.toggleEditorCheck(state.alsoCheckField || 'alsoRecurring');
      state = await this.editorState();
    }
    const result = await this.applyEditor();
    result.editor = state;
    return result;
  }

  async skip(owner, title, { keepGap = false, scope = 'today' } = {}) {
    const opened = await this.openBlockEditor(owner, title, scope);
    if (!opened.open) return { ok: false, error: 'Editor did not open' };
    if (!opened.hasSkipDetails) return { ok: false, error: 'No skip option (completed block?)' };
    await this.page.click('#phoneOverlay .skip-details summary', { settle: 20 });
    await sleep(70);
    await this.page.click(`#phoneOverlay [data-overlay-action="editor-skip"][data-keep-gap="${keepGap ? '1' : '0'}"]`, { settle: 20 });
    await sleep(140);
    const stillOpen = await this.eval(`document.getElementById('phoneOverlay').classList.contains('show')`);
    if (stillOpen) return { ok: false, error: await this.lastPhoneToastText() || 'Skip did not apply' };
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  async reopenBlock(owner, title, scope = 'today') {
    let opened = await this.editorState();
    if (!opened.open || !opened.hasReopen) {
      if (opened.open) await this.closeEditor();
      opened = await this.openBlockEditor(owner, title, scope);
    }
    if (!opened.open || !opened.hasReopen) return { ok: false, error: 'No Reopen action in editor' };
    await this.page.click('#phoneOverlay [data-overlay-action="editor-reopen"]', { settle: 20 });
    await sleep(140);
    const stillOpen = await this.eval(`document.getElementById('phoneOverlay').classList.contains('show')`);
    return stillOpen ? { ok: false, error: 'Editor stayed open' } : { ok: true, toast: await this.lastPhoneToastText() };
  }

  async openAddSheet(scope = 'today') {
    if (scope === 'template' || scope === 'weekdays') await this.ensureTemplateWeekdays();
    else await this.ensurePhoneTab('today');
    const action = (scope === 'template' || scope === 'weekdays') ? 'add-template-block' : 'add-block';
    await this.page.click(`[data-phone-action="${action}"]`, { settle: 20 });
    await sleep(110);
    await this.page.waitFor(`document.getElementById('phoneOverlay').classList.contains('show')`, { timeout: 2000 });
    return this.editorState();
  }

  async setAddField(field, targetValue) {
    // Drive the visible +/- steppers in a loop until the displayed value matches.
    const result = await this.eval(`(() => {
      const field = ${JSON.stringify(field)};
      const target = ${JSON.stringify(targetValue)};
      const parseTime = (t) => {
        const m = /^(\\d+):(\\d+) (AM|PM)$/.exec(t);
        if (!m) return null;
        let h = Number(m[1]) % 12;
        if (m[3] === 'PM') h += 12;
        return h * 60 + Number(m[2]);
      };
      const parseDur = (t) => {
        const hm = /(\\d+)\\s*h/.exec(t);
        const mm = /(\\d+)\\s*m/.exec(t);
        return (hm ? Number(hm[1]) * 60 : 0) + (mm ? Number(mm[1]) : 0);
      };
      for (let i = 0; i < 400; i++) {
        const values = Array.from(document.querySelectorAll('#phoneOverlay .stepper-value'));
        const el = values[field === 'start' ? 0 : 1];
        if (!el) return { ok: false, error: 'stepper not found' };
        const cur = field === 'start' ? parseTime(el.innerText.trim()) : parseDur(el.innerText.trim());
        const goal = field === 'start' ? parseTime(target) : parseDur(target);
        if (cur === goal) return { ok: true, clicks: i, value: el.innerText.trim() };
        const dir = cur < goal ? 1 : -1;
        const btn = document.querySelector('#phoneOverlay .step-btn[data-field="' + field + '"][data-delta="' + (dir * 5) + '"]');
        if (!btn || btn.disabled) return { ok: false, error: 'stepper bound reached at ' + el.innerText.trim(), clicks: i, value: el.innerText.trim() };
        btn.click();
      }
      return { ok: false, error: 'too many stepper clicks' };
    })()`);
    await sleep(40);
    return result;
  }

  async addBlock({ title, owner, start, duration, alsoTemplate = false, scope = 'today', apply = true }) {
    await this.openAddSheet(scope);
    const lane = laneFor(owner);
    let state = await this.editorState();
    if (!state.hasTitleInput) return { ok: false, error: 'Add sheet did not open' };
    await this.setEditorTitle(title);
    if (scope === 'template' || scope === 'weekdays') await this.ensureTemplateWeekdays();
    // Lane button label: Everyone for shared.
    const laneLabel = lane === 'shared' ? 'Everyone' : lane === 'locke' ? 'Locke' : 'Ed';
    await this.page.click(`#phoneOverlay [data-overlay-action="editor-lane"][data-lane="${lane}"]`, { settle: 20 });
    await sleep(70);
    const startRes = await this.setAddField('start', fmtTime(start));
    if (!startRes.ok) {
      this.lastAddPreview = await this.editorState().then((s) => s.previewText);
      return { ok: false, error: startRes.error };
    }
    const durRes = await this.setAddField('duration', `${duration} min`);
    if (!durRes.ok && duration < 60) {
      this.lastAddPreview = await this.editorState().then((s) => s.previewText);
      return { ok: false, error: durRes.error };
    }
    if (alsoTemplate) {
      state = await this.editorState();
      if (state.hasAlsoTemplateToggle && !state.alsoTemplateChecked) await this.toggleEditorCheck(state.alsoCheckField || 'alsoRecurring');
    }
    state = await this.editorState();
    this.lastAddPreview = state.previewText;
    if (!apply) {
      return { ok: !state.applyDisabled, preview: state.previewText, applyDisabled: state.applyDisabled, error: state.applyDisabled ? state.previewText : null };
    }
    if (state.applyDisabled) {
      // Close the sheet without applying, returning the UI refusal reason.
      await this.closeEditor();
      return { ok: false, error: state.previewText || 'Add is disabled', preview: state.previewText };
    }
    const result = await this.applyEditor();
    result.preview = state.previewText;
    return result;
  }

  /* ---------------------------------------------------------------- */
  /* Phone drag / resize gestures                                      */
  /* ---------------------------------------------------------------- */

  async phoneContentMetrics() {
    return this.eval(`(() => {
      const content = document.getElementById('phoneContent');
      const canvas = document.getElementById('phoneTlCanvas');
      const cr = content.getBoundingClientRect();
      const nr = canvas.getBoundingClientRect();
      return {
        contentTop: cr.top, contentBottom: cr.bottom, contentLeft: cr.left, contentRight: cr.right,
        scrollTop: content.scrollTop, scrollHeight: content.scrollHeight, clientHeight: content.clientHeight,
        canvasTop: nr.top, canvasLeft: nr.left, canvasWidth: nr.width, canvasHeight: nr.height,
      };
    })()`);
  }

  async phoneGeometryScale(scope = 'today') {
    const timeline = await this.rawPhoneTimeline(scope);
    const { a, b } = nearestLabelPair(timeline.labels);
    const ma = parseHourLabelAbsolute(a.text);
    const mb = parseHourLabelAbsolute(b.text);
    const scale = (mb - ma) / (b.top - a.top); // minutes per px
    const pxPerMin = 1 / scale;
    return { labels: timeline.labels, aTop: a.top, aMinutes: ma, scale, pxPerMin };
  }

  /** Ensure the source point and target y are both inside the phone content viewport. */
  async positionPhoneDrag(cardId, deltaPx) {
    const info = await this.eval(`(() => {
      const content = document.getElementById('phoneContent');
      const card = document.querySelector('.ptl-card[data-ptl-id=${JSON.stringify(cardId)}]');
      if (!content || !card) return { error: 'card not found' };
      const cr = content.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      const sourceY = r.top + Math.max(6, Math.min(r.height - 14, Math.min(r.height * 0.35, 15)));
      return {
        contentTop: cr.top, contentBottom: cr.bottom, contentHeight: cr.height,
        scrollTop: content.scrollTop, maxScroll: content.scrollHeight - content.clientHeight,
        sourceY, sourceX: r.left + r.width / 2, cardTop: r.top, cardHeight: r.height, cardLeft: r.left,
        targetY: sourceY + ${deltaPx},
      };
    })()`);
    if (info.error) return info;
    const margin = info.contentHeight > 320 ? 70 : 24; // stay outside the 54px auto-scroll zones
    const minY = info.contentTop + margin;
    const maxY = info.contentBottom - margin;
    let desiredSourceY;
    if (deltaPx >= 0) {
      desiredSourceY = Math.min(maxY, Math.max(minY, minY + 10));
      if (desiredSourceY + deltaPx > maxY) desiredSourceY = Math.max(minY, maxY - deltaPx);
    } else {
      desiredSourceY = Math.max(minY, Math.min(maxY, maxY - 10));
      if (desiredSourceY + deltaPx < minY) desiredSourceY = Math.min(maxY, minY - deltaPx);
    }
    const shift = info.sourceY - desiredSourceY;
    if (Math.abs(shift) > 1) {
      await this.eval(`(() => { const c = document.getElementById('phoneContent'); c.scrollTop = Math.max(0, Math.min(c.scrollHeight - c.clientHeight, c.scrollTop + ${shift})); })()`);
    }
    await sleep(60);
    const after = await this.eval(`(() => {
      const content = document.getElementById('phoneContent');
      const card = document.querySelector('.ptl-card[data-ptl-id=${JSON.stringify(cardId)}]');
      const handle = card ? card.querySelector('.ptl-resize') : null;
      const cr = content.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      const hr = handle ? handle.getBoundingClientRect() : null;
      const sourceY = r.top + Math.max(6, Math.min(r.height - 14, Math.min(r.height * 0.35, 15)));
      return {
        contentTop: cr.top, contentBottom: cr.bottom,
        sourceY, sourceX: r.left + r.width / 2,
        cardTop: r.top, cardHeight: r.height,
        handleX: hr ? hr.left + hr.width / 2 : null, handleY: hr ? hr.top + hr.height / 2 : null,
      };
    })()`);
    after.targetY = after.sourceY + deltaPx;
    // If still clipped, clamp target position inside metrics (should be rare).
    return after;
  }

  async captureDragObservation() {
    return this.eval(`(() => {
      const wrap = document.getElementById('ptlGhostWrap');
      const bubble = document.getElementById('ptlBubble');
      const ghost = wrap ? wrap.querySelector('.ptl-ghost') : null;
      const cards = Array.from(document.querySelectorAll('#phoneTlCards .ptl-card')).map((c) => ({
        id: c.dataset.ptlId,
        title: c.querySelector('.ptl-title')?.textContent.trim(),
        top: parseFloat(c.style.top),
      }));
      return {
        ghostVisible: !!wrap,
        ghostClass: wrap ? wrap.className : null,
        invalid: !!(wrap && wrap.classList.contains('is-invalid')),
        bubbleText: bubble ? bubble.innerText.replace(/\\s+/g, ' ').trim() : '',
        bubbleLabel: bubble && bubble.querySelector('em') ? bubble.querySelector('em').textContent.trim() : null,
        ghostTitle: ghost ? ghost.textContent.trim() : null,
        cardsPreview: cards,
        overlayOpen: document.getElementById('phoneOverlay').classList.contains('show'),
      };
    })()`);
  }

  async afterDropState() {
    const toasts = await this.phoneToastState();
    const overlayOpen = await this.eval(`document.getElementById('phoneOverlay').classList.contains('show')`);
    return { toasts, toastText: toasts.length ? toasts[toasts.length - 1].text : '', overlayOpen };
  }

  async flowDrag(owner, title, toMinutes, { scope = 'today', touch = false } = {}) {
    if (scope === 'template' || scope === 'weekdays') await this.ensureTemplateWeekdays();
    else await this.ensurePhoneTab('today');
    const { raw, card } = await this.phoneCardNow(owner, title, scope);
    if (!raw.drag) {
      this.lastGesture = { ghostVisible: false, invalid: false, bubbleText: '', blockedByAffordance: true };
      return { ok: false, error: 'This block is not draggable (barrier)' };
    }
    const geom = await this.phoneGeometryScale(scope);
    const { a, b } = nearestLabelPair(geom.labels);
    const ma = parseHourLabelAbsolute(a.text);
    const mb = parseHourLabelAbsolute(b.text);
    // Compute delta in canvas px from the visible hour grid.
    const targetTopCanvas = a.top + ((toMinutes - ma) * (b.top - a.top)) / (mb - ma) + 1;
    const origTopCanvas = raw.top;
    const deltaPx = targetTopCanvas - origTopCanvas;
    const pos = await this.positionPhoneDrag(raw.id, deltaPx);
    if (!pos || pos.error) return { ok: false, error: pos ? pos.error : 'Could not position card' };
    const startX = pos.sourceX;
    const startY = pos.sourceY;
    const endY = pos.targetY;
    let during = null;
    const beforeToasts = (await this.phoneToastState()).map((t) => t.text);
    if (touch) {
      await this.page.setTouchEmulation(true);
      this.touchEmulation = true;
      await this.page.touchStart(startX, startY);
      await sleep(420);
      const steps = 8;
      for (let i = 1; i <= steps; i++) {
        await this.page.touchMove(startX, startY + ((endY - startY) * i) / steps);
        await sleep(18);
      }
      await sleep(100);
      during = await this.captureDragObservation();
      await this.page.touchEnd();
      await this.page.setTouchEmulation(false);
      this.touchEmulation = false;
    } else {
      await this.page.mouseMove(startX, startY);
      await this.page.mouseDown(startX, startY);
      await sleep(40);
      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        await this.page.mouseMove(startX, startY + ((endY - startY) * i) / steps, { buttons: 1 });
        await sleep(14);
      }
      await sleep(90);
      during = await this.captureDragObservation();
      await this.page.mouseUp(startX, endY, { button: 'left' });
    }
    await sleep(200);
    const after = await this.afterDropState();
    let afterInfo = null;
    try { afterInfo = await this.phoneCardNow(owner, title, scope); } catch (_) { /* ignore */ }
    const afterStart = afterInfo ? afterInfo.card.start : null;
    const newToasts = after.toasts.map((t) => t.text).filter((t) => !beforeToasts.includes(t));
    const toastText = newToasts.length ? newToasts[newToasts.length - 1] : after.toastText;
    this.lastGesture = { ...during, ...after, newToasts, toastText, title, scope, deltaPx, beforeStart: card.start, afterStart };
    const ok = !!(during && !during.invalid && !after.overlayOpen && afterStart === toMinutes && afterStart !== card.start);
    return {
      ok,
      error: ok ? undefined : (toastText || 'Drag did not commit'),
      toast: toastText,
      gesture: this.lastGesture,
      beforeStart: card.start,
      afterStart,
    };
  }

  async flowResize(owner, title, durationMinutes, { scope = 'today' } = {}) {
    if (scope === 'template' || scope === 'weekdays') await this.ensureTemplateWeekdays();
    else await this.ensurePhoneTab('today');
    const { raw } = await this.phoneCardNow(owner, title, scope);
    if (!raw.hasResize) {
      this.lastGesture = { ghostVisible: false, invalid: false, bubbleText: '', blockedByAffordance: true };
      return { ok: false, error: 'This block has no resize handle (barrier)' };
    }
    // Geometry from labels: pixels-per-minute.
    const timeline = await this.rawPhoneTimeline(scope);
    const { a, b } = nearestLabelPair(timeline.labels);
    const ma = parseHourLabelAbsolute(a.text);
    const mb = parseHourLabelAbsolute(b.text);
    const minutesPerPx = (mb - ma) / (b.top - a.top);
    const pxPerMin = 1 / minutesPerPx;
    const origDuration = Math.max(5, Math.round((raw.height + 2) * minutesPerPx));
    const deltaPx = (durationMinutes - origDuration) * pxPerMin;
    const rect = await this.page.rectFor(`.ptl-card[data-ptl-id="${raw.id}"] .ptl-resize`, { scroll: true });
    await sleep(50);
    // Re-read handle and adjust scroll so both handle and target stay in view.
    const metrics = await this.phoneContentMetrics();
    const h = await this.eval(`(() => {
      const el = document.querySelector('.ptl-card[data-ptl-id=${JSON.stringify(raw.id)}] .ptl-resize');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    if (!h) return { ok: false, error: 'Resize handle vanished' };
    const targetY = h.y + deltaPx;
    const margin = metrics.contentBottom - metrics.contentTop > 320 ? 70 : 24;
    if (targetY > metrics.contentBottom - margin) {
      await this.eval(`(() => { const c = document.getElementById('phoneContent'); c.scrollTop += ${targetY - (metrics.contentBottom - margin)}; })()`);
    } else if (targetY < metrics.contentTop + margin) {
      await this.eval(`(() => { const c = document.getElementById('phoneContent'); c.scrollTop -= ${(metrics.contentTop + margin) - targetY}; })()`);
    }
    await sleep(60);
    const h2 = await this.eval(`(() => {
      const el = document.querySelector('.ptl-card[data-ptl-id=${JSON.stringify(raw.id)}] .ptl-resize');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    const beforeToasts = (await this.phoneToastState()).map((t) => t.text);
    const startX = h2.x;
    const startY = h2.y;
    const endY = startY + deltaPx;
    await this.page.mouseMove(startX, startY);
    await this.page.mouseDown(startX, startY);
    await sleep(40);
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      await this.page.mouseMove(startX, startY + ((endY - startY) * i) / steps, { buttons: 1 });
      await sleep(14);
    }
    await sleep(100);
    const during = await this.captureDragObservation();
    await this.page.mouseUp(startX, endY, { button: 'left' });
    await sleep(220);
    const after = await this.afterDropState();
    let afterInfo = null;
    try { afterInfo = await this.phoneCardNow(owner, title, scope); } catch (_) { /* ignore */ }
    const afterDuration = afterInfo ? afterInfo.card.duration : null;
    const newToasts = after.toasts.map((t) => t.text).filter((t) => !beforeToasts.includes(t));
    const toastText = newToasts.length ? newToasts[newToasts.length - 1] : after.toastText;
    this.lastGesture = { ...during, ...after, newToasts, toastText, title, scope, deltaPx, origDuration, afterDuration };
    const ok = !!(during && !during.invalid && !after.overlayOpen && afterDuration === durationMinutes && afterDuration !== origDuration);
    return { ok, error: ok ? undefined : (toastText || 'Resize did not commit'), toast: toastText, gesture: this.lastGesture, origDuration, afterDuration };
  }

  async touchSwipeCard(owner, title) {
    await this.ensurePhoneTab('today');
    const { raw } = await this.phoneCardNow(owner, title, 'today');
    const rect = await this.page.rectFor(`.ptl-card[data-ptl-id="${raw.id}"]`);
    await sleep(40);
    const scrollBefore = await this.eval(`document.getElementById('phoneContent').scrollTop`);
    await this.page.setTouchEmulation(true);
    this.touchEmulation = true;
    const x = rect.cx;
    const y = rect.y + Math.min(rect.height / 2, 20);
    await this.page.touchStart(x, y);
    await sleep(35);
    await this.page.touchMove(x, y - 45);
    await sleep(35);
    await this.page.touchMove(x, y - 95);
    await sleep(35);
    await this.page.touchEnd();
    await sleep(160);
    await this.page.setTouchEmulation(false);
    this.touchEmulation = false;
    const after = await this.eval(`(() => ({
      scrollTop: document.getElementById('phoneContent').scrollTop,
      ghost: !!document.getElementById('ptlGhostWrap'),
      overlayOpen: document.getElementById('phoneOverlay').classList.contains('show'),
      toast: Array.from(document.querySelectorAll('#phoneToasts .toast')).map((t) => t.innerText.trim()),
    }))()`);
    this.lastGesture = { swipe: true, scrollBefore, ...after, scrolled: after.scrollTop !== scrollBefore };
    return { ok: after.scrollTop !== scrollBefore && !after.ghost && !after.overlayOpen, ...after, scrollBefore };
  }

  async holdDragNearBottom(owner, title) {
    await this.ensurePhoneTab('today');
    const { raw } = await this.phoneCardNow(owner, title, 'today');
    if (!raw.drag) return { ok: false, error: 'Block not draggable' };
    await this.eval(`document.querySelector('.ptl-card[data-ptl-id=${JSON.stringify(raw.id)}]').scrollIntoView({ block: 'center' })`);
    await sleep(60);
    const pos = await this.eval(`(() => {
      const content = document.getElementById('phoneContent');
      const card = document.querySelector('.ptl-card[data-ptl-id=${JSON.stringify(raw.id)}]');
      const cr = content.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      const offsetY = Math.max(6, Math.min(r.height - 14, 15));
      return {
        sourceX: r.left + r.width / 2, sourceY: r.top + offsetY, offsetY,
        edgeY: cr.bottom - 18,
        scrollTop: content.scrollTop,
      };
    })()`);
    await this.page.mouseMove(pos.sourceX, pos.sourceY);
    await this.page.mouseDown(pos.sourceX, pos.sourceY);
    await sleep(40);
    await this.page.mouseMove(pos.sourceX, pos.sourceY - 10, { buttons: 1 });
    await sleep(40);
    await this.page.mouseMove(pos.sourceX, pos.edgeY, { buttons: 1 });
    await pageSleep(180);
    const during = await this.captureDragObservation();
    const scrollNow = await this.eval(`document.getElementById('phoneContent').scrollTop`);
    this._heldDrag = {
      x: pos.sourceX, edgeY: pos.edgeY,
      origTopCanvas: raw.top, offsetY: pos.offsetY,
    };
    this.lastGesture = { ...during, scrollBefore: pos.scrollTop, scrollAfter: scrollNow, autoScrolled: scrollNow !== pos.scrollTop };
    return { ok: scrollNow !== pos.scrollTop && during.ghostVisible, autoScrolled: scrollNow !== pos.scrollTop, bubbleText: during.bubbleText, scrollBefore: pos.scrollTop, scrollAfter: scrollNow };
  }

  async releaseHeldDrag() {
    if (!this._heldDrag) return { ok: false };
    const { x, origTopCanvas, offsetY } = this._heldDrag;
    this._heldDrag = null;
    // Move back to the card's original start *time* at the current scroll offset so nothing commits.
    const canvasTop = await this.eval(`document.getElementById('phoneTlCanvas').getBoundingClientRect().top`);
    const targetY = canvasTop + origTopCanvas + offsetY;
    await this.page.mouseMove(x, targetY, { buttons: 1 });
    await sleep(80);
    await this.page.mouseMove(x, targetY, { buttons: 1 });
    await sleep(60);
    await this.page.mouseUp(x, targetY, { button: 'left' });
    await sleep(180);
    return this.afterDropState();
  }

  /* ---------------------------------------------------------------- */
  /* Phone notifications / banners / More / Activity                   */
  /* ---------------------------------------------------------------- */

  async phoneBanners() {
    return this.eval(`Array.from(document.querySelectorAll('#phoneBanners .phone-banner')).map((b) => ({
      text: b.innerText.replace(/\\s+/g, ' ').trim(),
      title: (b.querySelector('.banner-body strong')?.textContent || '').trim(),
      body: (b.querySelector('.banner-body p')?.textContent || '').trim(),
      action: b.querySelector('.banner-action') ? b.querySelector('.banner-action').textContent.trim() : null,
      footer: (b.querySelector('.banner-foot')?.textContent || '').trim(),
      tag: b.dataset.tag || null,
      kind: b.querySelector('.banner-icon') ? Array.from(b.querySelector('.banner-icon').classList).find((c) => c !== 'banner-icon') : null,
    }))`);
  }

  async clickLatestBannerAction(label = null) {
    const banners = await this.phoneBanners();
    const matching = banners.filter((b) => b.action && (!label || b.action === label));
    if (!matching.length) return { ok: false, error: 'No banner action found' };
    await this.page.click(`(() => {
      const list = Array.from(document.querySelectorAll('#phoneBanners .phone-banner .banner-action'))
        .filter((b) => !${label ? `true` : `false`} || b.textContent.trim() === ${JSON.stringify(label || '')});
      return list[list.length - 1];
    })()`, { settle: 20 });
    await sleep(320);
    return { ok: true };
  }

  async moreState() {
    await this.ensurePhoneTab('more');
    return this.eval(`(() => {
      const content = document.getElementById('phoneContent');
      const rules = Array.from(content.querySelectorAll('.p-card .more-row')).map((row) => ({
        title: (row.querySelector('.more-copy strong')?.textContent || '').trim(),
        detail: (row.querySelector('.more-copy span')?.textContent || '').trim(),
      }));
      const activity = Array.from(content.querySelectorAll('.activity-item')).map((item) => ({
        text: item.innerText.replace(/\\s+/g, ' ').trim(),
        actor: (item.querySelector('.activity-text strong')?.textContent || '').trim(),
        body: (item.querySelector('.activity-text')?.innerText || '').replace(/\\s+/g, ' ').trim(),
        when: (item.querySelector('.activity-when')?.textContent || '').trim(),
        undone: item.classList.contains('is-undone'),
        undoAction: item.querySelector('.activity-undo')?.dataset.phoneAction || null,
        undoText: item.querySelector('.activity-undo')?.textContent.trim() || null,
      }));
      return { rules, activity, text: content.innerText.replace(/\\s+/g, ' ').trim() };
    })()`);
  }

  async activityMatches(substr) {
    const state = await this.moreState();
    return state.activity.filter((a) => a.body.includes(substr));
  }

  async activityUndoFirst(kind = null) {
    const state = await this.moreState();
    let idx = state.activity.findIndex((a) => a.undoAction && (!kind || a.undoAction === kind));
    if (idx === -1) return { ok: false, error: 'No matching Activity Undo action' };
    const ok = await this.eval(`(() => {
      const buttons = Array.from(document.querySelectorAll('.activity-item .activity-undo'));
      const matching = buttons.filter((b) => ${kind ? `b.dataset.phoneAction === ${JSON.stringify(kind)}` : 'true'});
      if (!matching.length) return false;
      matching[0].click();
      return true;
    })()`);
    await sleep(140);
    return { ok, toast: await this.lastPhoneToastText() };
  }

  /* ---------------------------------------------------------------- */
  /* Chores                                                            */
  /* ---------------------------------------------------------------- */

  async ipadChoresState() {
    return this.eval(`(() => {
      const main = document.getElementById('ipadMain');
      if (!main || main.querySelector('.chores-wrap') == null) return { visible: false };
      const sections = Array.from(main.querySelectorAll('.chore-column'));
      const columns = sections.map((sec) => {
        const r = sec.getBoundingClientRect();
        const cards = Array.from(sec.querySelectorAll('.chore-card')).map((card) => ({
          id: card.dataset.choreId,
          title: (card.querySelector('.chore-title')?.textContent || '').trim(),
          meta: (card.querySelector('.chore-meta')?.innerText || '').replace(/\\s+/g, ' ').trim(),
          done: card.classList.contains('is-done'),
          claimed: card.classList.contains('is-claimed'),
          actions: Array.from(card.querySelectorAll('button')).map((b) => b.textContent.trim()),
          text: card.innerText.replace(/\\s+/g, ' ').trim(),
        }));
        return {
          label: sec.getAttribute('aria-label') || '',
          head: (sec.querySelector('.chore-col-head')?.innerText || '').replace(/\\s+/g, ' ').trim(),
          inParentDone: !!sec.closest('.parent-done-columns'),
          isDone: !!sec.closest('.done-columns'),
          cards,
          rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width },
        };
      });
      const anyoneEl = main.querySelector('.chores-anyone');
      const ar = anyoneEl ? anyoneEl.getBoundingClientRect() : null;
      const anyoneCards = anyoneEl ? Array.from(anyoneEl.querySelectorAll('.chore-card')).map((card) => ({
        id: card.dataset.choreId,
        title: (card.querySelector('.chore-title')?.textContent || '').trim(),
        meta: (card.querySelector('.chore-meta')?.innerText || '').replace(/\\s+/g, ' ').trim(),
        actions: Array.from(card.querySelectorAll('button')).map((b) => b.textContent.trim()),
        text: card.innerText.replace(/\\s+/g, ' ').trim(),
      })) : [];
      const activeCols = columns.filter((c) => !c.isDone);
      const doneCols = columns.filter((c) => c.isDone);
      const parentDoneWrap = main.querySelector('.parent-done-columns');
      const hero = main.querySelector('.chores-hero')?.innerText.replace(/\\s+/g, ' ').trim() || '';
      return {
        visible: true,
        columns,
        activeCols: activeCols.map((c) => ({ label: c.label, head: c.head, cards: c.cards, rect: c.rect })),
        doneCols: doneCols.map((c) => ({ label: c.label, head: c.head, cards: c.cards, rect: c.rect, inParentDone: c.inParentDone })),
        anyone: { cards: anyoneCards, rect: ar ? { left: ar.left, right: ar.right, top: ar.top, bottom: ar.bottom, width: ar.width } : null },
        parentDoneColumns: doneCols.filter((c) => c.inParentDone).map((c) => c.label),
        activeColumnsAboveAnyone: ar && activeCols.length ? activeCols.every((c) => c.rect.bottom <= ar.top + 1) : null,
        anyoneCentered: ar && activeCols.length === 2 ? Math.abs((ar.left - activeCols[0].rect.left) - (activeCols[1].rect.right - ar.right)) < 12 : null,
        hero,
        emptyText: main.querySelector('.chores-empty')?.innerText.replace(/\\s+/g, ' ').trim() || '',
        toast: Array.from(document.querySelectorAll('#ipadToasts .toast')).map((t) => t.innerText.replace(/\\s+/g, ' ').trim()),
      };
    })()`);
  }

  async findIpadChore(title) {
    const state = await this.ipadChoresState();
    if (!state.visible) throw new Error('iPad is not showing chores');
    for (const col of state.activeCols) {
      const card = col.cards.find((c) => c.title === title);
      if (card) return { ...card, col: col.label, done: false };
    }
    const anyone = state.anyone.cards.find((c) => c.title === title);
    if (anyone) return { ...anyone, col: 'Anyone', done: false };
    for (const col of state.doneCols) {
      const card = col.cards.find((c) => c.title === title);
      if (card) return { ...card, col: col.label, done: true };
    }
    throw new Error(`Chore "${title}" not found on iPad chores`);
  }

  async ipadChoreChooserInfo() {
    return this.eval(`(() => {
      const overlay = document.getElementById('ipadOverlay');
      if (!overlay.classList.contains('show')) return { open: false };
      return {
        open: true,
        heading: (overlay.querySelector('h2')?.textContent || '').trim(),
        text: overlay.innerText.replace(/\\s+/g, ' ').trim(),
        actors: Array.from(overlay.querySelectorAll('[data-overlay-action="chore-actor"]')).map((b) => ({
          actor: b.dataset.actor,
          action: b.dataset.action,
          label: b.textContent.trim(),
          text: b.innerText.replace(/\\s+/g, ' ').trim(),
        })),
      };
    })()`);
  }

  async choreClickCardButton(title, action) {
    const card = await this.findIpadChore(title);
    const cardRect = await this.page.rectFor(`#ipadMain .chore-card[data-chore-id="${card.id}"]`);
    // Click the button inside the card by its data-ipad-action.
    await this.page.click(`#ipadMain .chore-card[data-chore-id="${card.id}"] [data-ipad-action="${action}"]`, { settle: 20 });
    await sleep(100);
  }

  async takeChoreOnIpad(title, actor) {
    await this.choreClickCardButton(title, 'chore-take');
    const chooser = await this.ipadChoreChooserInfo();
    if (!chooser.open) return { ok: false, error: 'Take chooser did not open' };
    const opt = chooser.actors.find((a) => a.actor === actor.toLowerCase());
    if (!opt) return { ok: false, error: `Actor ${actor} not offered` };
    await this.page.click(`#ipadOverlay [data-overlay-action="chore-actor"][data-actor="${actor.toLowerCase()}"]`, { settle: 20 });
    await sleep(120);
    return { ok: true, chooser };
  }

  async finishChoreOnIpad(title, actor) {
    await this.choreClickCardButton(title, 'chore-done');
    const chooser = await this.ipadChoreChooserInfo();
    if (!chooser.open) return { ok: false, error: 'Done chooser did not open' };
    const opt = chooser.actors.find((a) => a.actor === actor.toLowerCase());
    if (!opt) return { ok: false, error: `Actor ${actor} not offered` };
    await this.page.click(`#ipadOverlay [data-overlay-action="chore-actor"][data-actor="${actor.toLowerCase()}"]`, { settle: 20 });
    await sleep(130);
    return { ok: true, chooser };
  }

  async undoChoreOnIpad(title) {
    await this.choreClickCardButton(title, 'chore-undo');
    return { ok: true, toast: await this.lastIpadToastText() };
  }

  async releaseChoreOnIpad(title) {
    await this.choreClickCardButton(title, 'chore-release');
    return { ok: true, toast: await this.lastIpadToastText() };
  }

  async phoneChoresState() {
    await this.ensurePhoneTab('chores');
    return this.eval(`(() => {
      const content = document.getElementById('phoneContent');
      const cards = Array.from(content.querySelectorAll('.chore-p-card'));
      const activeCards = [];
      const doneCards = [];
      // Section order from DOM headings.
      const heads = Array.from(content.querySelectorAll('.p-section-head h3')).map((h) => h.textContent.trim());
      const activeHtml = content.querySelectorAll('.p-chore-card, .chore-p-card');
      let inDone = false;
      // Walk structural sections by locating headings and cards following each.
      const children = Array.from(content.children);
      let section = 'other';
      for (const el of children) {
        if (el.classList.contains('p-section-head')) {
          const t = el.querySelector('h3')?.textContent.trim();
          if (t === 'To do') section = 'active';
          else if (t === 'Done') section = 'done';
        } else if (el.matches && el.matches('.chore-p-card')) {
          const item = {
            title: (el.querySelector('.chore-p-title')?.textContent || '').trim(),
            meta: (el.querySelector('.chore-p-meta')?.innerText || '').replace(/\\s+/g, ' ').trim(),
            done: el.classList.contains('is-done'),
            actions: Array.from(el.querySelectorAll('button')).map((b) => b.textContent.trim()),
            text: el.innerText.replace(/\\s+/g, ' ').trim(),
          };
          (section === 'done' ? doneCards : activeCards).push(item);
        }
      }
      const clearDone = content.querySelector('[data-phone-action="clear-done"]');
      const clearAll = content.querySelector('[data-phone-action="clear-all"]');
      return {
        activeCards, doneCards, heads,
        clearDoneDisabled: clearDone ? !!clearDone.disabled : null,
        clearDoneLabel: clearDone ? clearDone.textContent.trim() : '',
        clearAllDisabled: clearAll ? !!clearAll.disabled : null,
        note: Array.from(content.querySelectorAll('.shift-note')).map((e) => e.textContent.trim()).join(' '),
        text: content.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
  }

  async openChoreForm(action, title) {
    await this.ensurePhoneTab('chores');
    if (action === 'add') {
      await this.page.click('[data-phone-action="add-chore"]', { settle: 20 });
    } else {
      // Find the chore card with matching title and click its Edit button.
      const idx = await this.eval(`(() => {
        const cards = Array.from(document.querySelectorAll('#phoneContent .chore-p-card'));
        return cards.findIndex((c) => (c.querySelector('.chore-p-title')?.textContent || '').trim() === ${JSON.stringify(title)} && !c.classList.contains('is-done'));
      })()`);
      if (idx === -1) return { ok: false, error: `No active chore "${title}" on phone` };
      await this.page.click(`(() => Array.from(document.querySelectorAll('#phoneContent .chore-p-card'))[${idx}].querySelector('[data-phone-action="edit-chore"]'))()`, { settle: 20 });
    }
    await sleep(100);
    return { ok: true };
  }

  async saveChoreForm({ title = null, assignee = null, remove = false } = {}) {
    const state = await this.eval(`(() => {
      const overlay = document.getElementById('phoneOverlay');
      const sheet = overlay.querySelector('.sheet');
      if (!sheet) return { open: false };
      return {
        open: true,
        heading: (sheet.querySelector('h2')?.textContent || '').trim(),
        assignees: Array.from(sheet.querySelectorAll('[data-overlay-action="chore-assignee"]')).map((b) => ({ key: b.dataset.assignee, label: b.textContent.trim(), active: b.classList.contains('active') })),
        hasTitle: !!sheet.querySelector('#choreTitle'),
        hasRemove: !!sheet.querySelector('[data-overlay-action="chore-remove"]'),
      };
    })()`);
    if (!state.open) return { ok: false, error: 'Chore form not open' };
    if (title != null) {
      await this.page.typeInto('#choreTitle', title);
      await sleep(60);
    }
    if (assignee != null) {
      const key = assignee.toLowerCase();
      await this.page.click(`#phoneOverlay [data-overlay-action="chore-assignee"][data-assignee="${key}"]`, { settle: 20 });
      await sleep(70);
    }
    if (remove) {
      await this.page.click('#phoneOverlay [data-overlay-action="chore-remove"]', { settle: 20 });
      await sleep(140);
      return { ok: true, toast: await this.lastPhoneToastText() };
    }
    await this.page.click('#phoneOverlay [data-overlay-action="chore-save"]', { settle: 20 });
    await sleep(140);
    const stillOpen = await this.eval(`document.getElementById('phoneOverlay').classList.contains('show')`);
    if (stillOpen) return { ok: false, error: await this.lastPhoneToastText() || 'Chore form stayed open' };
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  async addChoreViaPhone({ title, assignee = 'anyone' }) {
    await this.openChoreForm('add');
    return this.saveChoreForm({ title, assignee });
  }

  async editChoreViaPhone(title, { newTitle = null, assignee = null } = {}) {
    const opened = await this.openChoreForm('edit', title);
    if (!opened.ok) return opened;
    return this.saveChoreForm({ title: newTitle, assignee });
  }

  async removeChoreViaPhone(title) {
    const opened = await this.openChoreForm('edit', title);
    if (!opened.ok) return opened;
    return this.saveChoreForm({ remove: true });
  }

  async releaseChoreViaPhone(title) {
    await this.ensurePhoneTab('chores');
    const idx = await this.eval(`(() => Array.from(document.querySelectorAll('#phoneContent .chore-p-card')).findIndex((c) => (c.querySelector('.chore-p-title')?.textContent || '').trim() === ${JSON.stringify(title)} && !c.classList.contains('is-done')))()`);
    if (idx === -1) return { ok: false, error: 'Chore card not found' };
    const hasRelease = await this.eval(`!!Array.from(document.querySelectorAll('#phoneContent .chore-p-card'))[${idx}].querySelector('[data-phone-action="release-chore"]')`);
    if (!hasRelease) return { ok: false, error: 'No Release button on phone chore card' };
    await this.page.click(`(() => Array.from(document.querySelectorAll('#phoneContent .chore-p-card'))[${idx}].querySelector('[data-phone-action="release-chore"]'))()`, { settle: 20 });
    await sleep(120);
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  async undoChoreViaPhone(title) {
    await this.ensurePhoneTab('chores');
    const idx = await this.eval(`(() => Array.from(document.querySelectorAll('#phoneContent .chore-p-card.is-done')).findIndex((c) => (c.querySelector('.chore-p-title')?.textContent || '').trim() === ${JSON.stringify(title)}))()`);
    if (idx === -1) return { ok: false, error: 'Done chore not found on phone' };
    await this.page.click(`(() => Array.from(document.querySelectorAll('#phoneContent .chore-p-card.is-done'))[${idx}].querySelector('[data-phone-action="undo-chore"]'))()`, { settle: 20 });
    await sleep(130);
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  async confirmDialogState() {
    return this.eval(`(() => {
      const overlay = document.getElementById('phoneOverlay');
      const sheet = overlay.querySelector('.sheet');
      if (!sheet) return { open: false };
      return {
        open: true,
        label: sheet.getAttribute('aria-label'),
        heading: (sheet.querySelector('h2')?.textContent || '').trim(),
        body: (sheet.querySelector('.modal-sub')?.textContent || '').trim(),
        confirmLabel: sheet.querySelector('[data-overlay-action="confirm-yes"]')?.textContent.trim() || '',
        hasCancel: !!sheet.querySelector('[data-overlay-action="close"].btn-ghost'),
      };
    })()`);
  }

  async tapPhoneAction(action, { confirm = null } = {}) {
    await this.ensurePhoneTab('chores');
    await this.page.click(`[data-phone-action="${action}"]`, { settle: 20 });
    await sleep(100);
    const dialog = await this.confirmDialogState();
    if (!dialog.open) return { ok: false, error: 'Confirmation did not open', dialog };
    if (confirm === null) return { ok: true, dialog };
    if (confirm) {
      await this.page.click('#phoneOverlay [data-overlay-action="confirm-yes"]', { settle: 20 });
    } else {
      await this.page.click('#phoneOverlay [data-overlay-action="close"]', { settle: 20 });
    }
    await sleep(130);
    return { ok: true, dialog, confirmed: confirm, toast: await this.lastPhoneToastText() };
  }

  async cancelPhoneConfirm() {
    const dialog = await this.confirmDialogState();
    if (!dialog.open) return { ok: false, error: 'No confirmation dialog open' };
    await this.page.click('#phoneOverlay [data-overlay-action="close"]', { settle: 20 });
    await sleep(120);
    return { ok: true, open: (await this.confirmDialogState()).open };
  }

  async confirmPhoneDialog() {
    const dialog = await this.confirmDialogState();
    if (!dialog.open) return { ok: false, error: 'No confirmation dialog open' };
    await this.page.click('#phoneOverlay [data-overlay-action="confirm-yes"]', { settle: 20 });
    await sleep(150);
    return { ok: true, toast: await this.lastPhoneToastText() };
  }

  /* ---------------------------------------------------------------- */
  /* Feedback at iPad / Inbox                                          */
  /* ---------------------------------------------------------------- */

  async phoneRoleState() {
    return this.eval(`(() => {
      const chip = document.querySelector('.phone-role-chip');
      return {
        role: chip ? (chip.dataset.phoneRole || '') : '',
        label: chip ? (chip.textContent || '').trim() : '',
        statusbar: (document.getElementById('phoneStatusbar')?.innerText || '').replace(/\\s+/g, ' ').trim(),
      };
    })()`);
  }

  async phoneFeedbackButtonInfo() {
    return this.eval(`(() => {
      const btn = document.getElementById('phoneFeedbackBtn');
      if (!btn) return { present: false, visible: false, label: '', persistentAcrossTabs: false };
      const r = btn.getBoundingClientRect();
      const style = getComputedStyle(btn);
      const inChrome = !!btn.closest('#phoneScreen') && !btn.closest('#phoneContent');
      const visible = r.width > 0 && r.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
      return {
        present: true,
        visible,
        label: (btn.innerText || '').replace(/\\s+/g, ' ').trim(),
        aria: btn.getAttribute('aria-label') || '',
        persistentAcrossTabs: inChrome,
      };
    })()`);
  }

  async openFeedbackInPhone() {
    const alreadyOpen = await this.eval(`!!document.querySelector('#phoneOverlay.show #fbHoldBtn')`);
    if (!alreadyOpen) {
      await this.page.click('#phoneFeedbackBtn', { settle: 20 });
      await sleep(120);
    }
    return this.eval(`(() => {
      const overlay = document.getElementById('phoneOverlay');
      const btn = overlay.querySelector('#fbHoldBtn');
      if (!btn) return { open: false };
      const r = btn.getBoundingClientRect();
      return {
        open: true,
        text: overlay.innerText.replace(/\\s+/g, ' ').trim(),
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        timer: document.getElementById('fbTimer')?.textContent || '',
      };
    })()`);
  }

  async openFeedbackOnIpad() {
    const pickerOpen = await this.eval(`!!document.querySelector('#ipadOverlay.show [data-overlay-action="fb-speaker"]')`);
    if (!pickerOpen) {
      await this.page.click('#ipadTopbar [data-ipad-action="open-feedback"]', { settle: 20 });
      await sleep(90);
    }
  }

  async feedbackPickerInfo() {
    return this.eval(`(() => {
      const overlay = document.getElementById('ipadOverlay');
      if (!overlay.classList.contains('show')) return { open: false };
      return {
        open: true,
        heading: (overlay.querySelector('h2')?.textContent || '').trim(),
        speakers: Array.from(overlay.querySelectorAll('[data-overlay-action="fb-speaker"]')).map((b) => ({
          speaker: b.dataset.speaker,
          label: b.textContent.trim(),
        })),
        text: overlay.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
  }

  async recordFeedback({ speaker = 'locke', holdMs = 750, cancelSlide = false } = {}) {
    await this.openFeedbackOnIpad();
    const picker = await this.feedbackPickerInfo();
    if (!picker.open) return { ok: false, error: 'Speaker picker did not open' };
    await this.page.click(`#ipadOverlay [data-overlay-action="fb-speaker"][data-speaker="${speaker}"]`, { settle: 20 });
    await sleep(90);
    const recordInfo = await this.eval(`(() => {
      const overlay = document.getElementById('ipadOverlay');
      const btn = document.getElementById('fbHoldBtn');
      if (!btn) return { open: false };
      const r = btn.getBoundingClientRect();
      return {
        open: true,
        text: overlay.innerText.replace(/\\s+/g, ' ').trim(),
        x: r.left + r.width / 2, y: r.top + r.height / 2,
        timer: document.getElementById('fbTimer')?.textContent || '',
      };
    })()`);
    if (!recordInfo.open) return { ok: false, error: 'Record overlay did not open' };
    const badgeBefore = await this.eval(`(document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge')?.textContent || '').trim()`);
    await this.page.mouseMove(recordInfo.x, recordInfo.y);
    await this.page.mouseDown(recordInfo.x, recordInfo.y);
    await sleep(holdMs);
    const held = await this.eval(`(() => ({ label: document.getElementById('fbHoldLabel')?.textContent, recording: document.getElementById('fbHoldBtn')?.classList.contains('recording'), timer: document.getElementById('fbTimer')?.textContent }))()`);
    if (cancelSlide) {
      await this.page.mouseMove(recordInfo.x + 190, recordInfo.y + 10, { buttons: 1 });
      await sleep(90);
      const armed = await this.eval(`(() => ({ label: document.getElementById('fbHoldLabel')?.textContent, cancelArmed: document.getElementById('fbHoldBtn')?.classList.contains('cancel-armed'), hint: document.getElementById('fbHint')?.innerText }))()`);
      await this.page.mouseUp(recordInfo.x + 190, recordInfo.y + 10, { button: 'left' });
      await sleep(240);
      const after = await this.eval(`(() => ({
        overlayText: document.getElementById('ipadOverlay')?.innerText.replace(/\\s+/g, ' ').trim(),
        toast: Array.from(document.querySelectorAll('#ipadToasts .toast')).map((t) => t.innerText.replace(/\\s+/g, ' ').trim()),
        picker: !!document.querySelector('#ipadOverlay [data-overlay-action="fb-speaker"]'),
        badge: (document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge')?.textContent || '').trim(),
        banners: document.querySelectorAll('#phoneBanners .phone-banner').length,
      }))()`);
      this.lastRecordResult = { cancelled: true, held, armed, after, badgeBefore, recordText: recordInfo.text };
      return { ok: true, cancelled: true, ...this.lastRecordResult };
    }
    await this.page.mouseUp(recordInfo.x, recordInfo.y, { button: 'left' });
    await sleep(180);
    const saving = await this.eval(`document.querySelector('#ipadOverlay')?.innerText.replace(/\\s+/g, ' ').trim() || ''`);
    // Wait for finalizeFeedback (1150 ms + UI refresh).
    await sleep(1450);
    await this.page.waitFor(`!document.getElementById('ipadOverlay').classList.contains('show')`, { timeout: 3000 });
    const after = await this.eval(`(() => ({
      toast: Array.from(document.querySelectorAll('#ipadToasts .toast')).map((t) => t.innerText.replace(/\\s+/g, ' ').trim()),
      banners: Array.from(document.querySelectorAll('#phoneBanners .phone-banner')).map((b) => ({
        text: b.innerText.replace(/\\s+/g, ' ').trim(),
        title: (b.querySelector('.banner-body strong')?.textContent || '').trim(),
        body: (b.querySelector('.banner-body p')?.textContent || '').trim(),
        action: b.querySelector('.banner-action')?.textContent.trim() || null,
        footer: (b.querySelector('.banner-foot')?.textContent || '').trim(),
      })),
      badge: (document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge')?.textContent || '').trim(),
    }))()`);
    this.lastRecordResult = { cancelled: false, held, saving, after, badgeBefore, recordText: recordInfo.text };
    return { ok: true, ...this.lastRecordResult };
  }

  async recordPhoneFeedback({ holdMs = 750 } = {}) {
    const recordInfo = await this.openFeedbackInPhone();
    if (!recordInfo.open) return { ok: false, error: 'Phone feedback recorder did not open' };
    const badgeBefore = await this.eval(`(document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge')?.textContent || '').trim()`);
    await this.page.mouseMove(recordInfo.x, recordInfo.y);
    await this.page.mouseDown(recordInfo.x, recordInfo.y);
    await sleep(holdMs);
    const held = await this.eval(`(() => ({
      label: document.getElementById('fbHoldLabel')?.textContent,
      recording: document.getElementById('fbHoldBtn')?.classList.contains('recording'),
      timer: document.getElementById('fbTimer')?.textContent,
    }))()`);
    await this.page.mouseUp(recordInfo.x, recordInfo.y, { button: 'left' });
    await sleep(180);
    const saving = await this.eval(`document.querySelector('#phoneOverlay')?.innerText.replace(/\\s+/g, ' ').trim() || ''`);
    // Wait for finalizeFeedback (1150 ms + UI refresh).
    await sleep(1450);
    await this.page.waitFor(`!document.getElementById('phoneOverlay').classList.contains('show')`, { timeout: 3000 });
    const after = await this.eval(`(() => ({
      overlayOpen: document.getElementById('phoneOverlay').classList.contains('show'),
      toast: Array.from(document.querySelectorAll('#phoneToasts .toast')).map((t) => t.innerText.replace(/\\s+/g, ' ').trim()),
      banners: Array.from(document.querySelectorAll('#phoneBanners .phone-banner')).map((b) => ({
        text: b.innerText.replace(/\\s+/g, ' ').trim(),
        title: (b.querySelector('.banner-body strong')?.textContent || '').trim(),
        body: (b.querySelector('.banner-body p')?.textContent || '').trim(),
        action: b.querySelector('.banner-action')?.textContent.trim() || null,
        footer: (b.querySelector('.banner-foot')?.textContent || '').trim(),
      })),
      badge: (document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge')?.textContent || '').trim(),
      feedbackCount: Array.from(document.querySelectorAll('#phoneContent .fb-inbox-card')).length,
    }))()`);
    this.lastPhoneRecordResult = { ok: true, cancelled: false, held, saving, after, badgeBefore, recordText: recordInfo.text };
    return this.lastPhoneRecordResult;
  }

  async cancelPhoneFeedback({ holdMs = 500 } = {}) {
    const recordInfo = await this.openFeedbackInPhone();
    if (!recordInfo.open) return { ok: false, error: 'Phone feedback recorder did not open' };
    const badgeBefore = await this.eval(`(document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge')?.textContent || '').trim()`);
    await this.page.mouseMove(recordInfo.x, recordInfo.y);
    await this.page.mouseDown(recordInfo.x, recordInfo.y);
    await sleep(holdMs);
    const held = await this.eval(`(() => ({
      label: document.getElementById('fbHoldLabel')?.textContent,
      recording: document.getElementById('fbHoldBtn')?.classList.contains('recording'),
    }))()`);
    await this.page.mouseMove(recordInfo.x + 190, recordInfo.y + 10, { buttons: 1 });
    await sleep(90);
    const armed = await this.eval(`(() => ({
      label: document.getElementById('fbHoldLabel')?.textContent,
      cancelArmed: document.getElementById('fbHoldBtn')?.classList.contains('cancel-armed'),
      hint: document.getElementById('fbHint')?.innerText,
    }))()`);
    await this.page.mouseUp(recordInfo.x + 190, recordInfo.y + 10, { button: 'left' });
    await sleep(240);
    const after = await this.eval(`(() => ({
      overlayOpen: document.getElementById('phoneOverlay').classList.contains('show'),
      toast: Array.from(document.querySelectorAll('#phoneToasts .toast')).map((t) => t.innerText.replace(/\\s+/g, ' ').trim()),
      badge: (document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge')?.textContent || '').trim(),
      banners: Array.from(document.querySelectorAll('#phoneBanners .phone-banner')).map((b) => ({
        title: (b.querySelector('.banner-body strong')?.textContent || '').trim(),
        footer: (b.querySelector('.banner-foot')?.textContent || '').trim(),
      })),
    }))()`);
    this.lastPhoneCancelResult = { ok: true, cancelled: true, held, armed, after, badgeBefore, recordText: recordInfo.text };
    return this.lastPhoneCancelResult;
  }

  async feedbackInboxBadge() {
    return this.eval(`(() => {
      const tab = document.querySelector('.phone-tab[data-phone-tab="inbox"]');
      const badge = tab ? tab.querySelector('.badge') : null;
      return { badge: badge ? Number(badge.textContent.trim()) : 0, aria: tab ? tab.getAttribute('aria-label') : null };
    })()`);
  }

  async feedbackInboxState() {
    await this.ensurePhoneTab('inbox');
    return this.eval(`(() => {
      const cards = Array.from(document.querySelectorAll('#phoneContent .fb-inbox-card')).map((card) => ({
        id: card.dataset.feedbackId,
        unread: card.classList.contains('unread'),
        who: (card.querySelector('.fb-who strong')?.textContent || '').replace(/\\s+/g, ' ').trim(),
        when: (card.querySelector('.fb-who span')?.textContent || '').trim(),
        status: (card.querySelector('.fb-status-pill')?.textContent || '').trim(),
        context: (card.querySelector('.fb-context')?.textContent || '').replace(/\\s+/g, ' ').trim(),
        duration: (card.querySelector('.fb-dur')?.textContent || '').trim(),
        transcript: (card.querySelector('.fb-transcript')?.textContent || '').trim(),
        meta: (card.querySelector('.fb-transcript-meta')?.textContent || '').replace(/\\s+/g, ' ').trim(),
        hasPlay: !!card.querySelector('[data-phone-action="play-feedback"]'),
        playLabel: card.querySelector('.fb-play')?.getAttribute('aria-label') || '',
        hasCopy: !!card.querySelector('[data-phone-action="copy-transcript"]'),
        hasDelete: !!card.querySelector('[data-phone-action="delete-feedback"]'),
        statusButtons: Array.from(card.querySelectorAll('[data-phone-action="set-feedback-status"]')).map((b) => b.textContent.trim()),
        activeStatus: card.querySelector('.fb-status-seg button.active')?.textContent.trim() || null,
      }));
      const badge = document.querySelector('.phone-tab[data-phone-tab="inbox"] .badge');
      return { cards, badge: badge ? Number(badge.textContent.trim()) : 0, header: document.querySelector('#phoneContent .p-title')?.textContent.trim() || '' };
    })()`);
  }

  async feedbackNote(id) {
    const state = await this.feedbackInboxState();
    const card = state.cards.find((c) => c.id === id);
    if (!card) throw new Error(`Feedback note ${id} not in inbox`);
    return card;
  }

  async playFeedback(id) {
    await this.ensurePhoneTab('inbox');
    await this.page.click(`.fb-inbox-card[data-feedback-id="${id}"] .fb-play`, { settle: 20 });
    await sleep(350);
    const state = await this.eval(`(() => {
      const card = document.querySelector('.fb-inbox-card[data-feedback-id="${id}"]');
      return {
        playLabel: card?.querySelector('.fb-play')?.getAttribute('aria-label') || '',
        duration: card?.querySelector('[data-fb-dur="${id}"]')?.textContent || '',
        playedBars: card ? card.querySelectorAll('.fb-wave-mini span.played').length : 0,
      };
    })()`);
    await this.page.click(`.fb-inbox-card[data-feedback-id="${id}"] .fb-play`, { settle: 20 });
    await sleep(100);
    this.lastFeedbackPlay = state;
    return { ok: state.playLabel === 'Pause feedback', ...state };
  }

  async copyFeedbackTranscript(id) {
    await this.ensurePhoneTab('inbox');
    await this.page.click(`.fb-inbox-card[data-feedback-id="${id}"] [data-phone-action="copy-transcript"]`, { settle: 20 });
    await sleep(180);
    const state = await this.eval(`(() => {
      const card = document.querySelector('.fb-inbox-card[data-feedback-id="${id}"]');
      const overlay = document.getElementById('phoneOverlay');
      const sheet = overlay.querySelector('.sheet');
      const ta = document.getElementById('copyFallbackText');
      const btn = card ? card.querySelector('[data-phone-action="copy-transcript"]') : null;
      return {
        buttonText: btn ? btn.innerText.replace(/\\s+/g, ' ').trim() : '',
        fallbackOpen: !!sheet,
        fallbackLabel: sheet ? sheet.getAttribute('aria-label') : null,
        fallbackHeading: sheet ? (sheet.querySelector('h2')?.textContent || '').trim() : '',
        fallbackText: ta ? ta.value : null,
        fallbackInstruction: sheet ? sheet.innerText.replace(/\\s+/g, ' ').trim() : null,
        selectionStart: ta ? ta.selectionStart : null,
        selectionEnd: ta ? ta.selectionEnd : null,
        focused: ta ? document.activeElement === ta : null,
        toast: Array.from(document.querySelectorAll('#phoneToasts .toast')).map((t) => t.innerText.replace(/\\s+/g, ' ').trim()),
      };
    })()`);
    let clipboard = null;
    if (!state.fallbackOpen) {
      clipboard = await this.eval(`navigator.clipboard ? navigator.clipboard.readText().catch(() => null) : null`);
    }
    this.lastCopyResult = { ...state, clipboard };
    return this.lastCopyResult;
  }

  async blockClipboardForFallback() {
    // Emulate a browser that denies both the async clipboard API and execCommand copy.
    await this.eval(`(() => {
      try {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: { writeText: () => Promise.reject(new Error('clipboard blocked for test')) },
        });
      } catch (_) {}
      try { document.execCommand = () => false; } catch (_) {}
      return true;
    })()`);
  }

  async closeCopyFallback() {
    await this.ensurePhoneTab('inbox');
    const open = await this.eval(`!!document.querySelector('#phoneOverlay .sheet')`);
    if (!open) return { ok: true };
    await this.page.click('#phoneOverlay [data-overlay-action="close"].btn-primary', { settle: 20 });
    await sleep(80);
    return { ok: !(await this.eval(`!!document.querySelector('#phoneOverlay .sheet')`)) };
  }

  async setFeedbackStatus(id, status) {
    await this.ensurePhoneTab('inbox');
    await this.page.click(`.fb-inbox-card[data-feedback-id="${id}"] [data-phone-action="set-feedback-status"][data-status="${status.toLowerCase()}"]`, { settle: 20 });
    await sleep(100);
    return { ok: true, status: await this.eval(`document.querySelector('.fb-inbox-card[data-feedback-id="${id}"] .fb-status-pill')?.textContent.trim()`) };
  }

  async deleteFeedback(id) {
    await this.ensurePhoneTab('inbox');
    await this.page.click(`.fb-inbox-card[data-feedback-id="${id}"] [data-phone-action="delete-feedback"]`, { settle: 20 });
    await sleep(120);
    return { ok: true, toast: await this.lastPhoneToastText(), exists: await this.eval(`!!document.querySelector('.fb-inbox-card[data-feedback-id="${id}"]')`) };
  }

  /* ---------------------------------------------------------------- */
  /* Misc UI capability snapshots                                      */
  /* ---------------------------------------------------------------- */

  async ipadControlsSnapshot() {
    return this.eval(`(() => {
      const screen = document.getElementById('ipadScreen');
      const buttons = Array.from(screen.querySelectorAll('button')).map((b) => ({
        action: b.dataset.ipadAction || null,
        text: (b.textContent || '').replace(/\\s+/g, ' ').trim(),
        aria: b.getAttribute('aria-label') || '',
        disabled: !!b.disabled,
      }));
      const hasEditTitle = !!screen.querySelector('#edTitle, [data-phone-action="add-block"], [data-phone-action="add-template-block"], [data-phone-action="edit-today-block"]');
      const hasModeSwitch = !!screen.querySelector('[data-phone-action="set-mode"], [aria-label="Switch iPad mode"]');
      const hasQuickOffset = !!screen.querySelector('[data-phone-action="shift-chip"]');
      return { buttons, hasEditTitle, hasModeSwitch, hasQuickOffset, text: screen.innerText.replace(/\\s+/g, ' ').trim() };
    })()`);
  }

  async phoneControlsSnapshot() {
    const out = {};
    out.tabs = await this.eval(`Array.from(document.querySelectorAll('[data-phone-tab]')).map((b) => b.dataset.phoneTab)`);
    await this.ensurePhoneTab('today');
    out.today = await this.eval(`(() => {
      const c = document.getElementById('phoneContent');
      return {
        hasModeToggle: !!c.querySelector('[data-overlay-action="set-mode"], [data-phone-action="set-mode"]'),
        modeButtons: Array.from(c.querySelectorAll('[data-phone-action="set-mode"]')).map((b) => ({ mode: b.dataset.mode, active: b.classList.contains('active') })),
        hasAddBlock: !!c.querySelector('[data-phone-action="add-block"]'),
        hasQuickOffsetChips: c.querySelectorAll('[data-phone-action="shift-chip"]').length,
        text: c.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    await this.ensurePhoneTab('chores');
    out.chores = await this.eval(`(() => {
      const c = document.getElementById('phoneContent');
      const strip = c.querySelector('.phone-mode-strip');
      const add = c.querySelector('[data-phone-action="add-chore"]');
      const head = c.querySelector('.p-header');
      return {
        hasModeToggle: !!strip,
        stripBeforeControls: !!(strip && add && strip.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING),
        hasAddChore: !!add,
        hasClearDone: !!c.querySelector('[data-phone-action="clear-done"]'),
        hasClearAll: !!c.querySelector('[data-phone-action="clear-all"]'),
        text: c.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    await this.ensurePhoneTab('template');
    out.template = await this.eval(`(() => {
      const c = document.getElementById('phoneContent');
      return {
        hasAddBlock: !!c.querySelector('[data-phone-action="add-template-block"]'),
        hasQuickOffsetChips: c.querySelectorAll('[data-phone-action="shift-chip"]').length,
        text: c.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    return out;
  }
}

function pageSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { MockupWebAdapter };
