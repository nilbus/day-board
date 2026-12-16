/*
 * Day Board — scheduling engine for the clickable mockup.
 * Pure-ish helpers + seed data. Works in the browser and in Node for quick tests.
 */
(function (global) {
  'use strict';

  const DAY_START = 8 * 60 + 45; // 8:45 AM
  const DAY_END = 19 * 60; // 7:00 PM — room for shifted Star Wars and flow cascades
  const LANES = ['locke', 'ed'];
  const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const WEEKDAY_LABELS = {
    monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
    thursday: 'Thursday', friday: 'Friday'
  };
  const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const DAY_LABELS = {
    sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
    thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday'
  };
  const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DEMO_DATE = '2026-12-16'; // Wednesday, December 16, 2026
  const DEMO_DATE_LABEL = 'Wednesday, December 16';
  const MS_DAY = 24 * 60 * 60 * 1000;
  const LANE_LABELS = { locke: 'Locke', ed: 'Ed', shared: 'Shared', family: 'Family', anyone: 'Anyone' };

  const PEOPLE = {
    locke: { id: 'locke', name: 'Locke', color: '#D2614C', soft: '#FBE7E1', ink: '#8C3525' },
    ed: { id: 'ed', name: 'Ed', color: '#2F7D8C', soft: '#E2F1F3', ink: '#1B5662' },
    mom: { id: 'mom', name: 'Mom', color: '#9A5F7E', soft: '#F5E7EE', ink: '#6D3C56' },
    dad: { id: 'dad', name: 'Dad', color: '#526F91', soft: '#E7EEF5', ink: '#344D6B' },
    parent: { id: 'parent', name: 'Parent', color: '#2F5D4B', soft: '#E4EFEA', ink: '#1E4033' },
    family: { id: 'family', name: 'Family', color: '#9A6D2F', soft: '#F5EBD9', ink: '#6B4A1B' }
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const pad2 = (n) => String(n).padStart(2, '0');
  const uid = (prefix = 'b') => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-2)}`;

  /* ------------------------------------------------------------------ */
  /* Dates, weekdays, and recurrence                                     */
  /* ------------------------------------------------------------------ */

  function parseISODate(iso) {
    const parts = String(iso).split('-').map(Number);
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  }
  function toISODate(date) {
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
  }
  function addDays(iso, n) {
    const d = parseISODate(iso);
    d.setUTCDate(d.getUTCDate() + n);
    return toISODate(d);
  }
  function daysBetween(a, b) {
    return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / MS_DAY);
  }
  function dayKeyForDate(iso) {
    return DAY_KEYS[parseISODate(iso).getUTCDay()];
  }
  function dayLabelForDate(iso) {
    return DAY_LABELS[dayKeyForDate(iso)];
  }
  function isWeekdayDate(iso) {
    const k = dayKeyForDate(iso);
    return k !== 'saturday' && k !== 'sunday';
  }
  function weekdayOrdinal(iso) {
    return Math.floor((parseISODate(iso).getUTCDate() - 1) / 7) + 1;
  }
  function dateLabel(iso) {
    const d = parseISODate(iso);
    return `${DAY_LABELS[dayKeyForDate(iso)]}, ${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  }
  function shortDateLabel(iso) {
    const d = parseISODate(iso);
    return `${DAY_LABELS[dayKeyForDate(iso)].slice(0, 3)} ${d.getUTCDate()}`;
  }
  function nextDays(startIso, count = 7) {
    const out = [];
    for (let i = 0; i < count; i++) out.push(addDays(startIso, i));
    return out;
  }
  function ordinalWord(n) {
    return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : n === 4 ? '4th' : '5th';
  }
  function ordinalListLabel(ordinals) {
    const words = (ordinals || []).slice().sort((a, b) => a - b).map(ordinalWord);
    if (!words.length) return '';
    if (words.length === 1) return words[0];
    return `${words.slice(0, -1).join(', ')} & ${words[words.length - 1]}`;
  }

  /**
   * Normalize a recurrence rule.
   *   null                          → one-off on anchorDate
   *   { type:'weekly', interval:1 } → weekly; interval:N → every N weeks
   *   { type:'nth', ordinals:[1,3] }→ 1st & 3rd weekday of each month
   */
  function normalizeRecurrence(rule) {
    if (rule == null) return { ok: true, rule: null };
    if (typeof rule !== 'object') return { ok: false, error: 'Pick a valid recurrence.' };
    if (rule.type === 'weekly') {
      const interval = rule.interval == null ? 1 : Number(rule.interval);
      if (!Number.isInteger(interval) || interval < 1 || interval > 12) {
        return { ok: false, error: 'Repeat interval must be between 1 and 12 weeks.' };
      }
      return { ok: true, rule: { type: 'weekly', interval } };
    }
    if (rule.type === 'nth') {
      const ordinals = Array.from(new Set((rule.ordinals || [])
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 5)))
        .sort((a, b) => a - b);
      if (!ordinals.length) return { ok: false, error: 'Pick at least one weekday of the month (1st–5th).' };
      return { ok: true, rule: { type: 'nth', ordinals } };
    }
    return { ok: false, error: 'Pick a valid recurrence.' };
  }

  function occursOn(def, dateIso) {
    if (!def || !def.anchorDate) return false;
    const rule = def.recurrence;
    if (!rule) return dateIso === def.anchorDate;
    if (dateIso < def.anchorDate) return false;
    if (dayKeyForDate(dateIso) !== dayKeyForDate(def.anchorDate)) return false;
    if (rule.type === 'weekly') {
      const diff = daysBetween(def.anchorDate, dateIso);
      if (diff < 0 || diff % 7 !== 0) return false;
      return (diff / 7) % Math.max(1, rule.interval || 1) === 0;
    }
    if (rule.type === 'nth') {
      return (rule.ordinals || []).includes(weekdayOrdinal(dateIso));
    }
    return false;
  }

  function eventsForDate(dayEvents, dateIso) {
    return (dayEvents || []).filter((ev) => occursOn(ev, dateIso));
  }

  function recurrenceDescription(rule, anchorDate) {
    const day = dayLabelForDate(anchorDate);
    if (!rule) return `Once on ${shortDateLabel(anchorDate)}`;
    if (rule.type === 'weekly') {
      if (rule.interval === 1) return `Every ${day}`;
      return `Every ${rule.interval} weeks on ${day}`;
    }
    if (rule.type === 'nth') {
      return `${ordinalListLabel(rule.ordinals)} ${day} of each month`;
    }
    return '';
  }

  function fmtTime(m, opts = {}) {
    if (m == null || Number.isNaN(m)) return '';
    m = Math.round(m);
    const h24 = Math.floor(m / 60) % 24;
    const mm = ((m % 60) + 60) % 60;
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    let h = h24 % 12;
    if (h === 0) h = 12;
    if (opts.minutes === false && mm === 0) return `${h} ${suffix}`;
    if (opts.compact) return `${h}:${pad2(mm)}${suffix.toLowerCase().replace('m', '')}`;
    return `${h}:${pad2(mm)} ${suffix}`;
  }
  function fmtRange(start, duration) {
    return `${fmtTime(start)} – ${fmtTime(start + duration)}`;
  }
  function fmtDur(m) {
    m = Math.max(0, Math.round(m));
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return mm ? `${h}h ${mm}m` : `${h}h`;
  }
  function fmtDelta(n) {
    const a = Math.abs(Math.round(n));
    return `${a} min`;
  }

  function baseBlocks(sharedEventTitle) {
    return [
      { id: 'outside', title: 'Play Outside', lane: 'shared', start: 540, duration: 20, pinned: false },
      { id: 'locke-math', title: 'Math', lane: 'locke', start: 560, duration: 40, pinned: false },
      { id: 'ed-la', title: 'Language Arts', lane: 'ed', start: 560, duration: 50, pinned: false },
      { id: 'locke-la', title: 'Language Arts', lane: 'locke', start: 600, duration: 45, pinned: false },
      { id: 'ed-math', title: 'Math', lane: 'ed', start: 610, duration: 45, pinned: false },
      { id: 'locke-typing', title: 'Typing', lane: 'locke', start: 645, duration: 30, pinned: false },
      { id: 'ed-hand', title: 'Handwriting', lane: 'ed', start: 655, duration: 20, pinned: false },
      { id: 'hike', title: sharedEventTitle, lane: 'shared', start: 690, duration: 60, pinned: false },
      { id: 'lunch', title: 'Lunch', lane: 'shared', start: 750, duration: 30, pinned: false },
      { id: 'locke-reading', title: 'Personal Reading', lane: 'locke', start: 780, duration: 30, pinned: false },
      { id: 'ed-duolingo', title: 'Duolingo', lane: 'ed', start: 780, duration: 30, pinned: false },
      { id: 'locke-scripture', title: 'Scripture Study', lane: 'locke', start: 840, duration: 30, pinned: true },
      { id: 'ed-piano', title: 'Piano', lane: 'ed', start: 840, duration: 30, pinned: true },
      { id: 'locke-hand', title: 'Handwriting', lane: 'locke', start: 870, duration: 45, pinned: false },
      { id: 'ed-scripture', title: 'Scripture Study', lane: 'ed', start: 870, duration: 45, pinned: false },
      { id: 'starwars', title: 'Star Wars', lane: 'shared', start: 915, duration: 120, pinned: false }
    ];
  }

  function weekdayBlocksFor() {
    return baseBlocks('Family Hike').map((b) => Object.assign({}, b, {
      status: 'upcoming', doneAt: null, doneBy: null, latePending: false, gapClosed: false, pushedStart: false
    }));
  }

  function seedDayEvents() {
    return [
      {
        id: 'day-coop', title: 'Co-op Day', lane: 'shared', start: 11 * 60 + 30, duration: 60, pinned: true,
        anchorDate: '2026-12-17', recurrence: { type: 'weekly', interval: 1 }
      },
      {
        id: 'day-park', title: 'Park Day', lane: 'shared', start: 17 * 60 + 30, duration: 60, pinned: false,
        anchorDate: '2026-12-18', recurrence: { type: 'weekly', interval: 2 }
      },
      {
        id: 'day-birthday', title: 'Birthday Party', lane: 'shared', start: 14 * 60, duration: 120, pinned: true,
        anchorDate: '2026-12-19', recurrence: null
      },
      {
        id: 'day-soccer', title: 'Soccer Game', lane: 'shared', start: 10 * 60, duration: 60, pinned: true,
        anchorDate: '2026-12-19', recurrence: { type: 'weekly', interval: 1 }
      },
      {
        id: 'day-library', title: 'Library Trip', lane: 'shared', start: 17 * 60 + 15, duration: 45, pinned: true,
        anchorDate: '2026-12-21', recurrence: { type: 'nth', ordinals: [1, 3] }
      }
    ];
  }

  function createSeedData() {
    const weekdaysBlocks = weekdayBlocksFor();
    const dayEvents = seedDayEvents();
    const todayResolved = resolveDayPlan(DEMO_DATE, weekdaysBlocks, dayEvents);
    const todayBlocks = todayResolved.ok ? todayResolved.blocks : weekdayBlocksFor();
    // Seed: Play Outside done slightly early (gap long expired by 9:52).
    const outside = todayBlocks.find((b) => b.id === 'outside');
    outside.status = 'done'; outside.doneAt = 558; outside.doneBy = 'family'; outside.pushedStart = true; outside.gapClosed = false; outside.latePending = false;
    // Seed: Locke's Math finished 14 min early; 8 min of the gap are still usable at 9:52.
    const mMath = todayBlocks.find((b) => b.id === 'locke-math');
    mMath.status = 'done'; mMath.doneAt = 586; mMath.doneBy = 'locke'; mMath.pushedStart = true; mMath.gapClosed = false; mMath.latePending = false;
    // Blocks that already started before the demo clock was seeded.
    ['ed-la'].forEach((id) => { todayBlocks.find((b) => b.id === id).pushedStart = true; });

    const chores = [
      { id: 'c1', title: 'Empty the dishwasher', assignee: 'anyone', claimedBy: null, claimedAt: null, status: 'open', createdAt: 540 },
      { id: 'c2', title: 'Feed the hamster', assignee: 'locke', claimedBy: null, claimedAt: null, status: 'open', createdAt: 540 },
      { id: 'c3', title: 'Take out recycling', assignee: 'ed', claimedBy: null, claimedAt: null, status: 'open', createdAt: 540 },
      { id: 'c6', title: 'Water the plants', assignee: 'anyone', claimedBy: null, claimedAt: null, status: 'open', createdAt: 540 },
      {
        id: 'c4', title: 'Wipe the kitchen table', assignee: 'anyone', claimedBy: 'locke', claimedAt: 555,
        status: 'done', doneBy: 'locke', doneAt: 562, doneDay: 'today',
        previous: { assignee: 'anyone', claimedBy: 'locke', claimedAt: 555, claimedDay: 'today' }
      },
      {
        id: 'c5', title: 'Fold the laundry', assignee: 'anyone', claimedBy: 'ed', claimedAt: 870,
        status: 'done', doneBy: 'ed', doneAt: 870, doneDay: 'yesterday',
        previous: { assignee: 'anyone', claimedBy: 'ed', claimedAt: 870, claimedDay: 'yesterday' }
      }
    ];

    const feedback = [
      {
        id: 'f1', speaker: 'locke', mode: 'homeschool', day: 'today', time: 587, status: 'new', read: false,
        transcript: "When I finish math early, the up arrow should show how many minutes I'm getting back before the next subject starts.",
        context: 'Homeschool · Math done · gap still open', duration: 9, simulated: false, audioKey: null,
        meta: 'On-device transcript'
      },
      {
        id: 'f2', speaker: 'ed', mode: 'chores', day: 'yesterday', time: 852, status: 'planned', read: true,
        transcript: "For shared chores, I want to see who took it so we don't both start the same job. Put their name right on the card.",
        context: 'Chores · 4 items open', duration: 12, simulated: false, audioKey: null,
        meta: 'On-device transcript'
      },
      {
        id: 'f3', speaker: 'family', mode: 'homeschool', day: 'monday', time: 1180, status: 'done', read: true,
        transcript: "It would help if the family hike waited until both lanes were free — and showed an up arrow when we could all go earlier.",
        context: 'Homeschool · Afternoon planning', duration: 8, simulated: false, audioKey: null,
        meta: 'On-device transcript'
      }
    ];

    const activity = [
      { id: 'a-seed-1', day: 'yesterday', time: 870, actor: 'Ed', kind: 'chore', text: 'Finished “Fold the laundry” (shared chore)' },
      { id: 'a-seed-2', day: 'monday', time: 1165, actor: 'Parent', kind: 'shift', text: 'Moved Star Wars 15 min later' },
      { id: 'a-seed-3', day: 'today', time: 558, actor: 'Family', kind: 'complete', text: 'Play Outside completed 2 min early' },
      { id: 'a-seed-4', day: 'today', time: 562, actor: 'Locke', kind: 'chore', text: 'Finished “Wipe the kitchen table”' },
      { id: 'a-seed-5', day: 'today', time: 586, actor: 'Locke', kind: 'complete', text: 'Math completed 14 min early — gap open' }
    ];

    return {
      simNow: 9 * 60 + 52,
      todayDate: DEMO_DATE,
      ipadMode: 'homeschool',
      weekdaysBlocks,
      dayEvents,
      todayBlocks,
      chores,
      feedback,
      activity
    };
  }

  /* ------------------------------------------------------------------ */
  /* Basic helpers                                                       */
  /* ------------------------------------------------------------------ */

  const byStart = (a, b) => a.start - b.start || (a.lane === 'shared' ? -1 : 1);
  const endOf = (b) => b.start + b.duration;

  function getShared(blocks) {
    return blocks.filter((b) => b.lane === 'shared').sort(byStart);
  }
  function getLaneOnly(blocks, lane) {
    return blocks.filter((b) => b.lane === lane).sort(byStart);
  }

  /**
   * Done blocks that finished early keep their planned duration only while a gap is
   * still open. Once the gap is closed (or the clock passes the planned end), shrink
   * the duration to the actual span so later schedule math uses the real interval.
   */
  function normalizeBlocks(blocks, simNow) {
    const out = clone(blocks);
    out.forEach((b) => {
      if (b.status === 'done' && b.doneAt != null && !b.latePending) {
        const plannedEnd = b.start + b.duration;
        if (b.doneAt < plannedEnd) {
          if (b.gapClosed || (simNow != null && simNow >= plannedEnd)) {
            b.duration = Math.max(1, b.doneAt - b.start);
            b.gapClosed = true;
          }
        }
      }
    });
    return out;
  }

  function effectiveEnd(b) {
    if (b.status === 'done' && b.doneAt != null && !b.latePending) {
      const plannedEnd = b.start + b.duration;
      if (b.doneAt < plannedEnd && !b.gapClosed) return b.doneAt;
    }
    return b.start + b.duration;
  }

  function activeBlockIds(blocks, simNow) {
    return new Set(blocks.filter((b) => b.status !== 'done' && b.start <= simNow && simNow < b.start + b.duration).map((b) => b.id));
  }
  function overdueBlockIds(blocks, simNow) {
    return new Set(blocks.filter((b) => b.status !== 'done' && simNow >= b.start + b.duration).map((b) => b.id));
  }

  /* ------------------------------------------------------------------ */
  /* Validation                                                          */
  /* ------------------------------------------------------------------ */

  function validateSchedule(blocks) {
    const eps = 0.001;
    const shared = getShared(blocks);
    // shared events don't overlap each other
    for (let i = 0; i < shared.length; i++) {
      for (let j = i + 1; j < shared.length; j++) {
        const a = shared[i], b = shared[j];
        if (a.start < b.start + b.duration - eps && b.start < a.start + a.duration - eps) {
          return { ok: false, error: `“${a.title}” and “${b.title}” overlap` };
        }
      }
    }
    for (const lane of LANES) {
      const arr = getLaneOnly(blocks, lane);
      for (let i = 1; i < arr.length; i++) {
        const a = arr[i - 1], b = arr[i];
        if (a.start + a.duration > b.start + eps) {
          return { ok: false, error: `“${a.title}” overlaps “${b.title}” in ${LANE_LABELS[lane]}’s lane` };
        }
      }
      for (const b of arr) {
        if (b.start < -eps) return { ok: false, error: `“${b.title}” starts before midnight` };
        for (const s of shared) {
          if (b.start < s.start + s.duration - eps && s.start < b.start + b.duration - eps) {
            return { ok: false, error: `“${b.title}” overlaps “${s.title}”` };
          }
        }
      }
    }
    return { ok: true };
  }

  /* ------------------------------------------------------------------ */
  /* Push settle: resolves pinned blocks and shared-event sync barriers  */
  /* ------------------------------------------------------------------ */

  function nextPinBarrier(blocks, afterTime, lanes) {
    let barrier = Infinity;
    for (const b of blocks) {
      if (!b.pinned) continue;
      if (lanes && b.lane !== 'shared' && !lanes.includes(b.lane)) continue;
      if (b.start >= afterTime - 0.001) barrier = Math.min(barrier, b.start);
    }
    return barrier;
  }

  function settlePush(inputBlocks, movedIds) {
    const blocks = inputBlocks; // mutated
    const moved = new Set(movedIds);
    const eps = 0.001;
    let changed = true;
    let guard = 0;

    while (changed && guard++ < 60) {
      changed = false;

      // 1. Lane order: moved blocks (and blocks bumped by a moved predecessor) can't
      //    overlap previous blocks or pinned blocks in their own lane / shared pins.
      const pinnedShared = getShared(blocks).filter((s) => s.pinned);
      for (const lane of LANES) {
        const arr = getLaneOnly(blocks, lane);
        const pinnedLane = arr.filter((x) => x.pinned);
        let prevEnd = -Infinity;
        for (const b of arr) {
          if (!b.pinned && (moved.has(b.id) || b.start < prevEnd - eps)) {
            let cand = Math.max(b.start, prevEnd);
            let inner = 0;
            let hit = true;
            while (hit && inner++ < 10) {
              hit = false;
              for (const p of pinnedLane) {
                if (p.id === b.id) continue;
                if (cand < p.start + p.duration - eps && cand + b.duration > p.start + eps) {
                  cand = Math.max(cand, p.start + p.duration);
                  hit = true;
                }
              }
              for (const ps of pinnedShared) {
                if (cand < ps.start + ps.duration - eps && cand + b.duration > ps.start + eps) {
                  cand = Math.max(cand, ps.start + ps.duration);
                  hit = true;
                }
              }
            }
            if (Math.abs(cand - b.start) > eps) {
              b.start = cand;
              moved.add(b.id);
              changed = true;
            }
          }
          prevEnd = Math.max(prevEnd, b.start + b.duration);
        }
      }

      // 2. Shared flexible events get pushed later if a lane block or pinned shared event
      //    runs into them. A push shifts the following segment in both lanes up to the
      //    next pinned block, where the day re-anchors.
      const shared = getShared(blocks);
      let prevSharedEnd = -Infinity;
      for (const s of shared) {
        if (s.pinned) {
          prevSharedEnd = Math.max(prevSharedEnd, s.start + s.duration);
          continue;
        }
        const oldEnd = s.start + s.duration;
        let cand = Math.max(s.start, prevSharedEnd);
        let stable = false, inner = 0;
        while (!stable && inner++ < 40) {
          stable = true;
          for (const b of blocks) {
            if (b.id === s.id) continue;
            if (b.lane === 'shared' && !b.pinned) continue; // other flex shared events follow the sequence
            if (b.start < cand + s.duration - eps && cand < b.start + b.duration - eps) {
              cand = Math.max(cand, b.start + b.duration);
              stable = false;
            }
          }
        }
        if (cand > s.start + eps) {
          const delta = cand - s.start;
          s.start = cand;
          changed = true;
          const barrier = nextPinBarrier(blocks, oldEnd);
          for (const x of blocks) {
            if (x.id === s.id || x.pinned) continue;
            if (x.start >= oldEnd - eps && x.start < barrier - eps) {
              x.start += delta;
              moved.add(x.id);
              changed = true;
            }
          }
          prevSharedEnd = s.start + s.duration;
        } else {
          prevSharedEnd = Math.max(prevSharedEnd, s.start + s.duration);
        }
      }
    }

    const v = validateSchedule(blocks);
    return { ok: v.ok, error: v.error, blocks };
  }

  /* ------------------------------------------------------------------ */
  /* Diffs                                                               */
  /* ------------------------------------------------------------------ */

  function diffBlocks(before, after) {
    const beforeMap = new Map(before.map((b) => [b.id, b]));
    const afterMap = new Map(after.map((b) => [b.id, b]));
    const changes = [];
    for (const b of after) {
      const o = beforeMap.get(b.id);
      if (!o) {
        changes.push({ type: 'added', id: b.id, block: clone(b) });
      } else if (
        o.start !== b.start || o.duration !== b.duration || !!o.pinned !== !!b.pinned ||
        o.title !== b.title || o.lane !== b.lane
      ) {
        changes.push({
          type: 'changed', id: b.id, title: b.title, lane: b.lane,
          before: { start: o.start, duration: o.duration, pinned: !!o.pinned, title: o.title, lane: o.lane },
          after: { start: b.start, duration: b.duration, pinned: !!b.pinned, title: b.title, lane: b.lane }
        });
      }
    }
    for (const o of before) {
      if (!afterMap.has(o.id)) changes.push({ type: 'removed', id: o.id, block: clone(o) });
    }
    return changes;
  }

  /* ------------------------------------------------------------------ */
  /* Completion + gap/overrun detection                                  */
  /* ------------------------------------------------------------------ */

  function completeBlock(blocks, id, actor, simNow) {
    const out = normalizeBlocks(blocks, simNow);
    const b = out.find((x) => x.id === id);
    if (!b) return { ok: false, error: 'Block not found' };
    if (b.status === 'done') return { ok: false, error: 'Already done' };
    if (simNow < b.start) return { ok: false, error: 'This block has not started yet' };
    const plannedEnd = b.start + b.duration;
    b.status = 'done';
    b.doneAt = simNow;
    b.doneBy = actor;
    b.pushedStart = true;
    if (simNow > plannedEnd) {
      b.latePending = true;
      b.gapClosed = true;
    } else if (simNow < plannedEnd) {
      b.latePending = false;
      b.gapClosed = false;
    } else {
      b.latePending = false;
      b.gapClosed = true;
    }
    return { ok: true, blocks: out, block: clone(b) };
  }

  function getLaneGap(blocks, id, simNow) {
    const b = blocks.find((x) => x.id === id);
    if (!b || b.lane === 'shared' || b.status !== 'done' || b.doneAt == null) return null;
    if (b.latePending || b.gapClosed) return null;
    const plannedEnd = b.start + b.duration;
    if (b.doneAt >= plannedEnd) return null;
    if (simNow >= plannedEnd) return null;
    const remaining = Math.floor(plannedEnd - Math.max(simNow, b.doneAt));
    if (remaining < 1) return null;
    return { blockId: id, lane: b.lane, plannedEnd, doneAt: b.doneAt, remaining };
  }

  function getLateOverrun(blocks, id) {
    const b = blocks.find((x) => x.id === id);
    if (!b || b.status !== 'done' || !b.latePending) return null;
    const plannedEnd = b.start + b.duration;
    if (b.doneAt == null || b.doneAt <= plannedEnd) return null;
    return { blockId: id, lane: b.lane, plannedEnd, doneAt: b.doneAt, minutes: b.doneAt - plannedEnd };
  }

  function getSharedPostGap(blocks, id, simNow) {
    const b = blocks.find((x) => x.id === id);
    if (!b || b.lane !== 'shared' || b.status !== 'done' || b.doneAt == null) return null;
    if (b.latePending || b.gapClosed) return null;
    const plannedEnd = b.start + b.duration;
    if (b.doneAt >= plannedEnd || simNow >= plannedEnd) return null;
    const remaining = Math.floor(plannedEnd - Math.max(simNow, b.doneAt));
    if (remaining < 1) return null;
    return { blockId: id, plannedEnd, doneAt: b.doneAt, remaining };
  }

  /** Gap above an upcoming flexible shared event when both lanes are free. */
  function getSharedPreGap(blocks, simNow) {
    const norm = normalizeBlocks(blocks, simNow);
    const shared = getShared(norm);
    const gaps = {};
    for (const s of shared) {
      if (s.status === 'done' || s.pinned || simNow >= s.start) continue;
      let ready = -Infinity;
      for (const other of shared) {
        if (other.id === s.id) continue;
        if (other.start < s.start) ready = Math.max(ready, effectiveEnd(other));
      }
      for (const b of norm) {
        if (b.lane === 'shared') continue;
        if (b.start < s.start) ready = Math.max(ready, effectiveEnd(b));
      }
      const earliest = Math.max(ready === -Infinity ? simNow : ready, simNow);
      const delta = Math.floor(s.start - earliest);
      if (delta >= 1) gaps[s.id] = { blockId: s.id, plannedStart: s.start, earliest, delta };
    }
    // If a shared event is done early with its own open gap, don't also offer a pre-gap
    // for a later shared event — the earlier ↑ will pull the whole segment up.
    for (const doneShared of shared) {
      const pg = getSharedPostGap(norm, doneShared.id, simNow);
      if (!pg) continue;
      for (const key of Object.keys(gaps)) {
        if (gaps[key].plannedStart >= pg.plannedEnd - 0.001) delete gaps[key];
      }
    }
    return gaps;
  }

  /* ------------------------------------------------------------------ */
  /* Pull helpers (earlier shifts)                                       */
  /* ------------------------------------------------------------------ */

  function firstPinStart(blocks, afterTime, lanes) {
    let pin = Infinity;
    for (const b of blocks) {
      if (!b.pinned) continue;
      if (lanes && b.lane !== 'shared' && !lanes.includes(b.lane)) continue;
      if (b.start >= afterTime - 0.001) pin = Math.min(pin, b.start);
    }
    return pin;
  }

  /** Shift a lane-only segment (after oldEnd, before the next shared event or pin) by d (negative). */
  function tryLanePull(cand, lane, oldEnd, d, opts) {
    const barrierShared = getShared(cand).filter((s) => s.start >= oldEnd - 0.001).map((s) => s.start);
    const barrierPin = firstPinStart(cand, oldEnd, [lane]);
    const barrier = Math.min(Infinity, ...barrierShared, barrierPin);
    const affected = getLaneOnly(cand, lane).filter((b) => b.start >= oldEnd - 0.001 && b.start < barrier - 0.001 && !b.pinned);
    for (const b of affected) {
      b.start += d;
      if (opts && opts.simNow != null && opts.template !== true && b.status !== 'done' && b.start < opts.simNow - 0.001) return false;
    }
    return true;
  }

  /** Shift both lanes' blocks after oldEnd up to the first pinned block (and later shared events in that segment) by d (negative). */
  function trySharedPull(cand, oldEnd, d, opts) {
    const pinBarrier = Math.min(
      firstPinStart(cand, oldEnd, ['locke']),
      firstPinStart(cand, oldEnd, ['ed']),
      firstPinStart(cand, oldEnd, ['shared'])
    );
    const affected = cand.filter((b) => !b.pinned && b.start >= oldEnd - 0.001 && b.start < pinBarrier - 0.001);
    for (const b of affected) {
      b.start += d;
      if (opts && opts.simNow != null && opts.template !== true && b.status !== 'done' && b.start < opts.simNow - 0.001) return false;
    }
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Close lane gap (↑), push late overrun (↓), shared gaps              */
  /* ------------------------------------------------------------------ */

  function closeLaneGap(blocks, id, simNow) {
    const gap = getLaneGap(blocks, id, simNow);
    if (!gap) return { ok: false, error: 'No open gap to close' };
    const base = normalizeBlocks(blocks, simNow);
    const b = base.find((x) => x.id === id);
    const oldEnd = b.start + b.duration;

    for (let d = gap.remaining; d >= 1; d--) {
      const cand = clone(base);
      const bc = cand.find((x) => x.id === id);
      bc.duration = Math.max(1, bc.doneAt - bc.start);
      bc.gapClosed = true;
      if (tryLanePull(cand, bc.lane, oldEnd, -d, { simNow })) {
        const v = validateSchedule(cand);
        if (v.ok) {
          return { ok: true, blocks: cand, delta: d, lane: bc.lane, changes: diffBlocks(blocks, cand) };
        }
      }
    }
    return { ok: false, error: 'Cannot pull this lane up any further' };
  }

  function pushLateOverrun(blocks, id, simNow) {
    const over = getLateOverrun(blocks, id);
    if (!over) return { ok: false, error: 'No overrun to push' };
    const out = normalizeBlocks(blocks, simNow == null ? 0 : simNow);
    const b = out.find((x) => x.id === id);
    const oldEnd = b.start + b.duration;
    const delta = b.doneAt - oldEnd;
    const scopeShared = b.lane === 'shared';
    b.duration = b.doneAt - b.start;
    b.latePending = false;

    const moved = new Set();
    if (!b.pinned) moved.add(b.id);
    // Shift the following segment (until the next barrier). If it collides with a flex
    // shared event, settlePush moves that event and its following segment; if it
    // collides with a pin, settlePush jumps it after the pin and pushes from there.
    let barrier;
    if (scopeShared) {
      barrier = nextPinBarrier(out, oldEnd);
    } else {
      const sharedNext = getShared(out).filter((s) => s.id !== b.id && s.start >= oldEnd - 0.001).map((s) => s.start);
      const pinNext = nextPinBarrier(out, oldEnd, [b.lane]);
      barrier = Math.min(Infinity, ...sharedNext, pinNext);
    }
    for (const x of out) {
      if (x.id === b.id || x.pinned) continue;
      const inScope = scopeShared ? true : x.lane === b.lane;
      if (!inScope) continue;
      if (x.start >= oldEnd - 0.001 && x.start < barrier - 0.001) {
        x.start += delta;
        moved.add(x.id);
      }
    }
    const settled = settlePush(out, moved);
    if (!settled.ok) return { ok: false, error: settled.error };
    return { ok: true, blocks: out, delta, lane: b.lane, changes: diffBlocks(blocks, out) };
  }

  function closeSharedGap(blocks, id, simNow) {
    const gaps = getSharedPreGap(blocks, simNow);
    const gap = gaps[id];
    if (!gap) return { ok: false, error: 'No gap above this shared event' };
    const base = normalizeBlocks(blocks, simNow);
    const s = base.find((x) => x.id === id);
    const oldEnd = s.start + s.duration;

    for (let d = gap.delta; d >= 1; d--) {
      const cand = clone(base);
      const sc = cand.find((x) => x.id === id);
      if (trySharedPull(cand, oldEnd, 0, { simNow })) {
        // move shared event itself earlier, then pull the segment after it
        sc.start -= d;
        if (sc.start < simNow - 0.001) continue;
        if (!trySharedPull(cand, oldEnd, -d, { simNow })) continue;
        const v = validateSchedule(cand);
        if (v.ok) return { ok: true, blocks: cand, delta: d, changes: diffBlocks(blocks, cand) };
      }
    }
    return { ok: false, error: 'Cannot pull this shared event up any further' };
  }

  function closeSharedDoneGap(blocks, id, simNow) {
    const gap = getSharedPostGap(blocks, id, simNow);
    if (!gap) return { ok: false, error: 'No shared gap to close' };
    const base = normalizeBlocks(blocks, simNow);
    const s = base.find((x) => x.id === id);
    const oldEnd = s.start + s.duration;

    for (let d = gap.remaining; d >= 1; d--) {
      const cand = clone(base);
      const sc = cand.find((x) => x.id === id);
      sc.duration = Math.max(1, sc.doneAt - sc.start);
      sc.gapClosed = true;
      if (!trySharedPull(cand, oldEnd, -d, { simNow })) continue;
      const v = validateSchedule(cand);
      if (v.ok) return { ok: true, blocks: cand, delta: d, changes: diffBlocks(blocks, cand) };
    }
    return { ok: false, error: 'Cannot pull the shared segment up any further' };
  }

  /* ------------------------------------------------------------------ */
  /* Edit, skip, add                                                     */
  /* ------------------------------------------------------------------ */

  function applyEdit(blocks, id, input, opts = {}) {
    const template = !!opts.template;
    const simNow = opts.simNow;
    // Editing today's future blocks consumes any open early-finish gap as free time
    // (a done block's real span ends at its doneAt, so its unused planned tail is free).
    const base = normalizeBlocks(blocks, template ? null : Infinity);
    const b = base.find((x) => x.id === id);
    if (!b) return { ok: false, error: 'Block not found' };
    if (b.status === 'done') return { ok: false, error: 'Completed blocks are frozen — reopen first' };

    const title = input.title != null ? String(input.title).trim() : b.title;
    if (!title) return { ok: false, error: 'Title is required' };
    const newStart = input.start != null ? Math.round(input.start) : b.start;
    const newDur = input.duration != null ? Math.round(input.duration) : b.duration;
    const newPinned = input.pinned != null ? !!input.pinned : !!b.pinned;
    if (newDur < 5) return { ok: false, error: 'Duration must be at least 5 minutes' };
    if (newStart < 0) return { ok: false, error: 'Start must be after midnight' };

    if (!template && simNow != null) {
      const active = b.start <= simNow;
      if (active && newStart !== b.start) {
        return { ok: false, error: 'This block is already in progress — its start is locked. Adjust duration instead.' };
      }
      if (!active && newStart < simNow - 0.001) {
        return { ok: false, error: 'A new start time cannot be in the past.' };
      }
    }

    const oldStart = b.start, oldEnd = b.start + b.duration;
    const newEnd = newStart + newDur;
    const tailDesired = newEnd - oldEnd;
    const scopeShared = b.lane === 'shared';

    function buildCandidate(d) {
      const cand = clone(base);
      const bc = cand.find((x) => x.id === id);
      bc.title = title;
      bc.start = newStart;
      bc.duration = newDur;
      bc.pinned = newPinned;
      const moved = new Set();

      if (d >= 0) {
        let barrier;
        if (scopeShared) {
          barrier = nextPinBarrier(base, oldEnd);
        } else {
          const sharedNext = getShared(base).filter((s) => s.id !== id && s.start >= oldEnd - 0.001).map((s) => s.start);
          const pinNext = nextPinBarrier(base, oldEnd, [bc.lane]);
          barrier = Math.min(Infinity, ...sharedNext, pinNext);
        }
        for (const x of cand) {
          if (x.id === id || x.pinned) continue;
          const inScope = scopeShared ? true : x.lane === bc.lane;
          if (!inScope) continue;
          if (x.start >= oldEnd - 0.001 && x.start < barrier - 0.001) {
            x.start += d;
            moved.add(x.id);
          }
        }
        if (!newPinned) moved.add(id);
        return { cand, moved };
      }

      // Negative tail change: pull the following segment earlier, stopping at pins/shared events.
      if (!scopeShared) {
        if (!tryLanePull(cand, bc.lane, oldEnd, d, { simNow, template })) return null;
      } else {
        if (!trySharedPull(cand, oldEnd, d, { simNow, template })) return null;
      }
      return { cand, moved };
    }

    if (tailDesired >= 0) {
      const { cand, moved } = buildCandidate(tailDesired);
      const settled = settlePush(cand, moved);
      if (!settled.ok) return { ok: false, error: settled.error };
      return { ok: true, blocks: cand, changes: diffBlocks(base, cand), tailDelta: tailDesired };
    }

    for (let d = tailDesired; d <= 0; d++) {
      const res = buildCandidate(d);
      if (!res) continue;
      const v = validateSchedule(res.cand);
      if (v.ok) {
        return { ok: true, blocks: res.cand, changes: diffBlocks(base, res.cand), tailDelta: d, limited: d !== tailDesired };
      }
    }
    return { ok: false, error: 'Can’t move that early — a fixed block or shared event is in the way.' };
  }

  function applySkip(blocks, id, input = {}, opts = {}) {
    const template = !!opts.template;
    const simNow = opts.simNow;
    const keepGap = !!input.keepGap;
    const base = normalizeBlocks(blocks, template ? null : Infinity);
    const b = base.find((x) => x.id === id);
    if (!b) return { ok: false, error: 'Block not found' };
    if (b.status === 'done') return { ok: false, error: 'Completed blocks are frozen — reopen first' };
    const oldEnd = b.start + b.duration;
    const duration = b.duration;
    const out = base.filter((x) => x.id !== id);
    if (keepGap) {
      return { ok: true, blocks: out, changes: diffBlocks(base, out), removedId: id, pulled: 0 };
    }

    const scopeShared = b.lane === 'shared';
    for (let d = -duration; d <= 0; d++) {
      const cand = clone(out);
      let okPull;
      if (scopeShared) okPull = trySharedPull(cand, oldEnd, d, { simNow, template });
      else okPull = tryLanePull(cand, b.lane, oldEnd, d, { simNow, template });
      if (!okPull) continue;
      if (!template && simNow != null) {
        const beforeMap = new Map(base.map((x) => [x.id, x]));
        const bad = cand.some((x) => x.status !== 'done' && x.start < simNow - 0.001 && (beforeMap.get(x.id)?.start ?? Infinity) > x.start + 0.001);
        if (bad) continue;
      }
      const v = validateSchedule(cand);
      if (v.ok) {
        return { ok: true, blocks: cand, changes: diffBlocks(base, cand), removedId: id, pulled: -d };
      }
    }
    return { ok: false, error: 'Could not close that gap cleanly' };
  }

  function applyAdd(blocks, input, opts = {}) {
    const template = !!opts.template;
    const simNow = opts.simNow;
    const title = String(input.title || '').trim();
    if (!title) return { ok: false, error: 'Title is required' };
    const lane = input.lane;
    if (!['locke', 'ed', 'shared'].includes(lane)) return { ok: false, error: 'Pick a lane' };
    const start = Math.round(input.start);
    const duration = Math.round(input.duration);
    const pinned = !!input.pinned;
    if (start == null || Number.isNaN(start) || start < 0) return { ok: false, error: 'Pick a start time' };
    if (duration < 5) return { ok: false, error: 'Duration must be at least 5 minutes' };
    if (!template && simNow != null && start < simNow - 0.001) {
      return { ok: false, error: 'A new block can’t start in the past.' };
    }
    const base = normalizeBlocks(blocks, template ? null : Infinity);
    const nb = {
      id: input.id || uid(lane === 'shared' ? 's' : 'b'), title, lane, start, duration, pinned,
      status: 'upcoming', doneAt: null, doneBy: null, latePending: false, gapClosed: false, pushedStart: false
    };
    const cand = clone(base);
    cand.push(nb);
    const v0 = validateSchedule(cand);
    if (v0.ok) {
      return { ok: true, blocks: cand, changes: diffBlocks(base, cand), newId: nb.id };
    }

    // Try to make room by pushing flexible blocks in scope.
    const end = start + duration;
    const moved = new Set();
    if (lane === 'shared') {
      // If overlapping an existing shared event or pinned block → let the user pick another time.
      for (const x of base) {
        if (x.lane === 'shared' && x.start < end - 0.001 && start < x.start + x.duration - 0.001) {
          return { ok: false, error: `Overlaps “${x.title}” — pick another time.` };
        }
        if (x.pinned && x.start < end - 0.001 && start < x.start + x.duration - 0.001) {
          return { ok: false, error: `Overlaps pinned “${x.title}” — pick another time.` };
        }
      }
      for (const ln of LANES) {
        const overlaps = getLaneOnly(base, ln).filter((x) => !x.pinned && x.start < end - 0.001 && start < x.start + x.duration - 0.001);
        if (!overlaps.length) continue;
        const first = overlaps[0];
        const delta = end - first.start;
        const barrier = nextPinBarrier(base, first.start, [ln]);
        for (const y of cand) {
          if (y.id === nb.id) continue;
          if (y.lane === ln && !y.pinned && y.start >= first.start - 0.001 && y.start < barrier - 0.001) {
            y.start += delta; moved.add(y.id);
          }
        }
      }
    } else {
      // Lane block: can't overlap pin or shared event; push lane flex blocks.
      for (const x of base) {
        if (x.pinned && x.start < end - 0.001 && start < x.start + x.duration - 0.001) {
          return { ok: false, error: `Overlaps pinned “${x.title}” — pick another time.` };
        }
        if (x.lane === 'shared' && x.start < end - 0.001 && start < x.start + x.duration - 0.001) {
          return { ok: false, error: `Overlaps shared “${x.title}” — pick another time.` };
        }
      }
      const overlaps = getLaneOnly(base, lane).filter((x) => !x.pinned && x.start < end - 0.001 && start < x.start + x.duration - 0.001);
      if (overlaps.length) {
        const first = overlaps[0];
        const delta = end - first.start;
        const sharedNext = getShared(base).filter((s) => s.start >= first.start - 0.001).map((s) => s.start);
        const barrier = Math.min(nextPinBarrier(base, first.start, [lane]), ...sharedNext);
        for (const y of cand) {
          if (y.id === nb.id) continue;
          if (y.lane === lane && !y.pinned && y.start >= first.start - 0.001 && y.start < barrier - 0.001) {
            y.start += delta; moved.add(y.id);
          }
        }
      }
    }
    const settled = settlePush(cand, moved);
    if (!settled.ok) return { ok: false, error: settled.error };
    return { ok: true, blocks: cand, changes: diffBlocks(base, cand), newId: nb.id };
  }

  /* ------------------------------------------------------------------ */
  /* Phone direct-manipulation flow: drag, resize, flow around barriers  */
  /* ------------------------------------------------------------------ */

  function overlapsInterval(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd - 0.001 && bStart < aEnd - 0.001;
  }

  function isActiveAt(b, simNow) {
    return b.status !== 'done' && simNow != null && b.start <= simNow + 0.001 && simNow < b.start + b.duration - 0.001;
  }

  /**
   * Move or resize one event using the parent-phone drag rules:
   *  - pinned, active, and completed events are immovable barriers
   *  - the dragged/resized event may directly push flexible Everyone events (and the
   *    Everyone chain they run into)
   *  - indirectly pushed lane events flow after Everyone events and other barriers
   *    without moving them
   *  - a drag/resize cannot overlap a pinned/active/completed barrier (caller shows no-drop)
   *  - shrinking pulls following events up to the next barrier (lane events for a lane
   *    event; both lanes + Everyone segment for an Everyone event)
   *
   * input: { start } for a drag, { duration } for a resize (both optional)
   * opts:  { simNow } for today, { template: true } for templates
   */
  function applyFlowEdit(blocks, id, input = {}, opts = {}) {
    const template = !!opts.template;
    const simNow = opts.simNow;
    const ctx = { template, simNow };
    const base = normalizeBlocks(blocks, template ? null : Infinity);
    const d0 = base.find((b) => b.id === id);
    if (!d0) return { ok: false, error: 'Event not found' };
    if (d0.pinned) return { ok: false, error: 'Fixed events can’t be dragged or resized. Unpin it first.' };
    if (d0.status === 'done') return { ok: false, error: 'Completed events are frozen.' };
    const oldStart = d0.start, oldEnd = d0.start + d0.duration;
    const activeD = !template && isActiveAt(d0, simNow);
    if (activeD) {
      const wantsMove = input.start != null && Math.round(input.start) !== oldStart;
      if (wantsMove) return { ok: false, error: 'This event is already in progress — you can resize it, not move it.' };
      if (input.duration == null) return { ok: false, error: 'This event is already in progress.' };
    }

    const newStart = input.start != null ? Math.round(input.start) : oldStart;
    const newDur = input.duration != null ? Math.round(input.duration) : d0.duration;
    if (newDur < 15) return { ok: false, error: 'Minimum duration is 15 minutes.' };
    if (newStart < 0) return { ok: false, error: 'That would start before the day begins.' };
    if (!template && simNow != null && newStart < simNow - 0.001 && !(activeD && newStart === oldStart)) {
      return { ok: false, error: 'Can’t move an event into the past.' };
    }
    const newEnd = newStart + newDur;
    if (activeD && newEnd < simNow - 0.001) {
      return { ok: false, error: 'An in-progress event can’t end in the past.' };
    }
    if (newEnd > DAY_END + 0.001) return { ok: false, invalidReason: 'overflow', error: 'That would run past the end of the schedule.' };

    const work = clone(base);
    const D = work.find((b) => b.id === id);
    D.start = newStart;
    D.duration = newDur;

    const fixedBarrier = (b) => b.pinned || b.status === 'done' || (!template && isActiveAt(b, simNow));
    const laneScope = (other, lane) => lane === 'shared' ? true : (other.lane === 'shared' || other.lane === lane);

    // ---- Shrinking: pull following events up to the next barrier ----
    const isShrink = input.duration != null && newEnd < oldEnd - 0.001 && newStart === oldStart;
    if (isShrink) {
      const delta = oldEnd - newEnd;
      let barrierStart = Infinity;
      for (const R of work) {
        if (R.id === id) continue;
        const isBarrier = fixedBarrier(R) || (D.lane !== 'shared' && R.lane === 'shared');
        if (!isBarrier) continue;
        if (!laneScope(R, D.lane)) continue;
        if (R.start >= oldEnd - 0.001) barrierStart = Math.min(barrierStart, R.start);
      }
      const affected = work.filter((b) => {
        if (b.id === id || fixedBarrier(b)) return false;
        if (!laneScope(b, D.lane)) return false;
        return b.start >= oldEnd - 0.001 && b.start < barrierStart - 0.001;
      });
      for (const b of affected) b.start = Math.max(0, b.start - delta);
      const v = validateSchedule(work);
      if (!v.ok) return { ok: false, error: v.error };
      return { ok: true, blocks: work, changes: diffBlocks(base, work), draggedId: id, pulled: delta, affectedIds: affected.map((b) => b.id) };
    }

    // ---- Push / grow / drag ----
    const fixed = work.filter((b) => b.id !== id && fixedBarrier(b));
    const directBarrierHit = fixed.some((b) => laneScope(b, D.lane) && overlapsInterval(newStart, newEnd, b.start, b.start + b.duration));
    if (directBarrierHit) {
      return { ok: false, invalidReason: 'pinned', error: 'Can’t drop there — a fixed event is in the way.' };
    }

    // Flexible Everyone events that D directly overlaps, or that a displaced Everyone
    // event runs into, are stacked after D (and after each other) in original order.
    const movedEveryone = [];
    const movedEveryoneIds = new Set();
    let cursor = newEnd;
    const pendingEveryone = work
      .filter((b) => b.lane === 'shared' && b.id !== id && !fixedBarrier(b))
      .sort((a, b) => a.start - b.start || a.duration - b.duration);
    let queue = pendingEveryone.filter((E) => overlapsInterval(newStart, newEnd, E.start, E.start + E.duration)).map((E) => E.id);
    while (queue.length) {
      const eid = queue.shift();
      if (movedEveryoneIds.has(eid)) continue;
      const E = work.find((b) => b.id === eid);
      E.start = cursor;
      cursor += E.duration;
      movedEveryone.push(E);
      movedEveryoneIds.add(E.id);
      // Any other flexible Everyone event overlapped by E's new slot must follow it.
      for (const F of pendingEveryone) {
        if (F.id === E.id || movedEveryoneIds.has(F.id) || queue.includes(F.id)) continue;
        if (overlapsInterval(E.start, E.start + E.duration, F.start, F.start + F.duration)) queue.push(F.id);
      }
      queue.sort((a, b) => work.find((x) => x.id === a).start - work.find((x) => x.id === b).start);
    }

    // A displaced Everyone event must not land on a fixed barrier or an Everyone
    // event that was not displaced.
    for (const E of movedEveryone) {
      const eStart = E.start, eEnd = E.start + E.duration;
      const hitsFixed = fixed.some((b) => overlapsInterval(eStart, eEnd, b.start, b.start + b.duration));
      if (hitsFixed) return { ok: false, invalidReason: 'pinned', error: 'That would push an Everyone event onto a fixed event.' };
      const hitsUnmoved = pendingEveryone.some((F) => !movedEveryoneIds.has(F.id) && overlapsInterval(eStart, eEnd, F.start, F.start + F.duration));
      if (hitsUnmoved) return { ok: false, invalidReason: 'everyone', error: 'That would push an Everyone event into another Everyone event.' };
    }

    // Lane events overlapping D, a displaced Everyone event, or a previously pushed
    // lane event are pushed later. Pushed lane events flow around Everyone events and
    // fixed barriers without moving them.
    const pushedLaneIds = new Set();
    let changed = true, guard = 0;
    while (changed && guard++ < 120) {
      changed = false;
      for (const lane of LANES) {
        const arr = work.filter((b) => b.lane === lane).sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
        for (const B of arr) {
          if (B.id === id || fixedBarrier(B)) continue;
          // active conflict = the dragged event, displaced Everyone events, or already-pushed lane events
          let activeEnd = -Infinity;
          const consider = (O) => {
            if (!O || O.id === B.id) return;
            if (O.id !== id && fixedBarrier(O)) return;
            if (O.id !== id && !movedEveryoneIds.has(O.id) && !pushedLaneIds.has(O.id)) return;
            if (!laneScope(O, lane)) return;
            if (overlapsInterval(B.start, B.start + B.duration, O.start, O.start + O.duration)) {
              activeEnd = Math.max(activeEnd, O.start + O.duration);
            }
          };
          consider(D);
          for (const E of movedEveryone) consider(E);
          for (const O of work) {
            if (pushedLaneIds.has(O.id) && O.lane === lane) consider(O);
          }
          if (activeEnd > -Infinity) {
            const ns = Math.max(B.start, activeEnd);
            if (ns > B.start + 0.001) {
              B.start = ns;
              pushedLaneIds.add(B.id);
              changed = true;
            }
          }
          // If this event is part of the push cascade, flow it past barriers (fixed
          // events and Everyone events that were not displaced) without moving them.
          if (!pushedLaneIds.has(B.id)) continue;
          let guard2 = 0;
          while (guard2++ < 30) {
            let maxEnd = -Infinity;
            for (const R of work) {
              if (R.id === B.id) continue;
              if (!laneScope(R, lane)) continue;
              const isBarrier = fixedBarrier(R) || (R.lane === 'shared' && R.id !== id && !movedEveryoneIds.has(R.id));
              if (!isBarrier) continue;
              if (overlapsInterval(B.start, B.start + B.duration, R.start, R.start + R.duration)) {
                maxEnd = Math.max(maxEnd, R.start + R.duration);
              }
            }
            if (maxEnd > -Infinity) {
              const ns = Math.max(B.start, maxEnd);
              if (ns > B.start + 0.001) { B.start = ns; changed = true; }
            } else break;
          }
        }
      }
    }

    const v = validateSchedule(work);
    if (!v.ok) return { ok: false, invalidReason: 'conflict', error: v.error };
    if (work.some((b) => b.start + b.duration > DAY_END + 0.001)) {
      return { ok: false, invalidReason: 'overflow', error: 'That pushes events past the end of the schedule.' };
    }
    return {
      ok: true, blocks: work, changes: diffBlocks(base, work), draggedId: id,
      pushedLaneIds: Array.from(pushedLaneIds), movedEveryoneIds: Array.from(movedEveryoneIds)
    };
  }

  /* ------------------------------------------------------------------ */
  /* Quick family-wide offset                                            */
  /* ------------------------------------------------------------------ */

  function compactAfterPull(blocks, nowFloor, activeIds) {
    // Iteratively clamp flexible blocks so nothing overlaps and nothing starts before nowFloor.
    for (let iter = 0; iter < 16; iter++) {
      let changed = false;
      const shared = getShared(blocks);
      // Lane pass
      for (const lane of LANES) {
        const arr = getLaneOnly(blocks, lane);
        let prevEnd = -Infinity;
        for (const b of arr) {
          if (b.status === 'done' || b.pinned || activeIds.has(b.id)) {
            prevEnd = Math.max(prevEnd, b.start + b.duration);
            continue;
          }
          let earliest = Math.max(prevEnd, nowFloor);
          for (const s of shared) {
            if (s.start < b.start - 0.001 && s.start + s.duration > earliest) earliest = Math.max(earliest, s.start + s.duration);
            if (s.pinned && s.start < b.start + b.duration - 0.001 && b.start < s.start + s.duration - 0.001) {
              earliest = Math.max(earliest, s.start + s.duration);
            }
          }
          if (b.start < earliest - 0.001) {
            b.start = earliest;
            changed = true;
          }
          prevEnd = Math.max(prevEnd, b.start + b.duration);
        }
      }
      // Shared pass
      let prevSharedEnd = -Infinity;
      for (const s of shared) {
        if (s.pinned || s.status === 'done' || activeIds.has(s.id)) {
          prevSharedEnd = Math.max(prevSharedEnd, s.start + s.duration);
          continue;
        }
        let earliest = Math.max(nowFloor, prevSharedEnd);
        for (const b of blocks) {
          if (b.lane === 'shared') continue;
          if (b.start <= s.start + 0.001) earliest = Math.max(earliest, b.start + b.duration);
          if (b.pinned && b.start < s.start + s.duration - 0.001 && s.start < b.start + b.duration - 0.001) {
            earliest = Math.max(earliest, b.start + b.duration);
          }
        }
        if (s.start < earliest - 0.001) {
          s.start = earliest;
          changed = true;
        }
        prevSharedEnd = Math.max(prevSharedEnd, s.start + s.duration);
      }
      if (!changed) break;
    }
    return blocks;
  }

  function applyQuickOffset(blocks, delta, opts = {}) {
    const template = !!opts.template;
    const simNow = opts.simNow;
    if (!delta) return { ok: false, error: 'No change' };

    if (delta < 0) {
      // Pulling the day earlier uses the actual end of early-finished blocks and never
      // shortens active blocks or moves pinned blocks.
      const baseNeg = normalizeBlocks(blocks, template ? null : Infinity);
      const out = clone(baseNeg);
      const activeIds = template ? new Set() : activeBlockIds(baseNeg, simNow);
      const floor = template ? 0 : simNow;
      for (const b of out) {
        if (b.pinned || b.status === 'done' || activeIds.has(b.id)) continue;
        if (template || b.start > simNow) {
          b.start = Math.max(floor, b.start + delta);
        }
      }
      compactAfterPull(out, floor, activeIds);
      const v = validateSchedule(out);
      if (!v.ok) return { ok: false, error: v.error };
      return { ok: true, blocks: out, changes: diffBlocks(baseNeg, out), delta };
    }

    const base = normalizeBlocks(blocks, template ? null : simNow);
    const out = clone(base);
    const moved = new Set();

    if (template) {
      for (const b of out) {
        if (!b.pinned) { b.start += delta; moved.add(b.id); }
      }
      if (out.some((b) => b.start < 0)) return { ok: false, error: 'That would move blocks before midnight.' };
      const settled = settlePush(out, moved);
      if (!settled.ok) return { ok: false, error: settled.error };
      return { ok: true, blocks: out, changes: diffBlocks(base, out), delta };
    }

    for (const b of out) {
      if (b.pinned || b.status === 'done') continue;
      const active = b.start <= simNow && simNow < b.start + b.duration;
      if (active) {
        b.duration += delta; // extend active blocks in both lanes
        moved.add(b.id);
      } else if (b.start > simNow) {
        b.start += delta;
        moved.add(b.id);
      }
    }
    const settled = settlePush(out, moved);
    if (!settled.ok) return { ok: false, error: settled.error };
    return { ok: true, blocks: out, changes: diffBlocks(base, out), delta };
  }

  /* ------------------------------------------------------------------ */
  /* Weekdays plan + day-specific events + resolved day plans           */
  /* ------------------------------------------------------------------ */

  function weekdayBaseBlock(b) {
    return Object.assign({}, clone(b), {
      origin: 'weekdays', inherited: true, readOnly: true,
      status: b.status || 'upcoming', doneAt: b.doneAt || null, doneBy: b.doneBy || null,
      latePending: !!b.latePending, gapClosed: !!b.gapClosed, pushedStart: !!b.pushedStart
    });
  }

  function dayEventBlock(def) {
    return {
      id: def.id, title: def.title, lane: def.lane, start: def.start, duration: def.duration, pinned: !!def.pinned,
      origin: 'day', inherited: false, readOnly: false,
      anchorDate: def.anchorDate, recurrence: def.recurrence ? clone(def.recurrence) : null,
      status: 'upcoming', doneAt: null, doneBy: null, latePending: false, gapClosed: false, pushedStart: false
    };
  }

  function defToBlock(def) {
    return dayEventBlock(def);
  }

  /**
   * Reorganize inherited Weekdays blocks around day-specific anchors using the same
   * flow rules as dragging/resizing. Day-specific anchors keep their authored times;
   * inherited flexible events flow around them (including Everyone cascades) and
   * inherited pins stay fixed. A day-specific event colliding with an inherited pin
   * is refused.
   */
  function overlayInheritedAroundAnchors(inheritedBlocks, anchors) {
    const work = clone(inheritedBlocks).concat(clone(anchors));
    const anchorIds = new Set(anchors.map((a) => a.id));
    const fixedBarrier = (b) => !!b.pinned || anchorIds.has(b.id);
    const laneScope = (other, lane) => lane === 'shared' ? true : (other.lane === 'shared' || other.lane === lane);
    const anchored = anchors.slice().sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));

    // Day-specific events may not land on inherited fixed blocks.
    for (const A of anchored) {
      for (const P of work) {
        if (P.id === A.id || !P.pinned || anchorIds.has(P.id)) continue;
        if (!laneScope(P, A.lane)) continue;
        if (overlapsInterval(A.start, A.start + A.duration, P.start, P.start + P.duration)) {
          return { ok: false, invalidReason: 'pinned', error: `“${A.title}” overlaps fixed “${P.title}” — pick another time.` };
        }
      }
    }

    for (const A of anchored) {
      const D = work.find((b) => b.id === A.id);
      const fixed = work.filter((b) => b.id !== D.id && fixedBarrier(b));
      const directBarrierHit = fixed.some((b) => laneScope(b, D.lane) &&
        overlapsInterval(D.start, D.start + D.duration, b.start, b.start + b.duration));
      if (directBarrierHit) {
        return { ok: false, invalidReason: 'pinned', error: 'Can’t place there — a fixed event is in the way.' };
      }

      // Flexible inherited Everyone events directly overlapped by the anchor move
      // after it and cascade into other Everyone events they hit.
      const movedEveryone = [];
      const movedEveryoneIds = new Set();
      let cursor = D.start + D.duration;
      const pendingEveryone = work
        .filter((b) => b.lane === 'shared' && b.id !== D.id && !fixedBarrier(b))
        .sort((a, b) => a.start - b.start || a.duration - b.duration);
      const queue = pendingEveryone
        .filter((E) => overlapsInterval(D.start, D.start + D.duration, E.start, E.start + E.duration))
        .map((E) => E.id);
      while (queue.length) {
        const eid = queue.shift();
        if (movedEveryoneIds.has(eid)) continue;
        const E = work.find((b) => b.id === eid);
        E.start = cursor;
        cursor += E.duration;
        movedEveryone.push(E);
        movedEveryoneIds.add(E.id);
        for (const F of pendingEveryone) {
          if (F.id === E.id || movedEveryoneIds.has(F.id) || queue.includes(F.id)) continue;
          if (overlapsInterval(E.start, E.start + E.duration, F.start, F.start + F.duration)) queue.push(F.id);
        }
        queue.sort((a, b) => work.find((x) => x.id === a).start - work.find((x) => x.id === b).start);
      }
      for (const E of movedEveryone) {
        const eStart = E.start, eEnd = E.start + E.duration;
        const hitsFixed = fixed.some((b) => overlapsInterval(eStart, eEnd, b.start, b.start + b.duration));
        if (hitsFixed) {
          return { ok: false, invalidReason: 'pinned', error: 'That would push an Everyone event onto a fixed event.' };
        }
        const hitsUnmoved = pendingEveryone.some((F) => !movedEveryoneIds.has(F.id) &&
          overlapsInterval(eStart, eEnd, F.start, F.start + F.duration));
        if (hitsUnmoved) {
          return { ok: false, invalidReason: 'everyone', error: 'That would push an Everyone event into another Everyone event.' };
        }
      }

      // Inherited lane events overlapping the anchor or displaced Everyone events
      // flow later and around barriers (pins / other anchors / unmoved Everyone).
      const pushedLaneIds = new Set();
      let changed = true, guard = 0;
      while (changed && guard++ < 120) {
        changed = false;
        for (const lane of LANES) {
          const arr = work.filter((b) => b.lane === lane).sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
          for (const B of arr) {
            if (B.id === D.id || fixedBarrier(B)) continue;
            let activeEnd = -Infinity;
            const consider = (O) => {
              if (!O || O.id === B.id) return;
              if (O.id !== D.id && fixedBarrier(O)) return;
              if (O.id !== D.id && !movedEveryoneIds.has(O.id) && !pushedLaneIds.has(O.id)) return;
              if (!laneScope(O, lane)) return;
              if (overlapsInterval(B.start, B.start + B.duration, O.start, O.start + O.duration)) {
                activeEnd = Math.max(activeEnd, O.start + O.duration);
              }
            };
            consider(D);
            for (const E of movedEveryone) consider(E);
            for (const O of work) {
              if (pushedLaneIds.has(O.id) && O.lane === lane) consider(O);
            }
            if (activeEnd > -Infinity) {
              const ns = Math.max(B.start, activeEnd);
              if (ns > B.start + 0.001) {
                B.start = ns;
                pushedLaneIds.add(B.id);
                changed = true;
              }
            }
            if (!pushedLaneIds.has(B.id)) continue;
            let guard2 = 0;
            while (guard2++ < 30) {
              let maxEnd = -Infinity;
              for (const R of work) {
                if (R.id === B.id) continue;
                if (!laneScope(R, lane)) continue;
                const isBarrier = fixedBarrier(R) ||
                  (R.lane === 'shared' && R.id !== D.id && !movedEveryoneIds.has(R.id));
                if (!isBarrier) continue;
                if (overlapsInterval(B.start, B.start + B.duration, R.start, R.start + R.duration)) {
                  maxEnd = Math.max(maxEnd, R.start + R.duration);
                }
              }
              if (maxEnd > -Infinity) {
                const ns = Math.max(B.start, maxEnd);
                if (ns > B.start + 0.001) { B.start = ns; changed = true; }
              } else break;
            }
          }
        }
      }
    }

    const v = validateSchedule(work);
    if (!v.ok) return { ok: false, error: v.error };
    if (work.some((b) => b.start + b.duration > DAY_END + 0.001)) {
      return { ok: false, invalidReason: 'overflow', error: 'That pushes events past the end of the schedule.' };
    }
    return { ok: true, blocks: work };
  }

  /**
   * Resolve the plan for one calendar date:
   *   Mon–Fri = inherited Weekdays blocks (read-only) flowed around day-specific events
   *   Sat/Sun = day-specific events only (no Weekdays inheritance)
   */
  function resolveDayPlan(dateIso, weekdaysBlocks, dayEvents) {
    const anchors = eventsForDate(dayEvents || [], dateIso).map(defToBlock);
    const av = validateSchedule(anchors);
    if (!av.ok) return { ok: false, error: av.error };
    const inherited = isWeekdayDate(dateIso)
      ? clone(weekdaysBlocks || []).map(weekdayBaseBlock)
      : [];
    const iv = validateSchedule(inherited);
    if (!iv.ok) return { ok: false, error: iv.error };
    if (!anchors.length) return { ok: true, blocks: inherited.sort(byStart) };
    const overlayed = overlayInheritedAroundAnchors(inherited, anchors);
    if (!overlayed.ok) return overlayed;
    return { ok: true, blocks: overlayed.blocks.sort(byStart) };
  }

  function applyDefPositionsFromBlocks(dayEvents, blocks) {
    for (const b of blocks) {
      const d = dayEvents.find((x) => x.id === b.id);
      if (!d) continue;
      d.start = b.start;
      d.duration = b.duration;
      d.pinned = !!b.pinned;
    }
  }

  /** Add a one-off or recurring day-specific event on a date. Pure. */
  function addDayEvent(weekdaysBlocks, dayEvents, input) {
    const date = input.date || input.anchorDate || DEMO_DATE;
    const title = String(input.title || '').trim();
    if (!title) return { ok: false, error: 'Title is required' };
    const lane = input.lane;
    if (!['locke', 'ed', 'shared'].includes(lane)) return { ok: false, error: 'Pick a lane' };
    const start = Math.round(input.start);
    const duration = Math.round(input.duration);
    if (start == null || Number.isNaN(start) || start < 0) return { ok: false, error: 'Pick a start time' };
    if (duration < 5) return { ok: false, error: 'Duration must be at least 5 minutes' };
    const norm = normalizeRecurrence(input.recurrence === undefined ? null : input.recurrence);
    if (!norm.ok) return norm;
    const id = input.id || uid('d');
    const def = {
      id, title, lane, start, duration, pinned: !!input.pinned,
      anchorDate: date, recurrence: norm.rule
    };
    if (!occursOn(def, date)) {
      return { ok: false, error: `That recurrence doesn’t include ${dateLabel(date)} — pick this date’s weekday occurrence or change the date.` };
    }
    const updated = clone(dayEvents || []);
    const applicable = eventsForDate(updated, date).map(defToBlock);
    const addRes = applyAdd(applicable, { id, title, lane, start, duration, pinned: !!input.pinned }, { template: true });
    if (!addRes.ok) return addRes;
    applyDefPositionsFromBlocks(updated, addRes.blocks);
    updated.push(def);
    const resolved = resolveDayPlan(date, weekdaysBlocks, updated);
    if (!resolved.ok) return resolved;
    const before = resolveDayPlan(date, weekdaysBlocks, dayEvents || []);
    const changes = before.ok ? diffBlocks(before.blocks, resolved.blocks) : [];
    return { ok: true, dayEvents: updated, eventId: id, blocks: resolved.blocks, changes, event: clone(def) };
  }

  /** Edit title/pin/recurrence (and optionally times) of a day-specific event. Pure. */
  function updateDayEvent(weekdaysBlocks, dayEvents, dateIso, id, input) {
    const idx = (dayEvents || []).findIndex((d) => d.id === id);
    if (idx === -1) return { ok: false, error: 'Event not found' };
    const current = dayEvents[idx];
    const updated = clone(dayEvents);
    const target = updated[idx];
    if (input.title !== undefined) {
      const title = String(input.title || '').trim();
      if (!title) return { ok: false, error: 'Title is required' };
      target.title = title;
    }
    if (input.pinned !== undefined) target.pinned = !!input.pinned;
    if (input.recurrence !== undefined) {
      const norm = normalizeRecurrence(input.recurrence);
      if (!norm.ok) return norm;
      target.recurrence = norm.rule;
    }
    if (input.start != null) target.start = Math.round(input.start);
    if (input.duration != null) target.duration = Math.round(input.duration);
    const before = resolveDayPlan(dateIso, weekdaysBlocks, dayEvents);
    const after = resolveDayPlan(dateIso, weekdaysBlocks, updated);
    if (!after.ok) return after;
    const changes = before.ok ? diffBlocks(before.blocks, after.blocks) : [];
    const changed = current.title !== target.title || !!current.pinned !== !!target.pinned ||
      JSON.stringify(current.recurrence || null) !== JSON.stringify(target.recurrence || null) ||
      current.start !== target.start || current.duration !== target.duration;
    return { ok: true, dayEvents: updated, blocks: after.blocks, changes, changed };
  }

  /** Drag/resize a day-specific event on a date; other day-specific events flow too. Pure. */
  function applyDayFlowEdit(weekdaysBlocks, dayEvents, dateIso, id, input) {
    const def = (dayEvents || []).find((d) => d.id === id);
    if (!def) return { ok: false, error: 'Event not found' };
    if (!occursOn(def, dateIso)) return { ok: false, error: 'Event not found on this date' };
    const applicable = eventsForDate(dayEvents, dateIso).map(defToBlock);
    const res = applyFlowEdit(applicable, id, input, { template: true });
    if (!res.ok) return res;
    const updated = clone(dayEvents);
    applyDefPositionsFromBlocks(updated, res.blocks);
    const resolved = resolveDayPlan(dateIso, weekdaysBlocks, updated);
    if (!resolved.ok) return resolved;
    const before = resolveDayPlan(dateIso, weekdaysBlocks, dayEvents);
    return Object.assign({}, res, {
      ok: true, dayEvents: updated, blocks: resolved.blocks,
      changes: before.ok ? diffBlocks(before.blocks, resolved.blocks) : res.changes
    });
  }

  /** Skip/remove a day-specific event series (with optional gap pull among day events). Pure. */
  function skipDayEvent(weekdaysBlocks, dayEvents, dateIso, id, input = {}) {
    const def = (dayEvents || []).find((d) => d.id === id);
    if (!def) return { ok: false, error: 'Event not found' };
    const applicable = eventsForDate(dayEvents, dateIso).map(defToBlock);
    const res = applySkip(applicable, id, { keepGap: !!input.keepGap }, { template: true });
    if (!res.ok) return res;
    let updated = clone(dayEvents).filter((d) => d.id !== id);
    applyDefPositionsFromBlocks(updated, res.blocks);
    const resolved = resolveDayPlan(dateIso, weekdaysBlocks, updated);
    if (!resolved.ok) return resolved;
    return { ok: true, dayEvents: updated, blocks: resolved.blocks, pulled: res.pulled, removedId: id };
  }

  /**
   * Apply the relative start/duration/pin/title deltas from a today-operation onto the
   * Weekdays plan. Used for "Also update Weekdays" on an inherited block, and for new
   * today blocks added to Weekdays. Returns {ok, blocks}.
   */
  function applyDeltasToTemplate(templateBlocks, beforeToday, afterToday, removedIds = []) {
    const beforeMap = new Map(beforeToday.map((b) => [b.id, b]));
    const afterMap = new Map(afterToday.map((b) => [b.id, b]));
    const removed = new Set(removedIds);
    const out = clone(templateBlocks).filter((b) => !removed.has(b.id));
    const moved = new Set();
    out.forEach((tb) => {
      const bt = beforeMap.get(tb.id), at = afterMap.get(tb.id);
      if (!bt || !at) return;
      const dStart = at.start - bt.start;
      const dDur = at.duration - bt.duration;
      const pinChanged = !!bt.pinned !== !!at.pinned;
      const titleChanged = bt.title !== at.title;
      if (dStart !== 0 || dDur !== 0 || pinChanged || titleChanged) {
        tb.start = Math.max(0, tb.start + dStart);
        tb.duration = Math.max(5, tb.duration + dDur);
        tb.pinned = !!at.pinned;
        tb.title = at.title;
        if (dStart !== 0 || dDur !== 0 || pinChanged) moved.add(tb.id);
      }
    });
    for (const at of afterToday) {
      if (!beforeMap.has(at.id) && !removed.has(at.id) && !out.some((tb) => tb.id === at.id)) {
        const nb = Object.assign({}, at, {
          status: 'upcoming', doneAt: null, doneBy: null, latePending: false, gapClosed: false, pushedStart: false
        });
        delete nb.origin; delete nb.inherited; delete nb.readOnly;
        delete nb.anchorDate; delete nb.recurrence;
        out.push(nb);
      }
    }
    if (out.some((b) => b.start < 0)) return { ok: false, error: 'Template start before midnight', blocks: templateBlocks };
    const settled = settlePush(out, moved);
    if (!settled.ok) return { ok: false, error: settled.error, blocks: templateBlocks };
    return { ok: true, blocks: out };
  }

  /** Apply relative deltas from a today edit onto the day-specific event definitions of dateIso. */
  function applyDeltasToDayEvents(weekdaysBlocks, dayEvents, dateIso, beforeToday, afterToday, removedIds = []) {
    const appIds = new Set(eventsForDate(dayEvents || [], dateIso).map((d) => d.id));
    const removed = new Set(removedIds);
    const updated = clone(dayEvents || []).filter((d) => !(removed.has(d.id) && appIds.has(d.id)));
    const beforeMap = new Map(beforeToday.map((b) => [b.id, b]));
    const afterMap = new Map(afterToday.map((b) => [b.id, b]));
    for (const d of updated) {
      if (!appIds.has(d.id)) continue;
      const bt = beforeMap.get(d.id), at = afterMap.get(d.id);
      if (!bt || !at) continue;
      const dStart = at.start - bt.start;
      const dDur = at.duration - bt.duration;
      if (dStart !== 0 || dDur !== 0 || !!bt.pinned !== !!at.pinned || bt.title !== at.title) {
        d.start = Math.max(0, d.start + dStart);
        d.duration = Math.max(5, d.duration + dDur);
        d.pinned = !!at.pinned;
        d.title = at.title;
      }
    }
    for (const at of afterToday) {
      if (!beforeMap.has(at.id) && at.origin === 'day' && !removed.has(at.id) && !updated.some((d) => d.id === at.id)) {
        updated.push({
          id: at.id, title: at.title, lane: at.lane, start: at.start, duration: at.duration,
          pinned: !!at.pinned, anchorDate: dateIso, recurrence: at.recurrence ? clone(at.recurrence) : null
        });
      }
    }
    const resolved = resolveDayPlan(dateIso, weekdaysBlocks, updated);
    if (!resolved.ok) return resolved;
    return { ok: true, dayEvents: updated, blocks: resolved.blocks };
  }

  /** Family quick offset applied to the recurring sources of a date (Weekdays + day events). */
  function applyQuickOffsetToRecurring(weekdaysBlocks, dayEvents, dateIso, delta) {
    if (!delta) return { ok: false, error: 'No change' };
    let newWeekdays = clone(weekdaysBlocks || []);
    if (isWeekdayDate(dateIso)) {
      const wr = applyQuickOffset(weekdaysBlocks, delta, { template: true });
      if (!wr.ok) return wr;
      newWeekdays = wr.blocks;
    }
    const updatedEvents = clone(dayEvents || []);
    const applicable = eventsForDate(updatedEvents, dateIso).map(defToBlock);
    if (applicable.length) {
      const dr = applyQuickOffset(applicable, delta, { template: true });
      if (!dr.ok) return dr;
      applyDefPositionsFromBlocks(updatedEvents, dr.blocks);
    }
    const resolved = resolveDayPlan(dateIso, newWeekdays, updatedEvents);
    if (!resolved.ok) return resolved;
    return { ok: true, weekdaysBlocks: newWeekdays, dayEvents: updatedEvents, blocks: resolved.blocks };
  }

  const Engine = {
    DAY_START, DAY_END, LANES, WEEKDAYS, WEEKDAY_LABELS, DAY_KEYS, DAY_LABELS, MONTH_LABELS,
    DEMO_DATE, DEMO_DATE_LABEL, LANE_LABELS, PEOPLE,
    clone, uid, pad2, fmtTime, fmtRange, fmtDur, fmtDelta,
    parseISODate, toISODate, addDays, daysBetween, dayKeyForDate, dayLabelForDate, isWeekdayDate,
    weekdayOrdinal, dateLabel, shortDateLabel, nextDays, ordinalWord, ordinalListLabel,
    normalizeRecurrence, occursOn, eventsForDate, recurrenceDescription,
    createSeedData, weekdayBlocksFor,
    weekdayBaseBlock, dayEventBlock,
    resolveDayPlan, addDayEvent, updateDayEvent, applyDayFlowEdit, skipDayEvent,
    applyDeltasToTemplate, applyDeltasToDayEvents, applyQuickOffsetToRecurring,
    getShared, getLaneOnly, normalizeBlocks, effectiveEnd, activeBlockIds, overdueBlockIds,
    validateSchedule, settlePush, diffBlocks,
    completeBlock, getLaneGap, getLateOverrun, getSharedPostGap, getSharedPreGap,
    closeLaneGap, pushLateOverrun, closeSharedGap, closeSharedDoneGap,
    applyEdit, applySkip, applyAdd, applyFlowEdit, applyQuickOffset
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  global.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
