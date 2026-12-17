/* ==========================================================================
   Day Board — clickable mockup UI
   ========================================================================== */
(function () {
  'use strict';

  const E = window.Engine;
  const { fmtTime, fmtDur, fmtDelta, clone, uid } = E;
  const LANE_NAMES = { locke: 'Locke', ed: 'Ed', shared: 'Family', family: 'Family', parent: 'Parent' };
  // Native iPhone builds choose Admin or Parent mode at compile time; the mockup shows the Admin view.
  const PHONE_MODE = 'admin';
  const PHONE_ROLE = PHONE_MODE === 'parent' ? 'parent' : 'admin';
  const PHONE_ROLE_LABEL = PHONE_ROLE === 'admin' ? 'Admin' : 'Parent';
  const PHONE_PARENT_SPEAKER = PHONE_ROLE === 'admin' ? 'dad' : 'mom';
  const PHONE_PARENT_NAME = PHONE_PARENT_SPEAKER === 'dad' ? 'Dad' : 'Mom';
  const DEMO_DATE = E.DEMO_DATE_LABEL;
  const DEMO_DATE_ISO = E.DEMO_DATE;
  const DEMO_DATE_SHORT = 'Wed, Dec 16';
  const HOUR_H = 112;
  const PAD_TOP_TL = 18;
  const GUTTER_TL = 54;
  const LANE_GAP_TL = 12;
  const TL_START = E.DAY_START;
  const TL_END = E.DAY_END;
  const PT_HOUR_H = 96;
  const PT_PAD_TOP = 10;
  const DAY_LABEL_RANK = { today: 3, yesterday: 2, monday: 1 };
  const SKIP_ICON = {};

  /* ---------------------------------------------------------------------- */
  /* Icons                                                                  */
  /* ---------------------------------------------------------------------- */

  const ICON_PATHS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    arrowUp: '<path d="m5 12 7-7 7 7M12 19V5"/>',
    arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    play: '<path d="m6 3 14 9-14 9V3Z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4M3 5h4M19 17v4M17 19h4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    pencil: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>'
  };

  function ic(name, size = 18, stroke = 2) {
    const p = ICON_PATHS[name] || '';
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }

  /* ---------------------------------------------------------------------- */
  /* Small helpers                                                          */
  /* ---------------------------------------------------------------------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function clockShort(m) {
    m = Math.round(m);
    const h24 = Math.floor(m / 60) % 24;
    const mm = ((m % 60) + 60) % 60;
    let h = h24 % 12; if (h === 0) h = 12;
    return `${h}:${pad2(mm)}`;
  }
  function ampm(m) { return Math.floor(m / 60) % 24 >= 12 ? 'PM' : 'AM'; }
  function shortRange(start, end) { return `${clockShort(start)}–${clockShort(end)}`; }
  function fmtElapsed(sec) { sec = Math.max(0, Math.floor(sec)); return `${Math.floor(sec / 60)}:${pad2(sec % 60)}`; }
  function durShort(m) { m = Math.max(0, Math.round(m)); if (m < 60) return `${m}m`; const h = Math.floor(m / 60), mm = m % 60; return mm ? `${h}h ${mm}m` : `${h}h`; }
  function ceil5(m) { return Math.ceil(m / 5) * 5; }
  function todayDayName() { return E.dayLabelForDate(state.todayDate); }
  function templateScope() { return state.templateView === 'weekdays' ? 'weekdays' : 'day'; }
  function templateDayName() { return state.templateView === 'weekdays' ? 'Weekdays' : E.dayLabelForDate(state.templateDate); }
  function currentDayPlan(dateIso) { return E.resolveDayPlan(dateIso, state.weekdaysBlocks, state.dayEvents); }
  function dayPlanBlocks(dateIso) { const res = currentDayPlan(dateIso); return res.ok ? res.blocks : []; }
  function scopeBlocksFor(scope, dateIso) {
    if (scope === 'today') return state.todayBlocks;
    if (scope === 'weekdays') return state.weekdaysBlocks;
    return dayPlanBlocks(dateIso || state.templateDate);
  }
  function scopeOpts(scope) { return scope === 'today' ? { simNow: state.simNow } : { template: true }; }
  function scopeLabelText(scope) {
    if (scope === 'today') return 'today';
    if (scope === 'weekdays') return 'Weekdays';
    return `${E.dayLabelForDate(state.templateDate)} plan`;
  }
  function ptlY(t) { return PT_PAD_TOP + ((t - TL_START) / 60) * PT_HOUR_H; }
  function ptlPxPerMin() { return PT_HOUR_H / 60; }
  function ptlTimeAtY(y) { return TL_START + ((y - PT_PAD_TOP) / PT_HOUR_H) * 60; }
  function snap15(m) { return Math.round(m / 15) * 15; }
  function clampNum(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function hour12(t) { let h = Math.floor(t / 60) % 24; if (h > 12) h -= 12; if (h === 0) h = 12; return h; }
  function editorScopeBlocks(scope) {
    return scopeBlocksFor(scope);
  }
  function avatar(person, size, extraClass = '') {
    const p = E.PEOPLE[person] || E.PEOPLE.family;
    const style = size ? ` style="--av:${size}px"` : '';
    const letter = p.name === 'Family' ? 'F' : p.name === 'Parent' ? 'P' : p.name[0];
    return `<span class="avatar ${p.id} ${extraClass}"${style} aria-hidden="true">${letter}</span>`;
  }
  function personName(p) { return p === 'parent' ? 'Parent' : (E.PEOPLE[p]?.name || p); }
  function contextLabel(mode) { return mode === 'homeschool' ? 'Homeschool' : 'Chores'; }
  function reducedMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------------------------------------------------------------------- */
  /* State + runtime                                                        */
  /* ---------------------------------------------------------------------- */

  let state;
  let timingUndo = [];
  let activitySeq = 1;
  let ipadOverlayState = null;
  let phoneModal = null;
  let ipadManualScroll = false;
  let ipadScrollTimer = null;
  let ipadScrollLockUntil = 0;
  let tlLayout = null;
  let bannerSeq = 0;
  const bannerActions = new Map();
  let toastSeq = 0;
  let fbRuntime = null;
  const audioMap = new Map();
  let playingFeedback = null;
  let guideShownOnce = false;
  let phoneDrag = null;
  let suppressPhoneClickUntil = 0;
  let deletedFeedback = [];

  function defaultView() {
    const w = window.innerWidth;
    if (w >= 1160) return 'both';
    if (w >= 760) return 'ipad';
    return 'phone';
  }

  function initState(preserveView) {
    const seed = E.createSeedData();
    const previousView = state?.view || defaultView();
    state = Object.assign(seed, {
      phoneTab: 'today',
      templateView: 'weekdays',
      templateDate: seed.todayDate || DEMO_DATE_ISO,
      view: preserveView ? previousView : (state?.view || defaultView()),
      quickShift: { delta: 0, alsoRecurring: false }
    });
    timingUndo = [];
    activitySeq = 1;
    ipadOverlayState = null;
    phoneModal = null;
    ipadManualScroll = false;
    if (ipadScrollTimer) clearTimeout(ipadScrollTimer);
    ipadScrollTimer = null;
    ipadScrollLockUntil = 0;
    fbRuntime = null;
    clearPhoneDragUi();
    suppressPhoneClickUntil = 0;
    deletedFeedback = [];
    audioMap.clear();
    stopFeedbackPlayback(false);
    bannerActions.clear();
    const banners = document.getElementById('phoneBanners');
    if (banners) banners.innerHTML = '';
    const ipadToasts = document.getElementById('ipadToasts'); if (ipadToasts) ipadToasts.innerHTML = '';
    const phoneToasts = document.getElementById('phoneToasts'); if (phoneToasts) phoneToasts.innerHTML = '';
  }

  /* ---------------------------------------------------------------------- */
  /* Timing undo + activity                                                 */
  /* ---------------------------------------------------------------------- */

  function pushTimingEntry({ source, kind, label, detail, snapshot, undoable = true }) {
    const entry = {
      id: uid('t'), source, kind, label, detail: detail || '', snapshot, undoable,
      timeLabel: fmtTime(state.simNow), undone: false
    };
    timingUndo.push(entry);
    return entry.id;
  }

  function countUndoableIpadTiming() {
    return timingUndo.filter((t) => t.source === 'ipad' && t.undoable && !t.undone).length;
  }

  function logActivity({ actor, kind, text, undoId = null }) {
    const entry = {
      id: uid('a'), day: 'today', time: state.simNow, actor: actor || 'Parent', kind: kind || 'edit', text,
      undoId, undone: false, seq: activitySeq++
    };
    state.activity.push(entry);
    return entry;
  }

  function markUndoneActivities(entryId) {
    state.activity.forEach((a) => { if (a.undoId === entryId) a.undone = true; });
  }

  function undoTiming(entryId, opts = {}) {
    const idx = timingUndo.findIndex((t) => t.id === entryId);
    if (idx === -1) return;
    const entry = timingUndo[idx];
    if (entry.undone || !entry.undoable) {
      showToast(opts.device || 'ipad', 'That change was already undone');
      return;
    }
    // Undoing an entry rolls back the schedule and marks any later timing changes undone too.
    for (let j = idx; j < timingUndo.length; j++) {
      const t = timingUndo[j];
      if (j > idx && t.undone) continue;
      if (j > idx) t.undone = true;
      markUndoneActivities(t.id);
      // Dismiss any stale push banner that still offers Undo for this change.
      document.querySelectorAll(`.phone-banner[data-tag="undo:${t.id}"]`).forEach((b) => dismissBanner(b));
    }
    entry.undone = true;
    state.todayBlocks = clone(entry.snapshot);
    logActivity({ actor: 'Parent', kind: 'undo', text: `Undid: ${entry.label}` });
    if (state.phoneTab === 'inbox' || state.phoneTab === 'today' || state.phoneTab === 'more') { /* refresh below */ }
    if (opts.device === 'ipad') showIpadToast('Undone · schedule restored');
    else if (opts.device === 'phone') showPhoneToast('Undone · schedule restored');
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
    if (opts.renderOverlay !== false) renderIpadOverlay();
  }

  /* ---------------------------------------------------------------------- */
  /* Toasts + push banners                                                  */
  /* ---------------------------------------------------------------------- */

  function showToast(device, message, opts = {}) {
    const root = document.getElementById(device === 'phone' ? 'phoneToasts' : 'ipadToasts');
    if (!root) return;
    const id = `toast-${++toastSeq}`;
    const el = document.createElement('div');
    el.className = 'toast';
    el.dataset.toastId = id;
    el.innerHTML = `<span>${esc(message)}</span>${opts.actionLabel ? `<button type="button">${esc(opts.actionLabel)}</button>` : ''}`;
    if (opts.actionLabel && typeof opts.onAction === 'function') {
      el.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        dismissToast(el);
        opts.onAction();
      });
    }
    root.appendChild(el);
    while (root.children.length > 2) root.firstElementChild.remove();
    const dur = opts.duration || 4200;
    el._timer = setTimeout(() => dismissToast(el), dur);
  }
  function dismissToast(el) {
    if (!el || !el.isConnected) return;
    clearTimeout(el._timer);
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 220);
  }
  function showIpadToast(message, opts = {}) { showToast('ipad', message, opts); }
  function showPhoneToast(message, opts = {}) { showToast('phone', message, opts); }

  function pushParent({
    kind = 'complete', title, body, actionLabel = null, onAction = null, footer = 'now',
    autoDismiss = 6500, tag = null
  }) {
    if (kind === 'feedback' && PHONE_ROLE !== 'admin') return;
    const root = document.getElementById('phoneBanners');
    if (!root) return;
    const id = `banner-${++bannerSeq}`;
    const iconName = { complete: 'check', start: 'play', shift: 'undo', feedback: 'mic', mode: 'calendar' }[kind] || 'bell';
    const el = document.createElement('div');
    el.className = 'phone-banner';
    el.dataset.bannerId = id;
    if (tag) el.dataset.tag = tag;
    el.innerHTML = `
      <span class="banner-icon ${kind}">${ic(iconName, 17)}</span>
      <div class="banner-body">
        <strong>${esc(title)}</strong>
        <p>${esc(body)}</p>
        ${actionLabel ? `<button type="button" class="banner-action">${esc(actionLabel)}</button>` : ''}
        <div class="banner-foot">${esc(footer)}</div>
      </div>`;
    if (actionLabel && onAction) {
      bannerActions.set(id, onAction);
      el.querySelector('.banner-action').addEventListener('click', (e) => {
        e.stopPropagation();
        const fn = bannerActions.get(id);
        dismissBanner(el);
        if (fn) fn();
      });
    }
    root.appendChild(el);
    while (root.children.length > 3) root.firstElementChild.remove();
    el._timer = setTimeout(() => dismissBanner(el), autoDismiss);
  }
  function dismissBanner(el) {
    if (!el || !el.isConnected) return;
    clearTimeout(el._timer);
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 260);
  }

  /* ---------------------------------------------------------------------- */
  /* Demo chrome / view switching                                           */
  /* ---------------------------------------------------------------------- */

  function renderDemoBar() {
    const logo = document.getElementById('demoLogo');
    if (logo) logo.innerHTML = ic('sun', 19, 2.2);
    const label = document.getElementById('demoClockLabel');
    if (label) label.textContent = fmtTime(state.simNow);
    document.querySelectorAll('[data-view-btn]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.viewBtn === state.view));
    });
  }

  function setView(view) {
    state.view = view;
    document.body.dataset.view = view;
    renderDemoBar();
    if (view === 'phone') {
      renderPhoneChrome();
    } else {
      requestAnimationFrame(() => {
        renderIpad({ followNow: true });
        renderPhoneChrome();
      });
    }
  }

  /* ====================================================================== */
  /* iPAD                                                                   */
  /* ====================================================================== */

  function ipadModeLabel() { return state.ipadMode === 'homeschool' ? 'Homeschool' : 'Chores'; }
  function blocksLeft() {
    return state.todayBlocks.filter((b) => b.status !== 'done').length;
  }

  function renderIpadTopbar() {
    const topbar = document.getElementById('ipadTopbar');
    if (!topbar) return;
    const mode = state.ipadMode;
    const left = blocksLeft();
    const undoCount = countUndoableIpadTiming();
    topbar.innerHTML = `
      <div class="it-left">
        <span class="mode-mark">${ic(mode === 'homeschool' ? 'sun' : 'list', 22)}</span>
        <div class="it-mode-wrap">
          <div class="it-mode">${ipadModeLabel()}</div>
          <div class="it-date">${DEMO_DATE}</div>
        </div>
      </div>
      <div class="it-clock" aria-live="off">
        <strong class="tnum">${fmtTime(state.simNow)}</strong>
        <span>${mode === 'homeschool' ? `${left} block${left === 1 ? '' : 's'} left` : 'rolling list'}</span>
      </div>
      <div class="it-actions">
        ${mode === 'homeschool' ? `<button type="button" class="ipad-pill-btn ${ipadManualScroll ? 'is-attention' : ''}" data-ipad-action="now" aria-label="Jump to now" title="Jump to now">${ic('target', 16)}<span class="btn-label">Now</span></button>` : ''}
        <button type="button" class="ipad-pill-btn" data-ipad-action="open-undo" aria-label="Undo history, ${undoCount} undoable" title="Undo history">${ic('undo', 16)}<span class="btn-label">Undo</span>${undoCount ? `<span class="count">${undoCount}</span>` : ''}</button>
        <button type="button" class="feedback-btn" data-ipad-action="open-feedback" aria-label="Leave verbal feedback">${ic('mic', 18)}<span>Feedback</span></button>
      </div>`;
    document.getElementById('ipadScreen').dataset.mode = mode;
  }

  function updateNowButton() {
    const btn = document.querySelector('#ipadTopbar [data-ipad-action="now"]');
    if (btn) {
      btn.classList.toggle('is-attention', ipadManualScroll);
      const label = btn.querySelector('.btn-label');
      if (label) label.textContent = ipadManualScroll ? 'Now' : 'Now';
    }
  }

  function renderIpad(opts = {}) {
    if (state.view === 'phone') { renderIpadTopbar(); return; }
    renderIpadTopbar();
    if (state.ipadMode === 'chores') {
      renderIpadChores({ preserveScroll: !opts.resetScroll });
    } else {
      renderIpadHomeschool({ followNow: !!opts.followNow });
    }
  }

  function countLaneLeft(lane) {
    const blocks = E.normalizeBlocks(state.todayBlocks, state.simNow);
    return blocks.filter((b) => b.lane === lane && b.status !== 'done').length;
  }

  function renderIpadHomeschool({ followNow = false } = {}) {
    const main = document.getElementById('ipadMain');
    if (!main) return;
    const oldScrollEl = document.getElementById('tlScroll');
    const oldScrollTop = oldScrollEl ? oldScrollEl.scrollTop : null;
    const oldScrollHeight = oldScrollEl ? oldScrollEl.scrollHeight : null;
    main.innerHTML = `
      <div class="tl-head">
        <div class="tl-head-gutter"></div>
        <div class="tl-lane-head locke"><span class="lane-dot"></span><span>Locke</span><span class="head-sub">${countLaneLeft('locke')} left</span></div>
        <div class="tl-lane-head ed"><span class="lane-dot"></span><span>Ed</span><span class="head-sub">${countLaneLeft('ed')} left</span></div>
      </div>
      <div class="tl-scroll" id="tlScroll" aria-label="Today's homeschool timeline">
        <div class="tl-canvas" id="tlCanvas"></div>
      </div>`;
    layoutTimeline({ followNow, restoreScrollTop: followNow ? null : oldScrollTop, oldScrollHeight });
  }

  function yFor(t) { return PAD_TOP_TL + ((t - TL_START) / 60) * HOUR_H; }

  function layoutTimeline({ followNow = false, restoreScrollTop = null, oldScrollHeight = null } = {}) {
    const canvas = document.getElementById('tlCanvas');
    const scroll = document.getElementById('tlScroll');
    if (!canvas || !scroll) return;
    const W = canvas.clientWidth;
    if (!W) return;
    const laneW = (W - GUTTER_TL - LANE_GAP_TL) / 2;
    const laneLeft = { locke: GUTTER_TL, ed: GUTTER_TL + laneW + LANE_GAP_TL };
    const sharedLeft = GUTTER_TL;
    const sharedW = W - GUTTER_SAFE();
    function GUTTER_SAFE() { return GUTTER_TL; }
    const canvasH = PAD_TOP_TL * 2 + ((TL_END - TL_START) / 60) * HOUR_H;
    tlLayout = { W, laneW, laneLeft, sharedLeft, sharedW, canvasH };

    const simNow = state.simNow;
    const blocks = E.normalizeBlocks(state.todayBlocks, simNow);
    const activeIds = E.activeBlockIds(blocks, simNow);
    const overdueIds = E.overdueBlockIds(blocks, simNow);
    const sharedPreGaps = E.getSharedPreGap(blocks, simNow);
    const out = [];

    // lane backgrounds
    out.push(`<div class="tl-lane-bg locke" style="left:${laneLeft.locke}px;width:${laneW}px;top:4px;bottom:0"></div>`);
    out.push(`<div class="tl-lane-bg ed" style="left:${laneLeft.ed}px;width:${laneW}px;top:4px;bottom:0"></div>`);

    // hour lines + labels
    for (let t = Math.ceil(TL_START / 30) * 30; t <= Math.floor(TL_END / 30) * 30; t += 30) {
      const y = yFor(t);
      const isHour = t % 60 === 0;
      out.push(`<div class="tl-hour-line ${isHour ? '' : 'half'}" style="left:${GUTTER_TL - 4}px;width:${W - GUTTER_TL + 4}px;top:${y.toFixed(1)}px"></div>`);
      if (isHour) {
        out.push(`<div class="tl-hour-label" style="left:0;width:42px;top:${y.toFixed(1)}px">${fmtTime(t, { minutes: false })}</div>`);
      }
    }

    // cards + gaps
    const sorted = blocks.slice().sort((a, b) => a.start - b.start || (a.lane === 'shared' ? 1 : -1));
    sorted.forEach((b) => {
      const isShared = b.lane === 'shared';
      const plannedEnd = b.start + b.duration;
      const done = b.status === 'done';
      const active = !done && activeIds.has(b.id);
      const overdue = !done && overdueIds.has(b.id);
      const late = E.getLateOverrun(blocks, b.id);
      let spanEnd = plannedEnd;
      if (done && !late) spanEnd = Math.min(b.doneAt != null ? b.doneAt : plannedEnd, plannedEnd);
      const top = yFor(b.start) + 2;
      const rawH = yFor(spanEnd) - yFor(b.start) - 4;
      const height = Math.max(rawH, 28);
      const left = isShared ? sharedLeft : laneLeft[b.lane];
      const width = isShared ? sharedW : laneW;
      const short = b.duration <= 25;
      const isPinnedShared = isShared && b.pinned;
      const canComplete = !done && simNow >= b.start;

      const classes = ['tl-card', isShared ? 'shared' : `lane-${b.lane}`];
      if (short) classes.push('short');
      if (b.pinned) classes.push('is-pinned');
      if (done) classes.push('is-done');
      if (active) classes.push('is-active');
      if (overdue) classes.push('is-overdue');
      if (late) classes.push('is-late');

      let meta = '';
      if (done) {
        const actual = b.doneAt != null ? b.doneAt : plannedEnd;
        meta = `<span>${shortRange(b.start, actual)}</span>`;
        if (late) meta += `<span class="tl-dot"></span><span class="over-label">Done ${fmtTime(actual)}</span>`;
        else if (actual < plannedEnd) meta += `<span class="tl-dot"></span><span>done early</span>`;
      } else if (active) {
        meta = `<span class="live-dot"></span><span class="live-label">In progress</span><span class="tl-dot"></span><span>ends ${clockShort(plannedEnd)}</span>`;
      } else if (overdue) {
        meta = `<span class="over-label">Overdue ${fmtDelta(simNow - plannedEnd)}</span><span class="tl-dot"></span><span>planned until ${clockShort(plannedEnd)}</span>`;
      } else {
        meta = `<span>${shortRange(b.start, plannedEnd)}</span>`;
      }

      const title = esc(b.title);
      const check = `<span class="tl-check ${done ? 'done' : ''}" aria-hidden="true">${done ? ic('check', short ? 13 : 16, 2.6) : ''}</span>`;
      const sharedTag = isShared ? `<span class="tl-shared-tag">${ic('users', 11, 2.2)} Everyone</span>` : '';
      const pinTag = b.pinned ? `<span class="tl-pin">${ic('pin', short ? 9 : 10, 2.2)} Fixed</span>` : '';
      const lateBtn = late
        ? `<button type="button" class="tl-overrun-btn" data-ipad-action="push-late" data-id="${b.id}" aria-label="Push schedule later by ${late.minutes} minutes">${ic('arrowDown', 11, 2.6)} ${isShared ? 'Delay family' : 'Push'} ${late.minutes} min</button>`
        : '';

      if (isShared) {
        const tabindex = canComplete ? '0' : '-1';
        out.push(`
          <div class="${classes.join(' ')}" data-id="${b.id}" style="left:${left}px;top:${top.toFixed(1)}px;width:${width}px;height:${height.toFixed(1)}px" ${canComplete ? `role="button" tabindex="${tabindex}" data-ipad-action="complete-shared" aria-label="${esc(b.title)} — tap to finish for everyone"` : ''}>
            ${check}
            <div class="tl-card-body">
              <div class="tl-title">${title}</div>
              <div class="tl-meta">${meta}</div>
            </div>
            ${pinTag || sharedTag}
            ${lateBtn}
          </div>`);
      } else {
        const buttonDisabled = !canComplete || done;
        out.push(`
          <div class="${classes.join(' ')}" data-id="${b.id}" style="left:${left}px;top:${top.toFixed(1)}px;width:${width}px;height:${height.toFixed(1)}px">
            <button type="button" class="tl-check ${done ? 'done' : ''}" data-ipad-action="complete-lane" data-id="${b.id}" ${buttonDisabled ? 'disabled' : ''} aria-label="${done ? `${title} done` : canComplete ? `Mark ${title} done` : `${title} hasn’t started yet`}">${done ? ic('check', short ? 13 : 16, 2.6) : ''}</button>
            <div class="tl-card-body">
              <div class="tl-title">${title}</div>
              <div class="tl-meta">${meta}</div>
            </div>
            ${pinTag}
            ${lateBtn}
          </div>`);
      }

      // Early-finish gap directly under this block
      if (done) {
        if (isShared) {
          const g = E.getSharedPostGap(blocks, b.id, simNow);
          if (g) {
            const gTop = yFor(g.doneAt) + 5;
            const gH = yFor(g.plannedEnd) - yFor(g.doneAt) - 8;
            if (gH >= 12) {
              out.push(`<div class="tl-gap shared-gap" style="left:${left + 2}px;top:${gTop.toFixed(1)}px;width:${width - 4}px;height:${gH.toFixed(1)}px"><button type="button" class="tl-gap-btn" data-ipad-action="close-shared-done-gap" data-id="${b.id}">${ic('arrowUp', 11, 2.7)} Pull everyone up ${g.remaining} min</button></div>`);
            }
          }
        } else {
          const g = E.getLaneGap(blocks, b.id, simNow);
          if (g) {
            const gTop = yFor(g.doneAt) + 5;
            const gH = yFor(g.plannedEnd) - yFor(g.doneAt) - 8;
            if (gH >= 12) {
              out.push(`<div class="tl-gap" style="left:${left + 2}px;top:${gTop.toFixed(1)}px;width:${width - 4}px;height:${gH.toFixed(1)}px"><button type="button" class="tl-gap-btn" data-ipad-action="close-lane-gap" data-id="${b.id}">${ic('arrowUp', 11, 2.7)} Close ${g.remaining} min gap</button></div>`);
            }
          }
        }
      }
    });

    // Gap strips above shared events when both lanes are free
    Object.values(sharedPreGaps).forEach((g) => {
      const s = blocks.find((b) => b.id === g.blockId);
      if (!s) return;
      const topStart = s.start - g.delta;
      const top = yFor(topStart) + 2;
      const h = Math.max(yFor(s.start) - yFor(topStart) - 4, 12);
      const label = g.delta >= 5 ? `${ic('arrowUp', 11, 2.7)} Both free · start ${g.delta} min earlier` : `${ic('arrowUp', 11, 2.7)} ${g.delta} min earlier`;
      out.push(`<div class="tl-gap shared-gap" style="left:${sharedLeft + 4}px;top:${top.toFixed(1)}px;width:${sharedW - 8}px;height:${h.toFixed(1)}px"><button type="button" class="tl-gap-btn" data-ipad-action="close-shared-gap" data-id="${g.blockId}" ${g.delta < 2 ? 'disabled' : ''}>${label}</button></div>`);
    });

    // now line
    if (simNow >= TL_START - 30 && simNow <= TL_END + 30) {
      const ny = yFor(simNow);
      out.push(`<div class="tl-now" style="left:0;width:${W}px;top:${ny.toFixed(1)}px"><span class="tl-now-bubble">${fmtTime(simNow)}</span></div>`);
    }

    canvas.style.height = `${canvasH}px`;
    canvas.innerHTML = out.join('');

    // Scroll listener + positioning
    scroll.addEventListener('scroll', onTimelineScroll, { passive: true });
    if (followNow) {
      scrollToNow('auto', true);
    } else if (restoreScrollTop != null) {
      let top = restoreScrollTop;
      if (oldScrollHeight && scroll.scrollHeight !== oldScrollHeight) {
        // Keep the same time anchored if content above changed height
        top = restoreScrollTop;
      }
      const max = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
      top = Math.max(0, Math.min(max, top));
      ipadScrollLockUntil = Date.now() + 80;
      scroll.scrollTop = top;
      updateNowButton();
    } else {
      updateNowButton();
    }
  }

  function currentNowScrollTop() {
    const scroll = document.getElementById('tlScroll');
    if (!scroll) return 0;
    const ny = yFor(state.simNow);
    const max = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
    return Math.max(0, Math.min(max, ny - 0.25 * scroll.clientHeight));
  }

  function scrollToNow(behavior = 'smooth', force = false) {
    const scroll = document.getElementById('tlScroll');
    if (!scroll) return;
    if (ipadScrollTimer) { clearTimeout(ipadScrollTimer); ipadScrollTimer = null; }
    ipadManualScroll = false;
    updateNowButton();
    const top = currentNowScrollTop();
    const useSmooth = behavior === 'smooth' && !reducedMotion();
    ipadScrollLockUntil = Date.now() + (useSmooth ? 700 : 100);
    if (useSmooth) scroll.scrollTo({ top, behavior: 'smooth' });
    else scroll.scrollTop = top;
  }

  function onTimelineScroll() {
    if (Date.now() < ipadScrollLockUntil) return;
    ipadManualScroll = true;
    updateNowButton();
    if (ipadScrollTimer) clearTimeout(ipadScrollTimer);
    ipadScrollTimer = setTimeout(() => {
      ipadScrollTimer = null;
      if (ipadManualScroll) scrollToNow('smooth');
    }, 22000);
  }

  /* ---------- iPad chores ---------- */

  function choreAssigneeText(c) {
    if (c.assignee === 'anyone') return 'Anyone';
    return personName(c.assignee);
  }

  function choreMeta(c) {
    if (c.status === 'done') {
      const when = c.doneDay === 'yesterday' ? `Yesterday · ${fmtTime(c.doneAt)}` : `Today · ${fmtTime(c.doneAt)}`;
      return `<span>Done by <strong>${esc(personName(c.doneBy))}</strong> · ${when}</span>`;
    }
    if (c.claimedBy) {
      const when = c.claimedDay === 'yesterday' ? 'yesterday' : fmtTime(c.claimedAt);
      return `<span class="pill ${c.claimedBy}">${esc(personName(c.claimedBy))}</span><span>is on it · took it ${esc(when)}</span>`;
    }
    if (c.assignee === 'anyone') return `<span class="pill pill-shared">Anyone</span><span>Shared · unclaimed</span>`;
    return `<span class="pill ${c.assignee}">${esc(personName(c.assignee))}</span><span>Assigned</span>`;
  }

  function choreActiveColumn(c) {
    if (c.assignee === 'locke' || c.assignee === 'ed') return c.assignee;
    if (c.assignee === 'anyone' && (c.claimedBy === 'locke' || c.claimedBy === 'ed')) return c.claimedBy;
    return 'anyone';
  }
  function choreDoneColumn(c) {
    if (c.doneBy === 'ed') return 'ed';
    if (c.doneBy === 'locke') return 'locke';
    if (c.doneBy === 'mom') return 'mom';
    if (c.doneBy === 'dad') return 'dad';
    return null;
  }

  function renderIpadChores({ preserveScroll = true } = {}) {
    const main = document.getElementById('ipadMain');
    if (!main) return;
    const prevWrap = main.querySelector('.chores-wrap');
    const prevScroll = preserveScroll && prevWrap ? prevWrap.scrollTop : 0;
    const open = state.chores.filter((c) => c.status === 'open');
    const done = state.chores.filter((c) => c.status === 'done');

    const activeBy = { locke: [], ed: [], anyone: [] };
    open.forEach((c) => { activeBy[choreActiveColumn(c)].push(c); });
    const doneBy = { locke: [], ed: [], mom: [], dad: [] };
    done.forEach((c) => { const col = choreDoneColumn(c); if (col) doneBy[col].push(c); });
    const parentDoneCols = ['mom', 'dad'].filter((p) => doneBy[p].length);

    const activeCardHtml = (c) => {
      const isPool = c.assignee === 'anyone' && !c.claimedBy;
      const claimed = !!c.claimedBy;
      return `
        <div class="chore-card ${claimed ? 'is-claimed' : ''}" data-chore-id="${c.id}">
          <div class="chore-body">
            <div class="chore-title">${esc(c.title)}</div>
            <div class="chore-meta">${choreMeta(c)}</div>
          </div>
          <div class="chore-actions">
            ${isPool ? `<button type="button" class="chore-take" data-ipad-action="chore-take" data-id="${c.id}">Take</button>` : ''}
            ${claimed ? `<button type="button" class="chore-release" data-ipad-action="chore-release" data-id="${c.id}">Release</button>` : ''}
            <button type="button" class="chore-done-btn" data-ipad-action="chore-done" data-id="${c.id}">Done</button>
          </div>
        </div>`;
    };
    const doneCardHtml = (c) => `
        <div class="chore-card is-done" data-chore-id="${c.id}">
          <span class="chore-checkmark">${ic('check', 15, 2.8)}</span>
          <div class="chore-body">
            <div class="chore-title">${esc(c.title)}</div>
            <div class="chore-meta">${choreMeta(c)}</div>
          </div>
          <div class="chore-actions">
            <button type="button" class="chore-undo" data-ipad-action="chore-undo" data-id="${c.id}">Undo</button>
          </div>
        </div>`;
    const stackHtml = (items, render, emptyText) => `
      <div class="chore-stack">
        ${items.length ? items.map(render).join('') : `<div class="chore-empty-col">${esc(emptyText)}</div>`}
      </div>`;
    const parentDoneHtml = parentDoneCols.map((p) => `
          <section class="chore-column" aria-label="Chores ${personName(p)} finished">
            <div class="chore-col-head ${p}"><span class="lane-dot"></span><span>${personName(p)}</span><span class="col-sub">${doneBy[p].length} done</span></div>
            ${stackHtml(doneBy[p], doneCardHtml, '')}
          </section>`).join('');

    const anyoneCount = activeBy.anyone.length;
    const totalOpen = open.length;
    const totalDone = done.length;

    main.innerHTML = `
      <div class="chores-wrap">
        <div class="chores-hero">
          <div>
            <h2>Chores</h2>
            <p>Rolling list — no reset. Assigned chores sit under each kid; Anyone tasks are centered below. Done credits the kid or parent who finished it; parents clear from the phone.</p>
          </div>
          <div class="chores-stats">
            <div class="chores-stat"><strong>${totalOpen}</strong><span>To do</span></div>
            <div class="chores-stat"><strong>${totalDone}</strong><span>Done</span></div>
          </div>
        </div>

        <div class="chore-section-head"><h3>To do</h3><span class="chore-count">${totalOpen}</span><span class="line"></span></div>
        ${totalOpen ? `
        <div class="chore-columns">
          <section class="chore-column" aria-label="Locke’s chores">
            <div class="chore-col-head locke"><span class="lane-dot"></span><span>Locke</span><span class="col-sub">${activeBy.locke.length} to do</span></div>
            ${stackHtml(activeBy.locke, activeCardHtml, 'No chores assigned to Locke')}
          </section>
          <section class="chore-column" aria-label="Ed’s chores">
            <div class="chore-col-head ed"><span class="lane-dot"></span><span>Ed</span><span class="col-sub">${activeBy.ed.length} to do</span></div>
            ${stackHtml(activeBy.ed, activeCardHtml, 'No chores assigned to Ed')}
          </section>
        </div>
        ${anyoneCount ? `
        <div class="chores-anyone" aria-label="Anyone chores">
          <div class="chore-section-head center"><span class="line"></span><h3>Anyone</h3><span class="chore-count">${anyoneCount}</span><span class="line"></span></div>
          <div class="chore-stack anyone-stack">${activeBy.anyone.map(activeCardHtml).join('')}</div>
        </div>` : ''}
        ` : `<div class="chores-empty"><strong>All clear</strong>No chores on the list right now. Add one from the parent phone.</div>`}

        <div class="chore-section-head"><h3>Done</h3><span class="chore-count">${totalDone}</span><span class="line"></span></div>
        <div class="chore-columns done-columns">
          <section class="chore-column" aria-label="Chores Locke finished">
            <div class="chore-col-head locke"><span class="lane-dot"></span><span>Locke</span><span class="col-sub">${doneBy.locke.length} done</span></div>
            ${stackHtml(doneBy.locke, doneCardHtml, 'Nothing done by Locke yet')}
          </section>
          <section class="chore-column" aria-label="Chores Ed finished">
            <div class="chore-col-head ed"><span class="lane-dot"></span><span>Ed</span><span class="col-sub">${doneBy.ed.length} done</span></div>
            ${stackHtml(doneBy.ed, doneCardHtml, 'Nothing done by Ed yet')}
          </section>
        </div>
        ${parentDoneCols.length ? `<div class="chore-columns done-columns parent-done-columns ${parentDoneCols.length === 1 ? 'single' : ''}">${parentDoneHtml}</div>` : ''}
      </div>`;
    const wrap = main.querySelector('.chores-wrap');
    if (wrap && preserveScroll && prevScroll) wrap.scrollTop = prevScroll;
    document.getElementById('ipadScreen').dataset.mode = 'chores';
  }

  /* ---------- iPad actions ---------- */

  function completeLaneBlock(id) {
    const before = clone(state.todayBlocks);
    const raw = before.find((b) => b.id === id);
    if (!raw) return;
    const res = E.completeBlock(state.todayBlocks, id, raw.lane, state.simNow);
    if (!res.ok) { showIpadToast(res.error); return; }
    const b = res.blocks.find((x) => x.id === id);
    const plannedEnd = b.start + b.duration;
    state.todayBlocks = res.blocks;
    const name = personName(raw.lane);
    let detail = '';
    let toastText = `${raw.title} done`;
    let pushBody = `${name} finished ${raw.title}.`;
    if (state.simNow < plannedEnd) {
      const early = plannedEnd - state.simNow;
      detail = `${early} min early — gap open`;
      toastText = `${raw.title} done · ${early} min early`;
      pushBody = `${name} finished ${raw.title} ${early} min early.`;
    } else if (state.simNow > plannedEnd) {
      const late = state.simNow - plannedEnd;
      detail = `${late} min late — ↓ indicator ready`;
      toastText = `${raw.title} done · ${late} min late`;
      pushBody = `${name} finished ${raw.title} ${late} min late — ↓ ready to push.`;
    } else {
      detail = 'on time';
      pushBody = `${name} finished ${raw.title} on time.`;
    }
    const text = `${raw.title} completed ${detail === 'on time' ? 'on time' : detail}`;
    const undoId = pushTimingEntry({
      source: 'ipad', kind: 'complete',
      label: `${name} finished ${raw.title}${state.simNow < plannedEnd ? ' early' : state.simNow > plannedEnd ? ' late' : ''}`,
      detail, snapshot: before
    });
    logActivity({ actor: name, kind: 'complete', text, undoId });
    pushParent({
      kind: 'complete', title: 'Block completed', body: pushBody,
      footer: 'Admin & Parent get completion pings · chores stay quiet'
    });
    showIpadToast(toastText, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'ipad' }) });
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
  }

  function completeSharedBlock(id) {
    const before = clone(state.todayBlocks);
    const raw = before.find((b) => b.id === id);
    if (!raw) return;
    if (raw.status === 'done' || state.simNow < raw.start) return;
    const res = E.completeBlock(state.todayBlocks, id, 'family', state.simNow);
    if (!res.ok) { showIpadToast(res.error); return; }
    const b = res.blocks.find((x) => x.id === id);
    const plannedEnd = b.start + b.duration;
    state.todayBlocks = res.blocks;
    let detail = 'on time';
    let extra = '';
    let toastText = `${raw.title} finished for everyone`;
    if (state.simNow < plannedEnd) {
      const early = plannedEnd - state.simNow;
      detail = `${early} min early — shared gap open`;
      extra = ` ${early} min early.`;
      toastText = `${raw.title} done · ${early} min early`;
    } else if (state.simNow > plannedEnd) {
      const late = state.simNow - plannedEnd;
      detail = `${late} min late — ↓ ready to delay family`;
      extra = ` ${late} min late — ↓ ready.`;
      toastText = `${raw.title} done · ${late} min late`;
    }
    const undoId = pushTimingEntry({
      source: 'ipad', kind: 'complete', label: `${raw.title} finished for everyone`,
      detail, snapshot: before
    });
    logActivity({ actor: 'Family', kind: 'complete', text: `${raw.title} completed for everyone${extra ? ' —' + extra : ''}`, undoId });
    pushParent({
      kind: 'complete', title: 'Shared event finished', body: `${raw.title} is done for everyone.${extra}`,
      footer: 'One tap finished it for both kids'
    });
    showIpadToast(toastText, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'ipad' }) });
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
  }

  function commitTimingResult(res, { before, kind, label, detail, actorName, toastText, phoneBody, push = true, logText }) {
    if (!res.ok) { showIpadToast(res.error || 'Could not apply that change'); return null; }
    state.todayBlocks = res.blocks;
    const undoId = pushTimingEntry({ source: 'ipad', kind, label, detail, snapshot: before });
    logActivity({ actor: actorName || 'iPad', kind: kind === 'complete' ? 'complete' : 'shift', text: logText || label, undoId });
    if (push) {
      pushParent({
        kind: 'shift', title: 'Schedule changed', body: phoneBody || label,
        actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'phone' }),
        footer: 'Admin & Parent get timing-change pings · tap Undo if this wasn’t right',
        tag: `undo:${undoId}`
      });
    }
    showIpadToast(toastText || label, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'ipad' }) });
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
    return undoId;
  }

  function actionCloseLaneGap(id) {
    const before = clone(state.todayBlocks);
    const raw = before.find((b) => b.id === id);
    const res = E.closeLaneGap(state.todayBlocks, id, state.simNow);
    if (!res.ok) { showIpadToast(res.error); return; }
    const name = personName(raw.lane);
    const next = res.blocks.filter((b) => b.lane === raw.lane && b.start >= raw.start).sort((a, b) => a.start - b.start)[1];
    const nextLabel = next ? ` · ${next.title} now ${fmtTime(next.start)}` : '';
    commitTimingResult(res, {
      before, kind: 'gap-up',
      label: `${name} closed the gap (+${res.delta} min)`,
      detail: `${raw.title} ended early${nextLabel}`,
      actorName: name,
      toastText: `Pulled ${name}’s lane up ${res.delta} min`,
      phoneBody: `${name} closed the gap (+${res.delta} min) — ${raw.title} ended early${nextLabel}.`,
      logText: `Closed ${res.delta}-min gap after ${raw.title}${nextLabel}`
    });
  }

  function actionPushLate(id) {
    const before = clone(state.todayBlocks);
    const raw = before.find((b) => b.id === id);
    const res = E.pushLateOverrun(state.todayBlocks, id, state.simNow);
    if (!res.ok) { showIpadToast(res.error); return; }
    const isShared = raw.lane === 'shared';
    const name = isShared ? 'Family' : personName(raw.lane);
    const label = isShared ? `${raw.title} ran over — family delayed ${res.delta} min` : `${raw.title} ran ${res.delta} min over — ${name}’s lane pushed later`;
    commitTimingResult(res, {
      before, kind: 'late-down', label,
      detail: isShared ? 'Both lanes and shared events after it moved later' : 'Only this kid’s lane moved; pins stayed fixed',
      actorName: isShared ? 'Family' : name,
      toastText: isShared ? `Family delayed ${res.delta} min` : `${name}’s lane pushed ${res.delta} min later`,
      phoneBody: isShared ? `${raw.title} finished late — both lanes after it moved ${res.delta} min later.` : `${raw.title} finished late — ${name}’s lane after it moved ${res.delta} min later.`,
      logText: label
    });
  }

  function actionCloseSharedGap(id) {
    const before = clone(state.todayBlocks);
    const raw = before.find((b) => b.id === id);
    const res = E.closeSharedGap(state.todayBlocks, id, state.simNow);
    if (!res.ok) { showIpadToast(res.error); return; }
    commitTimingResult(res, {
      before, kind: 'gap-up',
      label: `${raw.title} moved ${res.delta} min earlier`,
      detail: 'Both lanes had a gap above it — both lanes’ following blocks moved up to the next pin',
      actorName: 'iPad',
      toastText: `${raw.title} moved ${res.delta} min earlier`,
      phoneBody: `${raw.title} moved ${res.delta} min earlier — both lanes were free above it.`,
      logText: `${raw.title} pulled up ${res.delta} min (both lanes free)`
    });
  }

  function actionCloseSharedDoneGap(id) {
    const before = clone(state.todayBlocks);
    const raw = before.find((b) => b.id === id);
    const res = E.closeSharedDoneGap(state.todayBlocks, id, state.simNow);
    if (!res.ok) { showIpadToast(res.error); return; }
    commitTimingResult(res, {
      before, kind: 'gap-up',
      label: `${raw.title} finished early — everyone pulled up ${res.delta} min`,
      detail: 'Both lanes’ following blocks moved up to the next pin',
      actorName: 'iPad',
      toastText: `Everyone pulled up ${res.delta} min`,
      phoneBody: `${raw.title} finished early — both lanes’ next blocks moved ${res.delta} min earlier.`,
      logText: `Pulled everyone up ${res.delta} min after ${raw.title}`
    });
  }

  /* ---------- iPad overlays ---------- */

  function renderIpadOverlay() {
    const overlay = document.getElementById('ipadOverlay');
    if (!overlay) return;
    if (!ipadOverlayState) {
      overlay.classList.remove('show');
      overlay.innerHTML = '';
      return;
    }
    overlay.classList.add('show');
    const s = ipadOverlayState;
    if (s.type === 'feedback-pick') {
      overlay.innerHTML = `
        <div class="overlay-backdrop" data-overlay-dismiss="1">
          <div class="modal-card fb-card" role="dialog" aria-modal="true" aria-label="Choose who is sharing feedback">
            <button type="button" class="icon-btn modal-close" data-overlay-action="close" aria-label="Close">${ic('x', 16)}</button>
            <span class="eyebrow">Verbal feedback</span>
            <h2>Who’s sharing an idea?</h2>
            <p class="modal-sub">Pick a name, then hold the mic to record. It goes to the shared Inbox with the time and what was on the screen.</p>
            <div class="fb-people">
              <button type="button" class="fb-person" data-overlay-action="fb-speaker" data-speaker="locke">${avatar('locke', 48)}<span>Locke</span></button>
              <button type="button" class="fb-person" data-overlay-action="fb-speaker" data-speaker="ed">${avatar('ed', 48)}<span>Ed</span></button>
              <button type="button" class="fb-person" data-overlay-action="fb-speaker" data-speaker="mom">${avatar('mom', 48)}<span>Mom</span></button>
              <button type="button" class="fb-person" data-overlay-action="fb-speaker" data-speaker="dad">${avatar('dad', 48)}<span>Dad</span></button>
            </div>
            <button type="button" class="btn btn-ghost fb-cancel" data-overlay-action="close">Cancel</button>
          </div>
        </div>`;
    } else if (s.type === 'feedback-record') {
      const p = E.PEOPLE[s.speaker] || E.PEOPLE.family;
      const modeLabel = contextLabel(state.ipadMode);
      overlay.innerHTML = `
        <div class="overlay-backdrop">
          <div class="modal-card fb-card fb-record-wrap" role="dialog" aria-modal="true" aria-label="Hold to record feedback">
            <button type="button" class="icon-btn modal-close" data-overlay-action="close" aria-label="Cancel recording">${ic('x', 16)}</button>
            <span class="eyebrow">${esc(modeLabel)} · verbal feedback</span>
            <h2>Hold to record</h2>
            <div class="fb-record-who">${avatar(s.speaker, 28)}<span>${esc(p.name)}</span></div>
            <button type="button" class="fb-hold" id="fbHoldBtn" aria-label="Press and hold to record feedback">
              ${ic('mic', 36, 2)}<span id="fbHoldLabel">Hold</span>
            </button>
            <div class="fb-wave" id="fbWave" aria-hidden="true">
              ${Array.from({ length: 17 }).map((_, i) => `<span style="animation-delay:${(i % 7) * 0.09}s"></span>`).join('')}
            </div>
            <div class="fb-timer tnum" id="fbTimer">0:00</div>
            <p class="fb-hint" id="fbHint"><strong>Press and hold</strong> to record. Release to send. Slide off the button to cancel.</p>
            <p class="fb-max">Up to 60 seconds · goes to the shared Inbox · no background listening</p>
          </div>
        </div>`;
      attachHoldRecorder(s.speaker);
    } else if (s.type === 'feedback-saving') {
      const p = E.PEOPLE[s.speaker] || E.PEOPLE.family;
      overlay.innerHTML = `
        <div class="overlay-backdrop">
          <div class="modal-card fb-card fb-record-wrap" role="dialog" aria-modal="true" aria-label="Saving feedback">
            <span class="eyebrow">${esc(contextLabel(state.ipadMode))} · verbal feedback</span>
            <div class="fb-saving"><div class="spinner"></div><strong>Saved. Transcribing on iPad…</strong><p class="modal-sub">${avatar(s.speaker, 20)} ${esc(p.name)} · ${fmtElapsed(s.durationSec || 1)} · stays private to your family</p></div>
          </div>
        </div>`;
    } else if (s.type === 'undo-history') {
      const entries = timingUndo.filter((t) => t.source === 'ipad').slice().reverse();
      const rows = entries.map((t) => `
        <div class="undo-item ${t.undone ? 'is-undone' : ''}">
          <div class="undo-body">
            <strong>${esc(t.label)}</strong>
            <span>${esc(t.timeLabel)}${t.detail ? ' · ' + esc(t.detail) : ''}${t.undone ? ' · undone' : ''}</span>
          </div>
          ${t.undone ? `<span class="pill">Undone</span>` : `<button type="button" class="btn btn-soft btn-small" data-overlay-action="undo-timing" data-entry-id="${t.id}">Undo</button>`}
        </div>`).join('');
      overlay.innerHTML = `
        <div class="overlay-backdrop" data-overlay-dismiss="1">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Undo history">
            <button type="button" class="icon-btn modal-close" data-overlay-action="close" aria-label="Close">${ic('x', 16)}</button>
            <span class="eyebrow" style="display:block;font-size:10.5px;font-weight:750;letter-spacing:.09em;text-transform:uppercase;color:var(--peach);margin-bottom:6px">Today · on this iPad</span>
            <h2>Undo history</h2>
            <p class="modal-sub">Any timing change made on the iPad can be reversed here. Undoing an earlier change also reverts later timing changes after it. Parents can undo anything from the phone.</p>
            <div class="undo-list">
              ${rows || `<div class="undo-empty">Nothing to undo yet.<br>Finish a block or tap a ↑/↓ arrow and it will show up here.</div>`}
            </div>
          </div>
        </div>`;
    } else if (s.type === 'chore-actor') {
      const c = state.chores.find((x) => x.id === s.choreId);
      if (!c) { closeIpadOverlay(); return; }
      const actionWord = s.action === 'take' ? 'taking' : 'did';
      overlay.innerHTML = `
        <div class="overlay-backdrop" data-overlay-dismiss="1">
          <div class="modal-card actor-card" role="dialog" aria-modal="true" aria-label="Who is this?">
            <button type="button" class="icon-btn modal-close" data-overlay-action="close" aria-label="Close">${ic('x', 16)}</button>
            <span class="eyebrow" style="display:block;font-size:10.5px;font-weight:750;letter-spacing:.09em;text-transform:uppercase;color:var(--peach);margin-bottom:6px">${esc(c.title)}</span>
            <h2>${s.action === 'take' ? 'Who’s taking this?' : 'Who did it?'}</h2>
            <p class="modal-sub">${s.action === 'take' ? 'Their name shows on the card so nobody starts the same job twice.' : 'Credit goes to whoever finished it — kids or a parent — and it can be undone until a parent clears it.'}</p>
            <div class="actor-options">
              ${(s.action === 'take' ? ['locke', 'ed'] : ['locke', 'ed', 'mom', 'dad']).map((actor) => `<button type="button" class="actor-btn" data-overlay-action="chore-actor" data-actor="${actor}" data-action="${s.action}" data-id="${c.id}">${avatar(actor, 42)}<span>${esc(personName(actor))}</span></button>`).join('')}
            </div>
            <button type="button" class="btn btn-ghost fb-cancel" data-overlay-action="close">Cancel</button>
          </div>
        </div>`;
    }
  }

  function openIpadModal(modal) {
    ipadOverlayState = modal;
    renderIpadOverlay();
  }
  function closeIpadOverlay() {
    if (fbRuntime && fbRuntime.recording) return;
    ipadOverlayState = null;
    renderIpadOverlay();
  }

  /* ---------- Feedback hold recorder ---------- */

  const MOCK_TRANSCRIPTS = {
    locke: {
      homeschool: [
        "When I finish math early, the up arrow should show how many minutes I'm getting back before the next subject starts.",
        "Can we keep a five-minute break after Language Arts if I finish early? I want to choose when to pull the schedule up.",
        "I like seeing what's next. Maybe the next block could look a little different so I know where to look."
      ],
      chores: [
        "I want the chore list to show who took something, so Ed and I don't both start the same job.",
        "Can I undo a chore if I tapped Done by accident? I don't want to have to find a parent for that."
      ]
    },
    ed: {
      homeschool: [
        "Can we make sure the family hike waits until both lanes are free, and show an up arrow when we can all go earlier?",
        "When something runs late, I want to see which things moved before the schedule changes. The down button makes sense.",
        "The now line helps me see where we are. Maybe show 'in progress' only on the blocks that are actually happening."
      ],
      chores: [
        "For shared chores, put the person's name right on the card when they take it. Then I know what's already covered.",
        "Done chores should stay visible at the bottom for a while so I can see how much we finished."
      ]
    },
    mom: {
      homeschool: [
        "I'd like the phone preview to keep showing exactly what moves before I apply a shift, and let me undo it right from the alert.",
        "It would help if the phone showed a quick family-wide offset without having to move each kid's blocks one by one.",
        "I want to be able to leave a quick feedback note from my phone when something occurs to me during the day."
      ],
      chores: [
        "I want clearing the Done list to be a deliberate parent action, never automatic, so we can see how much got done.",
        "Let me switch the fridge iPad between Homeschool and Chores from my phone, with no switch on the iPad itself."
      ]
    },
    dad: {
      homeschool: [
        "It would help if the day showed what's coming up next, with less room for what's already done and more for what's ahead.",
        "The feedback button should be easy to find in both modes, so anyone can leave an idea before they forget it.",
        "If the kids tap an up or down arrow, I want a clear notification and one-tap undo on my phone."
      ],
      chores: [
        "Put assigned chores under each kid's column, and shared chores in the middle below them so we can see who has what.",
        "Done chores can stay in kid columns underneath, with no middle column — just Locke's and Ed's finished jobs."
      ]
    }
  };

  function setFeedbackOverlay(device, nextState) {
    if (device === 'phone') {
      phoneModal = nextState;
      renderPhoneOverlay();
    } else {
      ipadOverlayState = nextState;
      renderIpadOverlay();
    }
  }

  function attachHoldRecorder(speaker, device = 'ipad') {
    const btn = document.getElementById('fbHoldBtn');
    if (!btn) return;
    const wave = document.getElementById('fbWave');
    const timerEl = document.getElementById('fbTimer');
    const hint = document.getElementById('fbHint');
    const labelEl = document.getElementById('fbHoldLabel');
    const rt = {
      speaker, device, recording: false, startMs: 0, timer: null, durationSec: 0,
      chunks: [], mediaRecorder: null, stream: null, audioBlob: null, mimeType: '', cancelled: false
    };
    fbRuntime = rt;
    let cancelArmed = false;

    function setCancel(armed) {
      if (cancelArmed === armed) return;
      cancelArmed = armed;
      btn.classList.toggle('cancel-armed', armed);
      if (labelEl) labelEl.textContent = armed ? 'Release' : 'Hold';
      if (hint) hint.innerHTML = armed
        ? '<strong>Release to cancel.</strong> Slide back onto the button to keep recording.'
        : '<strong>Press and hold</strong> to record. Release to send. Slide off the button to cancel.';
    }

    function tick() {
      if (!rt.recording) return;
      const sec = (performance.now() - rt.startMs) / 1000;
      rt.durationSec = sec;
      if (timerEl) timerEl.textContent = fmtElapsed(Math.min(sec, 60));
      if (sec >= 60) finish(false);
    }

    function finish(cancelled) {
      if (!rt.recording) return;
      rt.recording = false;
      rt.cancelled = cancelled;
      clearInterval(rt.timer); rt.timer = null;
      btn.classList.remove('recording', 'cancel-armed');
      wave?.classList.remove('active');
      stopAudioCapture(rt);
      if (cancelled) {
        if (device === 'phone') {
          phoneModal = null;
          renderPhoneOverlay();
          showPhoneToast('Recording cancelled');
        } else {
          ipadOverlayState = { type: 'feedback-pick' };
          renderIpadOverlay();
          showIpadToast('Recording cancelled');
        }
        return;
      }
      const durationSec = Math.min(60, Math.max(1, Math.round((performance.now() - rt.startMs) / 1000)));
      rt.durationSec = durationSec;
      setFeedbackOverlay(device, { type: 'feedback-saving', speaker: rt.speaker, durationSec });
      setTimeout(() => finalizeFeedback(rt, durationSec, device), 1150);
    }

    btn.addEventListener('pointerdown', (e) => {
      if (rt.recording) return;
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      rt.recording = true;
      rt.startMs = performance.now();
      rt.durationSec = 0;
      rt.cancelled = false;
      rt.chunks = [];
      rt.audioBlob = null;
      cancelArmed = false;
      btn.classList.add('recording');
      if (labelEl) labelEl.textContent = 'Release';
      wave?.classList.add('active');
      if (timerEl) timerEl.textContent = '0:00';
      if (hint) hint.innerHTML = '<strong>Recording…</strong> Release to send. Slide off the button to cancel.';
      rt.timer = setInterval(tick, 100);
      startAudioCapture(rt);
    });
    btn.addEventListener('pointermove', (e) => {
      if (!rt.recording) return;
      const r = btn.getBoundingClientRect();
      const pad = 12;
      const inside = e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad;
      setCancel(!inside);
    });
    btn.addEventListener('pointerup', (e) => {
      if (!rt.recording) return;
      const r = btn.getBoundingClientRect();
      const pad = 12;
      const inside = e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad;
      finish(cancelArmed || !inside);
    });
    btn.addEventListener('pointercancel', () => { if (rt.recording) finish(true); });
    btn.addEventListener('lostpointercapture', () => { if (rt.recording) finish(true); });
  }

  function startAudioCapture(rt) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      rt.stream = stream;
      if (!rt.recording) { stream.getTracks().forEach((t) => t.stop()); return; }
      const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType = types.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (_) { return false; } }) || '';
      try {
        rt.mimeType = mimeType;
        rt.mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      } catch (_) {
        stream.getTracks().forEach((t) => t.stop());
        rt.stream = null;
        return;
      }
      rt.mediaRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size) rt.chunks.push(ev.data); };
      rt.mediaRecorder.onstop = () => {
        try { rt.audioBlob = new Blob(rt.chunks, { type: rt.mimeType || 'audio/webm' }); } catch (_) { rt.audioBlob = null; }
      };
      try { rt.mediaRecorder.start(); } catch (_) { /* keep simulated recording */ }
    }).catch(() => { /* mic blocked or unavailable: mockup still works without audio */ });
  }

  function stopAudioCapture(rt) {
    if (rt.mediaRecorder && rt.mediaRecorder.state !== 'inactive') {
      try { rt.mediaRecorder.stop(); } catch (_) { /* ignore */ }
    }
    if (rt.stream) {
      try { rt.stream.getTracks().forEach((t) => t.stop()); } catch (_) { /* ignore */ }
      rt.stream = null;
    }
  }

  function feedbackContext() {
    if (state.ipadMode === 'chores') {
      const open = state.chores.filter((c) => c.status === 'open').length;
      return `Chores · ${open} item${open === 1 ? '' : 's'} open`;
    }
    const blocks = E.normalizeBlocks(state.todayBlocks, state.simNow);
    const active = blocks.filter((b) => b.status !== 'done' && b.start <= state.simNow && state.simNow < b.start + b.duration);
    const doneRecent = blocks.filter((b) => b.status === 'done').sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0))[0];
    if (state.simNow < 540) return 'Homeschool · Before school';
    if (active.length) return `Homeschool · ${active.map((b) => b.title).join(' + ')} in progress`;
    if (doneRecent) return `Homeschool · ${doneRecent.title} done`;
    return 'Homeschool · Today’s plan';
  }

  function finalizeFeedback(rt, durationSec, device = 'ipad') {
    if (!state) return;
    const id = uid('f');
    const speaker = rt.speaker;
    const name = personName(speaker);
    const mode = state.ipadMode;
    let audioKey = null;
    if (rt.audioBlob && rt.audioBlob.size > 0) {
      try {
        audioKey = id;
        audioMap.set(audioKey, URL.createObjectURL(rt.audioBlob));
      } catch (_) { audioKey = null; }
    }
    const pool = (MOCK_TRANSCRIPTS[speaker] && MOCK_TRANSCRIPTS[speaker][mode]) || MOCK_TRANSCRIPTS.dad.homeschool;
    const used = new Set(state.feedback.filter((f) => f.speaker === speaker && f.mode === mode).map((f) => f.transcript));
    const transcript = pool.find((t) => !used.has(t)) || pool[state.feedback.length % pool.length];
    const item = {
      id, speaker, mode, day: 'today', time: state.simNow, status: 'new',
      read: device === 'phone' && PHONE_ROLE === 'admin',
      transcript, context: feedbackContext(), duration: Math.max(1, durationSec),
      simulated: true, audioKey,
      meta: audioKey ? 'Mock transcript · real audio captured in this demo' : 'Mock transcript · real app transcribes on-device'
    };
    state.feedback.unshift(item);
    logActivity({ actor: name, kind: 'feedback', text: `Left verbal feedback (${fmtElapsed(durationSec)})` });
    if (device === 'phone') {
      phoneModal = null;
      renderPhoneOverlay();
      showPhoneToast('Feedback sent to the shared Inbox');
    } else {
      ipadOverlayState = null;
      renderIpadOverlay();
      showIpadToast('Feedback sent to the shared Inbox');
    }
    if (device !== 'phone' || PHONE_ROLE !== 'admin') {
      pushParent({
        kind: 'feedback', title: `New feedback from ${name}`,
        body: `“${transcript.slice(0, 74)}${transcript.length > 74 ? '…' : ''}”`,
        actionLabel: 'Open', onAction: () => { setPhoneTab('inbox'); },
        footer: 'Only Admin gets feedback pings · Admin & Parent can see the Inbox'
      });
    }
    refreshPhone({ keepScroll: true });
  }

  /* ---------- Chore actions (shared between both UIs) ---------- */

  function choreTake(id, actor) {
    const c = state.chores.find((x) => x.id === id);
    if (!c || c.status !== 'open' || c.claimedBy) return;
    c.claimedBy = actor; c.claimedAt = state.simNow; c.claimedDay = 'today';
    logActivity({ actor: personName(actor), kind: 'chore', text: `Took “${c.title}”` });
    showIpadToast(`${personName(actor)} took “${c.title}”`);
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
  }

  function choreDone(id, actor) {
    const c = state.chores.find((x) => x.id === id);
    if (!c || c.status !== 'open') return;
    const who = actor || c.claimedBy || (c.assignee !== 'anyone' ? c.assignee : null);
    if (!who) return;
    c.previous = {
      assignee: c.assignee, claimedBy: c.claimedBy, claimedAt: c.claimedAt, claimedDay: c.claimedDay
    };
    c.status = 'done';
    c.doneBy = who;
    c.doneAt = state.simNow;
    c.doneDay = 'today';
    logActivity({ actor: personName(c.doneBy), kind: 'chore', text: `Finished “${c.title}”` });
    const undoId = null;
    showIpadToast(`“${c.title}” done · ${personName(c.doneBy)}`, {
      actionLabel: 'Undo', onAction: () => { choreUndo(id, true); }, duration: 5000
    });
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
  }

  function choreUndo(id, fromToast = false) {
    const c = state.chores.find((x) => x.id === id);
    if (!c || c.status !== 'done') return;
    const prev = c.previous || { assignee: c.assignee === 'anyone' ? 'anyone' : c.assignee, claimedBy: null, claimedAt: null, claimedDay: null };
    c.status = 'open';
    c.assignee = prev.assignee || 'anyone';
    c.claimedBy = prev.claimedBy || null;
    c.claimedAt = prev.claimedAt != null ? prev.claimedAt : null;
    c.claimedDay = prev.claimedDay || null;
    delete c.doneBy; delete c.doneAt; delete c.doneDay; delete c.previous;
    logActivity({ actor: fromToast ? 'iPad' : 'Parent', kind: 'chore', text: `Reopened “${c.title}”` });
    if (fromToast) showIpadToast(`Reopened “${c.title}”`);
    else showPhoneToast(`Reopened “${c.title}”`);
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
  }

  function choreRelease(id) {
    const c = state.chores.find((x) => x.id === id);
    if (!c || c.status !== 'open' || !c.claimedBy) return;
    const who = c.claimedBy;
    c.claimedBy = null; c.claimedAt = null; c.claimedDay = null;
    logActivity({ actor: personName(who), kind: 'chore', text: `Released “${c.title}” back to the pool` });
    showIpadToast(`“${c.title}” is back in the pool`);
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
  }

  function handleChoreAction(action, id, actor) {
    if (action === 'take') choreTake(id, actor);
    else if (action === 'done') choreDone(id, actor);
  }

  /* ====================================================================== */
  /* PHONE                                                                  */
  /* ====================================================================== */

  function renderPhoneChrome() {
    renderPhoneStatusbar();
    renderPhoneTabbar();
    renderPhoneBody();
  }

  function renderPhoneFeedbackDock() {
    const el = document.getElementById('phoneFeedbackDock');
    if (!el) return;
    el.innerHTML = `<button type="button" class="phone-feedback-btn" id="phoneFeedbackBtn" data-phone-action="open-feedback" aria-label="Leave verbal feedback">${ic('mic', 17)}<span>Feedback</span></button>`;
  }

  function renderPhoneStatusbar() {
    const el = document.getElementById('phoneStatusbar');
    if (!el) return;
    renderPhoneFeedbackDock();
    el.innerHTML = `
      <span class="tnum">${clockShort(state.simNow)}</span>
      <span class="phone-role-chip" data-phone-role="${PHONE_ROLE}" title="${PHONE_ROLE === 'admin' ? 'Admin view · Dad' : 'Parent view · Mom'}">${PHONE_ROLE_LABEL} view</span>
      <span class="status-right" aria-hidden="true">
        <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="6" width="3" height="6" rx="1"/><rect x="9" y="3.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="1" width="3" height="11" rx="1"/></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 4.5a9.2 9.2 0 0 1 13 0"/><path d="M4 7.2a5.8 5.8 0 0 1 8 0"/><circle cx="8" cy="10.2" r="1" fill="currentColor" stroke="none"/></svg>
        <svg width="25" height="13" viewBox="0 0 25 13" fill="none"><rect x="1" y="1" width="20" height="11" rx="3.2" stroke="currentColor" stroke-opacity=".45" stroke-width="1.3"/><rect x="3" y="3" width="15" height="7" rx="1.8" fill="currentColor"/><path d="M22.8 4.4v4.2c.9-.3 1.4-1 1.4-2.1s-.5-1.8-1.4-2.1Z" fill="currentColor" fill-opacity=".45"/></svg>
      </span>`;
  }

  function unreadFeedbackCount() { return state.feedback.filter((f) => !f.read).length; }
  function inboxBadgeCount() { return PHONE_ROLE === 'admin' ? unreadFeedbackCount() : 0; }

  function renderPhoneTabbar() {
    const el = document.getElementById('phoneTabbar');
    if (!el) return;
    const unread = inboxBadgeCount();
    const tabs = [
      { id: 'today', label: 'Today', icon: 'sun' },
      { id: 'chores', label: 'Chores', icon: 'list' },
      { id: 'template', label: 'Template', icon: 'layers' },
      { id: 'inbox', label: 'Inbox', icon: 'inbox', badge: unread },
      { id: 'more', label: 'More', icon: 'grid' }
    ];
    el.innerHTML = tabs.map((t) => `
      <button type="button" class="phone-tab ${state.phoneTab === t.id ? 'active' : ''}" data-phone-tab="${t.id}" aria-label="${t.label}${t.badge ? `, ${t.badge} unread` : ''}">
        ${ic(t.icon, 21, state.phoneTab === t.id ? 2.3 : 1.9)}
        <span>${t.label}</span>
        ${t.badge ? `<span class="badge">${t.badge}</span>` : ''}
      </button>`).join('');
  }

  function refreshPhone({ keepScroll = true } = {}) {
    if (state.view === 'phone' || state.view === 'both' || state.view === 'ipad') { /* phone DOM is always present */ }
    stopFeedbackPlayback(false);
    const content = document.getElementById('phoneContent');
    const prevScroll = keepScroll && content ? content.scrollTop : 0;
    renderPhoneStatusbar();
    renderPhoneTabbar();
    renderPhoneBody();
    if (keepScroll && content) content.scrollTop = prevScroll;
    renderPhoneOverlay();
  }

  function setPhoneTab(tab) {
    if (state.phoneTab === tab) {
      if (tab === 'inbox' && PHONE_ROLE === 'admin' && state.feedback.some((f) => !f.read)) {
        state.feedback.forEach((f) => { f.read = true; });
        renderPhoneTabbar();
        renderPhoneBody();
      }
      const c = document.getElementById('phoneContent'); if (c) c.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    clearPhoneDragUi();
    stopFeedbackPlayback(false);
    state.phoneTab = tab;
    phoneModal = null;
    if (tab === 'inbox' && PHONE_ROLE === 'admin') {
      // Opening the inbox as Admin reads new notes (clears the badge, keeps the New status pill).
      state.feedback.forEach((f) => { f.read = true; });
    }
    renderPhoneTabbar();
    renderPhoneBody();
    renderPhoneOverlay();
    const content = document.getElementById('phoneContent');
    if (content) content.scrollTop = 0;
  }

  function renderPhoneBody() {
    const el = document.getElementById('phoneContent');
    if (!el) return;
    const fn = { today: renderPhoneToday, chores: renderPhoneChores, template: renderPhoneTemplate, inbox: renderPhoneInbox, more: renderPhoneMore }[state.phoneTab] || renderPhoneToday;
    el.innerHTML = fn();
  }

  /* ---------- Phone — Today ---------- */

  function agendaRow(b, opts = {}) {
    const isShared = b.lane === 'shared';
    const done = b.status === 'done';
    const blocks = opts.blocks || E.normalizeBlocks(state.todayBlocks, state.simNow);
    const activeIds = opts.activeIds || E.activeBlockIds(blocks, state.simNow);
    const overdueIds = opts.overdueIds || E.overdueBlockIds(blocks, state.simNow);
    const active = !done && activeIds.has(b.id);
    const overdue = !done && overdueIds.has(b.id);
    const laneClass = isShared ? 'shared' : b.lane;
    const action = opts.action || 'edit-today-block';
    const actual = done && b.doneAt != null ? b.doneAt : null;
    let meta = '';
    if (opts.template) {
      meta = `<span>${b.duration} min</span>`;
    } else if (done) {
      meta = `<span style="color:var(--green-2);font-weight:700">Done ${fmtTime(actual)}</span>`;
      if (b.latePending) meta += `<span class="pill pill-amber" style="padding:1px 6px;font-size:10px">late overrun</span>`;
    } else if (active) {
      meta = `<span style="color:var(--green-2);font-weight:700">In progress</span><span>ends ${fmtTime(b.start + b.duration)}</span>`;
    } else if (overdue) {
      meta = `<span style="color:#8a5511;font-weight:700">Overdue ${fmtDelta(state.simNow - (b.start + b.duration))}</span>`;
    } else {
      meta = `<span>${b.duration} min</span>`;
    }
    const laneBadge = isShared
      ? `<span class="pill pill-shared">${ic('users', 10, 2.2)} Everyone</span>`
      : `<span class="pill pill-${b.lane}">${esc(personName(b.lane))}</span>`;
    const pin = b.pinned ? `<span class="pin-mini">${ic('pin', 10, 2.3)} Fixed</span>` : '';
    return `
      <button type="button" class="agenda-row ${laneClass} ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}" data-phone-action="${action}" data-id="${b.id}">
        <span class="agenda-time"><strong>${clockShort(b.start)}</strong><span>${ampm(b.start)}${opts.template ? '' : ' · ' + durShort(actual && actual < b.start + b.duration ? actual - b.start : b.duration)}</span></span>
        <span class="agenda-bar"></span>
        <span class="agenda-body">
          <span class="agenda-title">${esc(b.title)}</span>
          <span class="agenda-meta">${laneBadge}${pin}${meta}</span>
        </span>
        <span class="agenda-chev">${ic('chevronRight', 17)}</span>
      </button>`;
  }

  function describeChange(c) {
    if (!c) return '';
    if (c.type === 'added') {
      return `<strong>${esc(c.block.title)}</strong> added · ${fmtTime(c.block.start)}–${fmtTime(c.block.start + c.block.duration)}${c.block.pinned ? ' · fixed' : ''}`;
    }
    if (c.type === 'removed') return `<strong>${esc(c.block.title)}</strong> removed`;
    const b = c.before, a = c.after;
    const parts = [];
    if (b.start !== a.start) parts.push(`${fmtTime(b.start)} → ${fmtTime(a.start)}`);
    if (b.duration !== a.duration) parts.push(`${fmtDur(b.duration)} → ${fmtDur(a.duration)}`);
    if (!!b.pinned !== !!a.pinned) parts.push(a.pinned ? 'now fixed' : 'no longer fixed');
    if (b.title !== a.title) parts.push(`renamed “${esc(a.title)}”`);
    if (b.lane !== a.lane) parts.push(`moved to ${a.lane === 'shared' ? 'Everyone' : personName(a.lane)}`);
    const arrow = b.lane !== a.lane ? '↔' : (b.start !== a.start || b.duration !== a.duration) ? (a.start + a.duration > b.start + b.duration ? '↓' : '↑') : '•';
    return `<strong>${esc(a.title)}</strong> ${parts.join(' · ') || 'updated'}`.replace(/^/, `<span class="p-arrow">${arrow}</span>`);
  }

  function previewListHtml(changes, opts = {}) {
    if (!changes || !changes.length) return `<div class="preview-empty">No scheduling changes yet.</div>`;
    const shown = changes.slice(0, opts.max || 6);
    const more = changes.length - shown.length;
    return `<ul>${shown.map((c) => `<li>${describeChange(c)}</li>`).join('')}</ul>${more > 0 ? `<div class="more">+ ${more} more block${more === 1 ? '' : 's'} move</div>` : ''}`;
  }

  function renderQuickShiftPreview() {
    const qs = state.quickShift;
    const wrap = document.getElementById('quickShiftPreview');
    if (!wrap) return;
    if (!qs.delta) { wrap.innerHTML = ''; return; }
    const res = E.applyQuickOffset(state.todayBlocks, qs.delta, { simNow: state.simNow });
    if (!res.ok) {
      wrap.innerHTML = `<div class="shift-error">${esc(res.error)}</div>`;
      return;
    }
    const count = res.changes.length;
    wrap.innerHTML = `
      <div class="shift-preview">
        <div class="shift-preview-title">${ic('sparkles', 13)} Preview · ${qs.delta > 0 ? '+' : '−'}${Math.abs(qs.delta)} min ${qs.delta > 0 ? 'later' : 'earlier'} · ${count} change${count === 1 ? '' : 's'}</div>
        ${previewListHtml(res.changes, { max: 5 })}
        <label class="check-row"><input type="checkbox" id="alsoRecurringChk" ${qs.alsoRecurring ? 'checked' : ''}><span class="check-box">${ic('check', 13, 3)}</span><span>Also update recurring plan</span></label>
        <div class="shift-actions">
          <button type="button" class="btn btn-ghost" data-phone-action="shift-cancel">Cancel</button>
          <button type="button" class="btn btn-primary" data-phone-action="shift-apply">Apply shift ${qs.delta > 0 ? '+' : '−'}${Math.abs(qs.delta)}m</button>
        </div>
        <div class="shift-note">Pins stay fixed. If a flexible block hits a pin, it jumps after it. ${qs.alsoRecurring ? `<strong>Weekdays${E.isWeekdayDate(state.todayDate) ? ` and ${todayDayName()} events` : ''} get the same shift.</strong>` : `Only today changes.`}</div>
      </div>`;
  }

  /* ---------- Phone — drag-and-drop day timeline ---------- */

  function ptActive(b, scope) {
    return scope === 'today' && b.status !== 'done' && b.start <= state.simNow + 0.001 && state.simNow < b.start + b.duration - 0.001;
  }

  function phoneTimelineBlocks(scope) {
    const raw = scopeBlocksFor(scope);
    return E.normalizeBlocks(raw, scope === 'today' ? Infinity : null);
  }

  function ptlCardHtml(b, scope) {
    const top = ptlY(b.start) + 1;
    const height = Math.max((b.duration / 60) * PT_HOUR_H - 2, 21);
    const active = ptActive(b, scope);
    const done = b.status === 'done';
    const readOnly = scope === 'day' && !!b.readOnly;
    const canDrag = !readOnly && !b.pinned && !done && !(scope === 'today' && active);
    const canResize = !readOnly && !b.pinned && !done;
    const laneClass = b.lane === 'shared' ? 'shared' : b.lane;
    const short = b.duration <= 20;
    const tiny = b.duration <= 15;
    const icon = readOnly
      ? `<span class="ptl-pin ptl-inherited-ic" aria-hidden="true">${ic('lock', 9, 2.5)}</span>`
      : b.pinned
        ? `<span class="ptl-pin" aria-hidden="true">${ic('pin', 9, 2.5)}</span>`
        : done
          ? `<span class="ptl-pin ptl-done-ic" aria-hidden="true">${ic('check', 10, 3)}</span>`
          : '';
    const classes = ['ptl-card', laneClass];
    if (short) classes.push('short');
    if (tiny) classes.push('tiny');
    if (b.pinned) classes.push('is-pinned');
    if (done) classes.push('is-done');
    if (active) classes.push('is-active');
    if (readOnly) classes.push('is-inherited');
    if (icon) classes.push('has-icon');
    return `<div class="${classes.join(' ')}" style="top:${top.toFixed(1)}px;height:${height.toFixed(1)}px"
      data-ptl-id="${b.id}" data-ptl-scope="${scope}" data-ptl-lane="${laneClass}"
      data-ptl-readonly="${readOnly ? '1' : '0'}"
      data-ptl-drag="${canDrag ? '1' : '0'}" data-ptl-pinned="${b.pinned ? '1' : '0'}" data-ptl-done="${done ? '1' : '0'}"
      role="button" tabindex="0" aria-label="${esc(b.title)}${b.pinned ? ', fixed' : ''}${done ? ', completed' : ''}${active ? ', in progress' : ''}${readOnly ? ', from Weekdays, read-only' : ''}">
      <span class="ptl-title">${esc(b.title)}</span>
      ${icon}
      ${canResize ? `<span class="ptl-resize" data-ptl-resize="1" aria-hidden="true"><i></i></span>` : ''}
    </div>`;
  }

  function ptlCardsHtml(blocks, scope) {
    return blocks
      .slice()
      .sort((a, b) => a.start - b.start || (a.lane === 'shared' ? 1 : -1) || a.id.localeCompare(b.id))
      .map((b) => ptlCardHtml(b, scope))
      .join('');
  }

  function phoneTimelineHtml(scope) {
    const height = Math.ceil(ptlY(TL_END) + PT_PAD_TOP);
    const blocks = phoneTimelineBlocks(scope);
    const lines = [];
    for (let t = Math.ceil(TL_START / 15) * 15; t <= TL_END; t += 15) {
      const y = ptlY(t).toFixed(1);
      if (t % 60 === 0) {
        lines.push(`<div class="ptl-hour-line" style="top:${y}px"></div>`);
        lines.push(`<div class="ptl-hour-label" style="top:${y}px">${hour12(t)}</div>`);
      } else if (t % 30 === 0) {
        lines.push(`<div class="ptl-hour-line half" style="top:${y}px"></div>`);
      } else {
        lines.push(`<div class="ptl-quarter-tick" style="top:${y}px"></div>`);
      }
    }
    let nowHtml = '';
    if (scope === 'today' && state.simNow >= TL_START && state.simNow <= TL_END) {
      nowHtml = `<div class="ptl-now" style="top:${ptlY(state.simNow).toFixed(1)}px"><span class="ptl-now-dot"></span></div>`;
    }
    return `
      <div class="ptl-wrap" id="phoneTimeline" data-scope="${scope}">
        <div class="ptl-canvas" id="phoneTlCanvas" style="height:${height}px">
          <div class="ptl-lane-bg locke"></div>
          <div class="ptl-lane-bg ed"></div>
          ${lines.join('')}
          ${nowHtml}
          <div class="ptl-cards" id="phoneTlCards">${ptlCardsHtml(blocks, scope)}</div>
        </div>
      </div>`;
  }

  function phoneModeStripHtml() {
    return `
      <div class="p-card phone-mode-strip">
        <span class="mode-icon small">${ic(state.ipadMode === 'homeschool' ? 'sun' : 'list', 17)}</span>
        <strong class="pms-title">Fridge iPad</strong>
        <div class="seg compact pms-seg" role="group" aria-label="Switch iPad mode">
          <button type="button" class="${state.ipadMode === 'homeschool' ? 'active' : ''}" data-phone-action="set-mode" data-mode="homeschool">Homeschool</button>
          <button type="button" class="${state.ipadMode === 'chores' ? 'active' : ''}" data-phone-action="set-mode" data-mode="chores">Chores</button>
        </div>
      </div>`;
  }

  function renderPhoneToday() {
    const qs = state.quickShift;
    const chips = [-15, -10, -5, 5, 10, 15];
    const body = `
      <header class="p-header compact">
        <div class="p-title-wrap">
          <div class="p-kicker">${DEMO_DATE}</div>
          <h1 class="p-title">Today</h1>
        </div>
        ${avatar(PHONE_PARENT_SPEAKER, 34)}
      </header>

      ${phoneModeStripHtml()}

      <div class="p-card quick-shift-compact" id="quickShiftCard">
        <div class="p-card-title">${ic('clock', 13)} Quick shift <span class="spacer"></span><span class="quick-sub">family-wide</span></div>
        <div class="shift-chips">
          ${chips.map((d) => `<button type="button" class="shift-chip ${d < 0 ? 'ahead' : ''} ${qs.delta === d ? 'active' : ''}" data-phone-action="shift-chip" data-delta="${d}" aria-pressed="${qs.delta === d}">${d > 0 ? '+' : '−'}${Math.abs(d)}</button>`).join('')}
        </div>
        <div id="quickShiftPreview"></div>
      </div>

      <div class="p-section-head ptl-section-head">
        <h3>Today’s plan</h3>
        <button type="button" class="link-btn" data-phone-action="add-block">${ic('plus', 13, 2.5)} Add</button>
      </div>
      ${phoneTimelineHtml('today')}
      <p class="ptl-hint">Hold &amp; drag to move in 15-min steps · drag the bottom edge to resize · tap to edit.</p>
    `;
    setTimeout(renderQuickShiftPreview, 0);
    return body;
  }

  function applyQuickShift() {
    const qs = state.quickShift;
    if (!qs.delta) return;
    const before = clone(state.todayBlocks);
    const res = E.applyQuickOffset(state.todayBlocks, qs.delta, { simNow: state.simNow });
    if (!res.ok) { showPhoneToast(res.error); return; }
    const dirWord = qs.delta > 0 ? 'later' : 'earlier';
    const amount = Math.abs(qs.delta);
    state.todayBlocks = res.blocks;
    let tplNote = '';
    let tplOk = true;
    if (qs.alsoRecurring) {
      const tr = E.applyQuickOffsetToRecurring(state.weekdaysBlocks, state.dayEvents, state.todayDate, qs.delta);
      if (tr.ok) {
        state.weekdaysBlocks = tr.weekdaysBlocks;
        state.dayEvents = tr.dayEvents;
        tplNote = ' · recurring plan updated';
      } else {
        tplOk = false;
        showPhoneToast(`Today shifted; recurring plan not updated: ${tr.error}`);
      }
    }
    const undoId = pushTimingEntry({
      source: 'phone', kind: 'offset', undoable: !(qs.alsoRecurring && tplOk),
      label: `Shifted the day ${dirWord} by ${amount} min${tplNote}`,
      detail: 'Family-wide quick shift · pins stayed fixed', snapshot: before
    });
    logActivity({ actor: 'Parent', kind: 'shift', text: `Shifted the day ${dirWord} by ${amount} min${tplNote}`, undoId: (qs.alsoRecurring && tplOk) ? null : undoId });
    state.quickShift = { delta: 0, alsoRecurring: false };
    refreshPhone({ keepScroll: true });
    renderIpad({ followNow: false });
    if (!qs.alsoRecurring || !tplOk) {
      showPhoneToast(`Day shifted ${dirWord} ${amount} min`, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'phone' }) });
    } else {
      showPhoneToast(`Day shifted ${dirWord} ${amount} min · recurring plan updated`);
    }
  }

  /* ---------- Phone — Template ---------- */

  function renderPhoneTemplate() {
    const isWeekdays = state.templateView === 'weekdays';
    const scope = templateScope();
    const dayTabs = E.nextDays(state.todayDate, 7);
    const plan = isWeekdays ? null : currentDayPlan(state.templateDate);
    const dayName = isWeekdays ? 'Weekdays' : E.dayLabelForDate(state.templateDate);
    const dateText = isWeekdays ? 'Mon–Fri' : `${E.shortDateLabel(state.templateDate)}${state.templateDate === state.todayDate ? ' · today' : ''}`;
    const headTitle = isWeekdays ? 'Weekdays plan' : `${dayName} · ${dateText}`;
    let note;
    let hint;
    if (isWeekdays) {
      note = 'Repeats every weekday (Mon–Fri). Day tabs inherit these events read-only, and flow them around day-specific events. Editing here never changes today’s plan.';
      hint = 'Hold & drag to move · drag the bottom edge to resize · tap to edit. Changes apply to every weekday.';
    } else if (!E.isWeekdayDate(state.templateDate)) {
      note = 'Weekends don’t inherit Weekdays blocks. Add events that repeat weekly or happen once — or leave the weekend open. Editing here never changes today’s plan.';
      hint = 'Hold & drag to move · drag the bottom edge to resize · tap to edit. Only this date’s events change.';
    } else {
      note = `Inherited Weekdays blocks are read-only (marked with a lock) and reorganize around ${dayName} events. Editing here never changes today’s plan.`;
      hint = 'Hold & drag to move a day event · drag its bottom edge to resize · tap to edit. Inherited Weekdays events are edited in Weekdays.';
    }
    return `
      <header class="p-header compact">
        <div class="p-title-wrap">
          <div class="p-kicker">Recurring plan · next 7 days</div>
          <h1 class="p-title">Template</h1>
        </div>
      </header>
      <div class="seg compact tpl-day-seg" role="group" aria-label="Recurring plan tabs">
        <button type="button" class="${isWeekdays ? 'active' : ''}" data-phone-action="set-template-view" data-view="weekdays">Weekdays</button>
        ${dayTabs.map((iso) => {
          const active = !isWeekdays && state.templateDate === iso;
          const label = E.shortDateLabel(iso);
          const isToday = iso === state.todayDate;
          return `<button type="button" class="${active ? 'active' : ''} ${isToday ? 'is-today' : ''}" data-phone-action="set-template-view" data-view="day" data-date="${iso}" aria-label="${esc(E.dateLabel(iso))}${isToday ? ' (today’s date)' : ''}">${esc(label)}${isToday ? '<span class="tpl-today-dot" aria-hidden="true"></span>' : ''}</button>`;
        }).join('')}
      </div>
      <p class="ptl-template-note">${note}</p>
      <div class="p-section-head ptl-section-head">
        <h3>${esc(headTitle)}</h3>
        <button type="button" class="link-btn" data-phone-action="add-template-block">${ic('plus', 13, 2.5)} Add</button>
      </div>
      ${!isWeekdays && plan && !plan.ok ? `<div class="preview-box error">${ic('alert', 13)} ${esc(plan.error)}</div>` : phoneTimelineHtml(scope)}
      <p class="ptl-hint">${hint}</p>`;
  }

  /* ---------- Phone — Chores ---------- */

  function renderPhoneChores() {
    const active = state.chores.filter((c) => c.status === 'open');
    const done = state.chores.filter((c) => c.status === 'done');
    const activeHtml = active.map((c) => {
      const claimed = !!c.claimedBy;
      const meta = claimed
        ? `<span class="pill ${c.claimedBy}">${esc(personName(c.claimedBy))}</span><span>took it ${c.claimedDay === 'yesterday' ? 'yesterday' : fmtTime(c.claimedAt)}</span>`
        : c.assignee === 'anyone'
          ? `<span class="pill pill-shared">Anyone</span><span>Unclaimed · open to all</span>`
          : `<span class="pill ${c.assignee}">${esc(personName(c.assignee))}</span><span>Assigned</span>`;
      return `
        <div class="chore-p-card">
          <div class="chore-p-body">
            <div class="chore-p-title">${esc(c.title)}</div>
            <div class="chore-p-meta">${meta}</div>
          </div>
          <div class="chore-p-actions">
            ${claimed ? `<button type="button" class="chore-edit-pencil" data-phone-action="release-chore" data-id="${c.id}">Release</button>` : ''}
            <button type="button" class="chore-edit-pencil" data-phone-action="edit-chore" data-id="${c.id}">Edit</button>
          </div>
        </div>`;
    }).join('');
    const doneHtml = done.map((c) => `
        <div class="chore-p-card is-done">
          <div class="chore-p-body">
            <div class="chore-p-title">${esc(c.title)}</div>
            <div class="chore-p-meta"><span>Done by <strong>${esc(personName(c.doneBy))}</strong> · ${c.doneDay === 'yesterday' ? 'Yesterday' : 'Today'} ${fmtTime(c.doneAt)}</span><span class="pill ${c.assignee === 'anyone' ? 'pill-shared' : c.assignee === 'anyone' ? 'pill-shared' : c.assignee}">${esc(choreAssigneeText(c))}</span></div>
          </div>
          <div class="chore-p-actions">
            <button type="button" class="chore-undo" data-phone-action="undo-chore" data-id="${c.id}">Undo</button>
          </div>
        </div>`).join('');
    return `
      <header class="p-header">
        <div class="p-title-wrap">
          <div class="p-kicker">Rolling list · active first</div>
          <h1 class="p-title">Chores</h1>
          <p class="p-sub">Kids can Take or Done on the iPad. Done items drop to the section below and can be undone until you clear them.</p>
        </div>
      </header>
      ${phoneModeStripHtml()}
      <div class="p-chores-top">
        <button type="button" class="btn btn-primary" data-phone-action="add-chore">${ic('plus', 15, 2.5)} Add chore</button>
        <button type="button" class="btn btn-ghost" data-phone-action="clear-done" ${done.length ? '' : 'disabled'}>Clear Done${done.length ? ` (${done.length})` : ''}</button>
        <button type="button" class="btn btn-ghost" data-phone-action="clear-all" ${state.chores.length ? '' : 'disabled'}>Clear all</button>
      </div>
      <div class="p-section-head"><h3>To do</h3><span class="chore-count">${active.length}</span></div>
      ${active.length ? activeHtml : `<div class="chore-empty"><strong>No chores to do.</strong> Tap “Add chore” to add one. It stays until a parent clears it.</div>`}
      <div class="p-section-head"><h3>Done</h3><span class="chore-count">${done.length}</span></div>
      ${done.length ? doneHtml : `<div class="chore-empty"><strong>Nothing done yet.</strong> Finished chores will collect here so progress stays visible.</div>`}
      <p class="shift-note" style="margin: 10px 4px 0;">Notifications are off for chores and todos, by design.</p>`;
  }

  /* ---------- Phone — Inbox ---------- */

  function feedbackWhen(f) {
    const day = f.day === 'today' ? 'Today' : f.day === 'yesterday' ? 'Yesterday' : 'Monday';
    return `${day} · ${fmtTime(f.time)}`;
  }
  function statusLabel(s) { return { new: 'New', planned: 'Planned', done: 'Done', dismissed: 'Dismissed' }[s] || s; }
  function statusClass(s) { return { new: 'pill-new', planned: 'pill-ed', done: 'pill-done', dismissed: '' }[s] || ''; }
  function transcriptSnippet(t) { return t.length > 130 ? t.slice(0, 128).trimEnd() + '…' : t; }

  function waveBarsHtml() {
    const heights = [7, 12, 18, 10, 22, 14, 9, 20, 16, 11, 24, 13, 8, 17, 12, 21, 9, 15, 10, 19, 11, 8, 14, 9];
    return heights.map((h) => `<span style="height:${h}px"></span>`).join('');
  }

  function renderPhoneInbox() {
    const items = state.feedback;
    const cards = items.map((f) => {
      const p = E.PEOPLE[f.speaker] || E.PEOPLE.family;
      const unread = PHONE_ROLE === 'admin' && !f.read;
      return `
        <article class="fb-inbox-card ${unread ? 'unread' : ''}" data-feedback-id="${f.id}">
          <div class="fb-top">
            ${avatar(f.speaker, 34)}
            <div class="fb-who">
              <strong>${esc(personName(f.speaker))} ${unread ? '<span class="unread-dot" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--peach);margin-left:3px;vertical-align:middle"></span>' : ''}</strong>
              <span>${esc(feedbackWhen(f))}</span>
            </div>
            <span class="pill ${statusClass(f.status)} fb-status-pill">${esc(statusLabel(f.status))}</span>
          </div>
          <div class="fb-context">${ic(f.mode === 'homeschool' ? 'sun' : 'list', 12, 2.2)} ${esc(f.context)}</div>
          <div class="fb-player">
            <button type="button" class="fb-play" data-phone-action="play-feedback" data-id="${f.id}" aria-label="Play feedback from ${esc(personName(f.speaker))}">${ic('play', 15)}</button>
            <div class="fb-wave-mini" data-phone-action="play-feedback" data-id="${f.id}" aria-hidden="true">${waveBarsHtml()}</div>
            <span class="fb-dur tnum" data-fb-dur="${f.id}">${fmtElapsed(f.duration)}</span>
          </div>
          <p class="fb-transcript">“${esc(f.transcript)}”</p>
          <div class="fb-transcript-meta">${ic('lock', 11, 2.2)} ${esc(f.meta || 'On-device transcript')}</div>
          <div class="fb-card-actions">
            <button type="button" class="btn btn-soft btn-small" data-phone-action="copy-transcript" data-id="${f.id}">${ic('copy', 13, 2.2)} <span>Copy transcript</span></button>
            <span class="spacer"></span>
            <button type="button" class="icon-btn" data-phone-action="delete-feedback" data-id="${f.id}" aria-label="Delete feedback" title="Delete feedback">${ic('trash', 15)}</button>
          </div>
          <div class="fb-status-seg" role="group" aria-label="Feedback status">
            ${['new', 'planned', 'done', 'dismissed'].map((s) => `<button type="button" class="${f.status === s ? 'active' : ''}" data-phone-action="set-feedback-status" data-id="${f.id}" data-status="${s}">${statusLabel(s)}</button>`).join('')}
          </div>
        </article>`;
    }).join('');
    return `
      <header class="p-header">
        <div class="p-title-wrap">
          <div class="p-kicker">From the iPad &amp; parent app</div>
          <h1 class="p-title">Feedback</h1>
          <p class="p-sub">Admin and Parent can both give feedback, read, play, and triage these. Only Admin gets new-feedback pings and the unread badge.</p>
        </div>
      </header>
      ${items.length ? cards : `<div class="chore-empty"><strong>No feedback yet.</strong> Tap the Feedback button on the iPad or in this app and press and hold to record.</div>`}
      <p class="shift-note" style="margin: 12px 4px 0;">Copy transcript puts the text on your clipboard so you can paste it into any note or message.</p>`;
  }

  /* ---------- Phone — More ---------- */

  function activityWhen(a) {
    const day = a.day === 'today' ? 'Today' : a.day === 'yesterday' ? 'Yesterday' : 'Monday';
    return `${day} · ${fmtTime(a.time)}`;
  }
  function sortedActivity() {
    return state.activity.slice().map((a, i) => ({ ...a, _i: i, _seq: a.seq || a._seq || (i + 1) })).sort((a, b) => {
      const dr = (DAY_LABEL_RANK[b.day] || 0) - (DAY_LABEL_RANK[a.day] || 0);
      if (dr) return dr;
      if (b.time !== a.time) return b.time - a.time;
      return (b._seq || 0) - (a._seq || 0);
    });
  }
  function actorAvatarId(actor) {
    const a = String(actor || '').toLowerCase();
    if (a === 'locke') return 'locke';
    if (a === 'ed') return 'ed';
    if (a === 'mom') return 'mom';
    if (a === 'dad') return 'dad';
    if (a === 'parent') return 'parent';
    return 'family';
  }

  function renderPhoneMore() {
    const items = sortedActivity();
    const rows = items.slice(0, 14).map((a) => {
      const canUndo = a.undoId && !a.undone && timingUndo.some((t) => t.id === a.undoId && !t.undone && t.undoable);
      const canUndoFeedback = a.feedbackUndoId && !a.undone && deletedFeedback.some((r) => r.id === a.feedbackUndoId);
      const undoBtn = canUndo
        ? `<button type="button" class="activity-undo" data-phone-action="activity-undo" data-undo-id="${a.undoId}">Undo</button>`
        : canUndoFeedback
          ? `<button type="button" class="activity-undo" data-phone-action="undo-delete-feedback" data-feedback-id="${a.feedbackUndoId}">Undo</button>`
          : '';
      return `
        <div class="activity-item ${a.undone ? 'is-undone' : ''}">
          ${avatar(actorAvatarId(a.actor), 26)}
          <div class="activity-body">
            <div class="activity-text"><strong>${esc(a.actor)}</strong> ${esc(a.text)}</div>
            <div class="activity-when">${esc(activityWhen(a))}${a.undone ? ' · undone' : ''}</div>
          </div>
          ${undoBtn}
        </div>`;
    }).join('');
    return `
      <header class="p-header">
        <div class="p-title-wrap">
          <div class="p-kicker">Settings & demo details</div>
          <h1 class="p-title">More</h1>
          <p class="p-sub">A private tool for Admin and Parent. Pushes keep you posted without turning chores into noise.</p>
        </div>
      </header>

      <div class="p-card">
        <div class="p-card-title">${ic('bell', 14)} Notifications</div>
        <div class="more-row"><span class="more-icon" style="background:var(--ed-soft);color:var(--ed-ink)">${ic('play', 13)}</span><div class="more-copy"><strong>Event starts · Admin &amp; Parent</strong><span>When any block or shared event begins, so you can nudge the kids to start.</span></div></div>
        <div class="more-row"><span class="more-icon" style="background:var(--green-soft);color:var(--green-2)">${ic('check', 14, 2.6)}</span><div class="more-copy"><strong>Event completions · Admin &amp; Parent</strong><span>Every lane block or shared event marked done on the iPad.</span></div></div>
        <div class="more-row"><span class="more-icon" style="background:var(--amber-soft);color:#81510f">${ic('undo', 13)}</span><div class="more-copy"><strong>Timing changes (↑/↓) · Admin &amp; Parent</strong><span>Any gap close, push-later, or shared-event shift, with Undo right on the alert.</span></div></div>
        <div class="more-row"><span class="more-icon" style="background:var(--peach-soft);color:#8a4a25">${ic('mic', 13)}</span><div class="more-copy"><strong>Verbal feedback · Admin only</strong><span>Admin gets new-feedback pings and the Inbox unread badge. Parent can give feedback and read or triage the Inbox too.</span></div></div>
        <div class="more-row"><span class="more-icon" style="background:rgba(30,42,37,.06);color:var(--muted)">${ic('list', 13)}</span><div class="more-copy"><strong>Chores & todos · off</strong><span>No notifications for claims, completions, or clearing.</span></div></div>
      </div>

      <div class="p-card">
        <div class="p-card-title">${ic('clock', 14)} Activity · last 30 days</div>
        <div class="activity-list">${rows || `<div class="preview-empty">No activity yet.</div>`}</div>
        <p class="shift-note" style="margin-top:8px;">Timing changes from today can be undone here. Kids can undo anything made on the iPad today from the iPad’s Undo history; chores stay undoable until a parent clears them.</p>
      </div>

      <div class="p-card">
        <div class="p-card-title">${ic('info', 14)} About this mockup</div>
        <p class="about-copy"><strong>Day Board</strong> is a clickable HTML prototype for family feedback — not the real apps yet. Both devices share state in this tab and everything resets when you refresh. Microphone audio is real when your browser allows it; transcripts are simulated here and clearly labeled, because the real app will use on-device Speech. Sample family: Locke, Ed, Mom, and Dad. The phone shows the Admin view (Dad); the native iPhone app chooses Admin or Parent mode at build time.</p>
        <div class="more-actions">
          <button type="button" class="btn btn-ghost" data-phone-action="open-guide">${ic('sparkles', 14)} Try this guide</button>
          <button type="button" class="btn btn-ghost" data-phone-action="reset-demo">${ic('rotate', 14)} Reset demo</button>
        </div>
      </div>`;
  }

  /* ---------- Feedback playback ---------- */

  function stopFeedbackPlayback(rerenderUI = true) {
    if (playingFeedback) {
      if (playingFeedback.interval) clearInterval(playingFeedback.interval);
      if (playingFeedback.audio) {
        try { playingFeedback.audio.pause(); } catch (_) { /* ignore */ }
      }
    }
    const prevId = playingFeedback ? playingFeedback.id : null;
    playingFeedback = null;
    if (prevId && rerenderUI) updateFeedbackPlayerUI(prevId);
  }

  function toggleFeedbackPlay(id) {
    if (playingFeedback && playingFeedback.id === id) {
      stopFeedbackPlayback(true);
      return;
    }
    stopFeedbackPlayback(true);
    const f = state.feedback.find((x) => x.id === id);
    if (!f) return;
    const card = document.querySelector(`.fb-inbox-card[data-feedback-id="${id}"]`);
    const url = f.audioKey ? audioMap.get(f.audioKey) : null;
    const player = { id, current: 0, duration: f.duration || 1, audio: null, interval: null };
    playingFeedback = player;
    if (url) {
      const audio = new Audio(url);
      player.audio = audio;
      player.duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : f.duration;
      audio.addEventListener('loadedmetadata', () => {
        if (playingFeedback === player && Number.isFinite(audio.duration) && audio.duration > 0) {
          player.duration = audio.duration;
          updateFeedbackPlayerUI(id);
        }
      });
      audio.addEventListener('timeupdate', () => {
        if (playingFeedback !== player) return;
        player.current = audio.currentTime;
        updateFeedbackPlayerUI(id);
      });
      audio.addEventListener('ended', () => {
        if (playingFeedback === player) { playingFeedback = null; player.current = 0; updateFeedbackPlayerUI(id); }
      });
      audio.play().catch(() => {
        if (playingFeedback === player) { playingFeedback = null; updateFeedbackPlayerUI(id); }
      });
    } else {
      player.interval = setInterval(() => {
        if (playingFeedback !== player) return;
        player.current += 0.1;
        if (player.current >= player.duration) {
          clearInterval(player.interval);
          playingFeedback = null;
          updateFeedbackPlayerUI(id);
          return;
        }
        updateFeedbackPlayerUI(id);
      }, 100);
    }
    updateFeedbackPlayerUI(id);
    if (card) card.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  function updateFeedbackPlayerUI(id) {
    const card = document.querySelector(`.fb-inbox-card[data-feedback-id="${id}"]`);
    if (!card) return;
    const playBtn = card.querySelector('.fb-play');
    const bars = Array.from(card.querySelectorAll('.fb-wave-mini span'));
    const durEl = card.querySelector(`[data-fb-dur="${id}"]`);
    const active = playingFeedback && playingFeedback.id === id;
    const current = active ? playingFeedback.current : 0;
    const duration = active ? playingFeedback.duration : (state.feedback.find((f) => f.id === id)?.duration || 1);
    if (playBtn) playBtn.innerHTML = active ? ic('pause', 15) : ic('play', 15);
    if (playBtn) playBtn.setAttribute('aria-label', active ? 'Pause feedback' : 'Play feedback');
    const frac = duration > 0 ? Math.min(1, current / duration) : 0;
    bars.forEach((b, i) => b.classList.toggle('played', (i + 0.5) / bars.length <= frac || (!active && false)));
    if (durEl) durEl.textContent = active ? `${fmtElapsed(current)} / ${fmtElapsed(duration)}` : fmtElapsed(duration);
  }

  /* ---------- Phone overlays ---------- */

  function findFreeSlot(blocks, lane, duration, from, template) {
    const startFloor = template ? E.DAY_START : Math.max(ceil5(state.simNow), E.DAY_START);
    const maxStart = 20 * 60;
    const shared = E.getShared(blocks);
    for (let s = startFloor; s + duration <= maxStart; s += 5) {
      const end = s + duration;
      let ok = true;
      if (lane === 'shared') {
        for (const b of blocks) {
          if (b.lane === 'shared' && b.start < end && s < b.start + b.duration) { ok = false; break; }
        }
      } else {
        for (const b of blocks) {
          if (b.lane === lane && b.start < end && s < b.start + b.duration) { ok = false; break; }
          if (b.lane === 'shared' && b.start < end && s < b.start + b.duration) { ok = false; break; }
        }
      }
      if (ok) return s;
    }
    return startFloor;
  }

  function recurrenceFromDraft(d) {
    if (!d.recurrenceEnabled) return null;
    if (d.recurrenceType === 'weekly') return { type: 'weekly', interval: 1 };
    if (d.recurrenceType === 'everyN') {
      return { type: 'weekly', interval: Math.max(2, Math.min(12, Math.round(Number(d.recurrenceInterval) || 2))) };
    }
    return { type: 'nth', ordinals: (d.recurrenceOrdinals || []).slice().sort((a, b) => a - b) };
  }

  function recurrenceDraftFrom(def, dateIso) {
    const r = def && def.recurrence;
    const fallbackOrd = E.weekdayOrdinal(dateIso);
    if (!r) {
      return { recurrenceEnabled: false, recurrenceType: 'weekly', recurrenceInterval: 2, recurrenceOrdinals: [fallbackOrd] };
    }
    if (r.type === 'nth') {
      return {
        recurrenceEnabled: true, recurrenceType: 'nth', recurrenceInterval: 2,
        recurrenceOrdinals: (r.ordinals && r.ordinals.length ? r.ordinals : [fallbackOrd]).slice()
      };
    }
    const interval = r.interval || 1;
    return {
      recurrenceEnabled: true, recurrenceType: interval > 1 ? 'everyN' : 'weekly',
      recurrenceInterval: Math.max(2, interval), recurrenceOrdinals: [fallbackOrd]
    };
  }

  function openBlockEditor(scope, id) {
    const blocks = editorScopeBlocks(scope);
    const b = blocks.find((x) => x.id === id);
    if (!b) return;
    if (scope === 'day' && b.readOnly) {
      showPhoneToast('Daily event from Weekdays — edit it in the Weekdays tab');
      return;
    }
    const dateIso = scope === 'day' ? state.templateDate : state.todayDate;
    phoneModal = {
      type: 'blockEdit', scope, id,
      draft: Object.assign({
        title: b.title, lane: b.lane, start: b.start, duration: b.duration,
        pinned: !!b.pinned, alsoRecurring: false, wasDone: b.status === 'done'
      }, recurrenceDraftFrom(b, dateIso))
    };
    renderPhoneOverlay();
  }

  function openAddBlock(scope) {
    const blocks = editorScopeBlocks(scope);
    const lane = 'locke';
    const start = findFreeSlot(blocks, lane, 30, 0, scope !== 'today');
    const dateIso = scope === 'day' ? state.templateDate : state.todayDate;
    phoneModal = {
      type: 'blockAdd', scope,
      draft: Object.assign({
        id: uid('b'), title: '', lane, start, duration: 30, pinned: false, alsoRecurring: false
      }, recurrenceDraftFrom(null, dateIso))
    };
    renderPhoneOverlay();
  }

  function editorInput(scope) {
    const d = phoneModal.draft;
    const input = { title: d.title, lane: d.lane, start: d.start, duration: d.duration, pinned: !!d.pinned, id: d.id };
    if (scope === 'day') input.recurrence = recurrenceFromDraft(d);
    return input;
  }

  function computeEditorPreview() {
    if (!phoneModal || (phoneModal.type !== 'blockEdit' && phoneModal.type !== 'blockAdd')) return null;
    const { scope, draft, type } = phoneModal;
    if (scope === 'day') {
      const dateIso = state.templateDate;
      if (type === 'blockEdit') {
        return E.updateDayEvent(state.weekdaysBlocks, state.dayEvents, dateIso, phoneModal.id, {
          title: draft.title, pinned: !!draft.pinned, recurrence: recurrenceFromDraft(draft)
        });
      }
      return E.addDayEvent(state.weekdaysBlocks, state.dayEvents, {
        id: draft.id, date: dateIso, title: draft.title, lane: draft.lane, start: draft.start,
        duration: draft.duration, pinned: !!draft.pinned, recurrence: recurrenceFromDraft(draft)
      });
    }
    const opt = scope === 'today' ? { simNow: state.simNow } : { template: true };
    const blocks = editorScopeBlocks(scope);
    if (type === 'blockEdit') {
      const raw = blocks.find((b) => b.id === phoneModal.id);
      if (raw && raw.status === 'done') return { ok: true, blocks, changes: [], done: true };
      return E.applyEdit(blocks, phoneModal.id, editorInput(scope), opt);
    }
    return E.applyAdd(blocks, editorInput(scope), opt);
  }

  function editorCanApply(preview, isAdd) {
    if (!preview || !preview.ok) return false;
    if (isAdd) return true;
    return !!preview.changed || !!(preview.changes && preview.changes.length);
  }

  function editorPreviewHtml(preview, isAdd) {
    if (!preview) return '';
    if (!preview.ok) return `<div class="preview-box error">${ic('alert', 13)} ${esc(preview.error)}</div>`;
    if (preview.done) return '';
    const changes = preview.changes || [];
    let html = `<div class="preview-head">${ic('sparkles', 13)} Live preview <span class="spacer"></span><span class="muted" style="font-weight:600;text-transform:none;letter-spacing:0">${changes.length} change${changes.length === 1 ? '' : 's'}</span></div>`;
    if (!changes.length) {
      html += `<div class="preview-empty">${preview.changed ? 'Saved — no block positions change on this date.' : 'Make a change to see what moves. Nothing else shifts by surprise.'}</div>`;
    } else {
      html += previewListHtml(changes, { max: 7 });
    }
    if (preview.limited) html += `<div class="preview-note">Limited by the next fixed block or shared event so the schedule stays valid.</div>`;
    return html;
  }

  function renderPhoneOverlay() {
    const overlay = document.getElementById('phoneOverlay');
    if (!overlay) return;
    if (!phoneModal) {
      overlay.classList.remove('show');
      overlay.innerHTML = '';
      return;
    }
    overlay.classList.add('show');
    const m = phoneModal;

    if (m.type === 'blockEdit' || m.type === 'blockAdd') {
      const scope = m.scope;
      const isAdd = m.type === 'blockAdd';
      const isToday = scope === 'today';
      const isWeekdays = scope === 'weekdays';
      const isDay = scope === 'day';
      const blocks = editorScopeBlocks(scope);
      const raw = isAdd ? null : blocks.find((b) => b.id === m.id);
      const draft = m.draft;
      const done = !!(raw && raw.status === 'done');
      const preview = computeEditorPreview();
      const minStart = isToday ? ceil5(state.simNow) : 6 * 60;
      const maxStart = 21 * 60;
      const laneOptions = [['locke', 'Locke'], ['ed', 'Ed'], ['shared', 'Everyone']];
      const todayName = todayDayName();
      const dayName = isDay ? E.dayLabelForDate(state.templateDate) : todayName;
      const dateText = isDay ? E.dateLabel(state.templateDate) : DEMO_DATE;
      const recurRule = recurrenceFromDraft(draft);
      const recurText = isDay ? E.recurrenceDescription(recurRule, state.templateDate) : '';
      let scopeLabel;
      let applyDest;
      let subText;
      let alsoLabel = '';
      let alsoDesc = '';
      if (isToday) {
        const isWeekdayToday = E.isWeekdayDate(state.todayDate);
        if (isAdd) {
          alsoLabel = isWeekdayToday ? 'Also add to Weekdays' : `Also repeat every ${todayName}`;
          alsoDesc = isWeekdayToday
            ? 'Adds this block to the recurring Weekdays plan (Mon–Fri).'
            : `Also saves it as a weekly ${todayName} event.`;
        } else if (raw && raw.origin === 'weekdays') {
          alsoLabel = 'Also update Weekdays';
          alsoDesc = 'Applies this same change to every weekday.';
        } else {
          alsoLabel = `Also update ${todayName}`;
          alsoDesc = `Applies this same change to this ${todayName} event — Weekdays is not changed.`;
        }
        applyDest = 'today';
        scopeLabel = 'today';
        const sourceText = isAdd
          ? (isWeekdayToday ? 'Weekdays' : `${todayName} events`)
          : (raw && raw.origin === 'weekdays' ? 'Weekdays' : `${todayName} events`);
        subText = `Changes stay on today${draft.alsoRecurring ? ` and also update ${sourceText}` : ` unless you tick “${alsoLabel}”`}.`;
      } else if (isWeekdays) {
        applyDest = 'Weekdays';
        scopeLabel = 'the Weekdays plan';
        subText = 'Repeats every weekday (Mon–Fri). Editing here never changes today’s plan.';
      } else {
        applyDest = `${dayName} plan`;
        scopeLabel = `the ${dayName} plan`;
        subText = `${dateText}${state.templateDate === state.todayDate ? ' (today’s date; edits here never change today’s plan)' : ''} · ${draft.recurrenceEnabled ? `recurring: ${recurText}` : 'one-off on this date'}.`;
      }

      let body = '';
      if (done) {
        body = `
          <div class="preview-box" style="background:var(--green-soft);border-color:rgba(38,90,73,.18);color:var(--green-2)">
            ${ic('check', 14, 2.6)} <strong>${esc(raw.title)} is completed.</strong> Completed blocks are frozen history. Reopen it first if you need to retime or skip it.
          </div>
          <div class="sheet-footer">
            <button type="button" class="btn btn-primary" data-overlay-action="editor-reopen" data-scope="${scope}" data-id="${raw.id}">Reopen block</button>
          </div>`;
      } else {
        body = `
          <div class="field">
            <label for="edTitle">Block name</label>
            <input id="edTitle" class="text-input" type="text" maxlength="40" placeholder="e.g. Math, Piano, Star Wars" value="${esc(draft.title)}" autocomplete="off" data-editor-title="1">
          </div>
          ${isAdd ? `
          <div class="field">
            <span class="field-label">Who is it for?</span>
            <div class="seg" role="group" aria-label="Lane">
              ${laneOptions.map(([val, label]) => `<button type="button" class="${draft.lane === val ? 'active' : ''}" data-overlay-action="editor-lane" data-lane="${val}">${label}</button>`).join('')}
            </div>
          </div>` : ''}
          ${isAdd ? `
          <div class="field">
            <span class="field-label">Starts</span>
            <div class="stepper-row">
              <button type="button" class="step-btn" data-overlay-action="editor-step" data-field="start" data-delta="-5" ${draft.start - 5 < minStart ? 'disabled' : ''} aria-label="5 minutes earlier">−</button>
              <div class="stepper-value">${fmtTime(draft.start)}</div>
              <button type="button" class="step-btn" data-overlay-action="editor-step" data-field="start" data-delta="5" ${draft.start + 5 > maxStart ? 'disabled' : ''} aria-label="5 minutes later">+</button>
            </div>
            <div class="stepper-note">Ends ${fmtTime(draft.start + draft.duration)}</div>
          </div>
          <div class="field">
            <span class="field-label">Duration</span>
            <div class="stepper-row">
              <button type="button" class="step-btn" data-overlay-action="editor-step" data-field="duration" data-delta="-5" ${draft.duration <= 5 ? 'disabled' : ''} aria-label="5 minutes shorter">−</button>
              <div class="stepper-value">${fmtDur(draft.duration)}</div>
              <button type="button" class="step-btn" data-overlay-action="editor-step" data-field="duration" data-delta="5" ${draft.duration >= 240 ? 'disabled' : ''} aria-label="5 minutes longer">+</button>
            </div>
          </div>` : `
          <div class="preview-box" style="margin-top:11px;">
            <div class="shift-preview-title" style="margin-bottom:3px;">${ic('hand', 13)} Timing is on the timeline</div>
            <div class="preview-empty">${raw && raw.pinned
              ? 'This event is fixed. Turn off Fixed time below to make it movable on the timeline.'
              : (raw && ptActive(raw, scope)
                ? 'In progress — drag the bottom edge of this event on the timeline to change how long it runs.'
                : 'Hold this event and drag it on the timeline to move it. Drag its bottom edge to resize in 15-min steps.')}</div>
          </div>`}
          <div class="field">
            <label class="toggle-row">
              <input type="checkbox" data-editor-check="pinned" ${draft.pinned ? 'checked' : ''}>
              <span class="toggle-pill"></span>
              <span class="toggle-copy"><strong>Fixed time</strong><span>Stays at this clock time when schedules shift. Other blocks jump around it.</span></span>
            </label>
          </div>
          ${isDay ? `
          <div class="field">
            <label class="toggle-row">
              <input type="checkbox" data-editor-check="recurrenceEnabled" ${draft.recurrenceEnabled ? 'checked' : ''}>
              <span class="toggle-pill"></span>
              <span class="toggle-copy"><strong>Recurring</strong><span>${draft.recurrenceEnabled ? `${esc(recurText)}` : `Off — happens once on ${esc(E.shortDateLabel(state.templateDate))}`}</span></span>
            </label>
          </div>
          ${draft.recurrenceEnabled ? `
          <div class="field recur-field">
            <span class="field-label">Repeat pattern</span>
            <div class="seg compact recur-type-seg" role="group" aria-label="Recurrence pattern">
              <button type="button" class="${draft.recurrenceType === 'weekly' ? 'active' : ''}" data-overlay-action="editor-recur-type" data-type="weekly">Weekly</button>
              <button type="button" class="${draft.recurrenceType === 'everyN' ? 'active' : ''}" data-overlay-action="editor-recur-type" data-type="everyN">Every N weeks</button>
              <button type="button" class="${draft.recurrenceType === 'nth' ? 'active' : ''}" data-overlay-action="editor-recur-type" data-type="nth">Nth weekday</button>
            </div>
            ${draft.recurrenceType === 'everyN' ? `
            <div class="stepper-row" style="margin-top:8px">
              <button type="button" class="step-btn" data-overlay-action="editor-recur-interval" data-delta="-1" ${draft.recurrenceInterval <= 2 ? 'disabled' : ''} aria-label="One week fewer">−</button>
              <div class="stepper-value">Every ${draft.recurrenceInterval} weeks</div>
              <button type="button" class="step-btn" data-overlay-action="editor-recur-interval" data-delta="1" ${draft.recurrenceInterval >= 12 ? 'disabled' : ''} aria-label="One week more">+</button>
            </div>
            <div class="stepper-note">Repeats every ${draft.recurrenceInterval} weeks on ${esc(dayName)}.</div>` : ''}
            ${draft.recurrenceType === 'nth' ? `
            <div class="ord-chips" style="margin-top:8px">
              ${[1, 2, 3, 4, 5].map((n) => {
                const on = (draft.recurrenceOrdinals || []).includes(n);
                return `<button type="button" class="ord-chip ${on ? 'active' : ''}" data-overlay-action="editor-recur-ordinal" data-n="${n}" aria-pressed="${on}">${E.ordinalWord(n)}</button>`;
              }).join('')}
            </div>
            <div class="stepper-note">${esc(recurText || 'Pick at least one weekday occurrence')}</div>` : ''}
          </div>` : ''}` : ''}
          ${isToday ? `
          <div class="field">
            <label class="toggle-row">
              <input type="checkbox" data-editor-check="alsoRecurring" ${draft.alsoRecurring ? 'checked' : ''}>
              <span class="toggle-pill"></span>
              <span class="toggle-copy"><strong>${esc(alsoLabel)}</strong><span>${esc(alsoDesc)}</span></span>
            </label>
          </div>` : ''}
          <div class="preview-box" id="editorPreviewWrap">${editorPreviewHtml(preview, isAdd)}</div>
          <div class="sheet-footer">
            <button type="button" class="btn btn-ghost btn-secondary" data-overlay-action="close">Cancel</button>
            <button type="button" class="btn btn-primary" id="editorApplyBtn" data-overlay-action="editor-apply" ${!editorCanApply(preview, isAdd) ? 'disabled' : ''}>${isAdd ? 'Add' : 'Apply'} to ${esc(applyDest)}</button>
          </div>
          ${!isAdd ? `
          <details class="skip-details">
            <summary>${ic('chevronRight', 13)} Skip this block…</summary>
            <div class="skip-options">
              <button type="button" class="btn btn-ghost" data-overlay-action="editor-skip" data-keep-gap="0">Skip & close gap</button>
              <button type="button" class="btn btn-ghost" data-overlay-action="editor-skip" data-keep-gap="1">Skip & leave gap</button>
            </div>
            <p class="stepper-note">Skipping removes the block${isAdd ? '' : ` from ${scopeLabel}`}.${isDay ? ' Removing a recurring event removes that series from its day plan.' : ''} Close gap pulls the following segment up to the next pin/shared event (shared events need their own ↑); leave gap keeps every clock time as it was.</p>
          </details>` : ''}`;
      }

      overlay.innerHTML = `
        <div class="overlay-backdrop bottom" data-overlay-dismiss="1">
          <div class="sheet" role="dialog" aria-modal="true" aria-label="${isAdd ? 'Add block' : 'Edit block'}">
            <div class="sheet-handle"></div>
            <div class="sheet-head">
              <div style="flex:1;min-width:0">
                <h2>${done ? `“${esc(raw.title)}” is done` : isAdd ? 'Add a block' : `Edit “${esc(raw ? raw.title : draft.title)}”`}</h2>
                <p class="modal-sub">${subText}</p>
              </div>
              <button type="button" class="icon-btn" data-overlay-action="close" aria-label="Close">${ic('x', 16)}</button>
            </div>
            ${body}
          </div>
        </div>`;
      return;
    }

    if (m.type === 'feedback-record') {
      const p = E.PEOPLE[m.speaker] || E.PEOPLE[PHONE_PARENT_SPEAKER];
      const modeLabel = contextLabel(state.ipadMode);
      overlay.innerHTML = `
        <div class="overlay-backdrop bottom">
          <div class="sheet fb-phone-sheet" role="dialog" aria-modal="true" aria-label="Hold to record feedback">
            <div class="sheet-handle"></div>
            <div class="sheet-head">
              <div style="flex:1;min-width:0">
                <span class="fb-phone-eyebrow">${esc(modeLabel)} · ${esc(PHONE_ROLE_LABEL)} view · verbal feedback</span>
                <h2>Hold to record</h2>
              </div>
              <button type="button" class="icon-btn" data-overlay-action="close" aria-label="Cancel recording">${ic('x', 16)}</button>
            </div>
            <div class="fb-record-wrap">
              <div class="fb-record-who">${avatar(m.speaker, 28)}<span>${esc(p.name)}</span></div>
              <button type="button" class="fb-hold" id="fbHoldBtn" aria-label="Press and hold to record feedback">
                ${ic('mic', 36, 2)}<span id="fbHoldLabel">Hold</span>
              </button>
              <div class="fb-wave" id="fbWave" aria-hidden="true">
                ${Array.from({ length: 17 }).map((_, i) => `<span style="animation-delay:${(i % 7) * 0.09}s"></span>`).join('')}
              </div>
              <div class="fb-timer tnum" id="fbTimer">0:00</div>
              <p class="fb-hint" id="fbHint"><strong>Press and hold</strong> to record. Release to send. Slide off the button to cancel.</p>
              <p class="fb-max">Up to 60 seconds · goes to the shared Inbox · no background listening</p>
            </div>
          </div>
        </div>`;
      attachHoldRecorder(m.speaker, 'phone');
      return;
    }

    if (m.type === 'feedback-saving') {
      const p = E.PEOPLE[m.speaker] || E.PEOPLE[PHONE_PARENT_SPEAKER];
      overlay.innerHTML = `
        <div class="overlay-backdrop bottom">
          <div class="sheet fb-phone-sheet" role="dialog" aria-modal="true" aria-label="Saving feedback">
            <div class="sheet-handle"></div>
            <div class="fb-saving">
              <div class="spinner"></div>
              <strong>Saved. Transcribing on phone…</strong>
              <p class="modal-sub">${avatar(m.speaker, 20)} ${esc(p.name)} · ${fmtElapsed(m.durationSec || 1)} · stays private to your family</p>
            </div>
          </div>
        </div>`;
      return;
    }

    if (m.type === 'choreForm') {
      const isEdit = !!m.id;
      const d = m.draft;
      overlay.innerHTML = `
        <div class="overlay-backdrop bottom" data-overlay-dismiss="1">
          <div class="sheet" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Edit chore' : 'Add chore'}">
            <div class="sheet-handle"></div>
            <div class="sheet-head">
              <div style="flex:1;min-width:0"><h2>${isEdit ? 'Edit chore' : 'Add a chore'}</h2><p class="modal-sub">It goes on the rolling list. Choose “Anyone” to let kids Take it, or assign it to one person.</p></div>
              <button type="button" class="icon-btn" data-overlay-action="close" aria-label="Close">${ic('x', 16)}</button>
            </div>
            <div class="field">
              <label for="choreTitle">Chore</label>
              <input id="choreTitle" class="text-input" type="text" maxlength="60" placeholder="e.g. Empty the dishwasher" value="${esc(d.assignee === undefined ? '' : d.title || '')}" autocomplete="off" data-chore-title="1">
            </div>
            <div class="field">
              <span class="field-label">Who is it for?</span>
              <div class="seg" role="group" aria-label="Chore assignment">
                ${[['anyone', 'Anyone'], ['locke', 'Locke'], ['ed', 'Ed']].map(([v, l]) => `<button type="button" class="${d.assignee === v ? 'active' : ''}" data-overlay-action="chore-assignee" data-assignee="${v}">${l}</button>`).join('')}
              </div>
              <div class="stepper-note">Anyone = shared pool. Kids can Take it; their name shows on the card. Assigned chores are for that kid only.</div>
            </div>
            <div class="sheet-footer">
              <button type="button" class="btn btn-ghost btn-secondary" data-overlay-action="close">Cancel</button>
              <button type="button" class="btn btn-primary" data-overlay-action="chore-save">${isEdit ? 'Save chore' : 'Add chore'}</button>
            </div>
            ${isEdit ? `<div style="margin-top:10px;text-align:center"><button type="button" class="btn btn-danger-soft btn-small" data-overlay-action="chore-remove">${ic('trash', 13)} Remove this chore</button></div>` : ''}
          </div>
        </div>`;
      return;
    }

    if (m.type === 'confirm') {
      overlay.innerHTML = `
        <div class="overlay-backdrop bottom" data-overlay-dismiss="1">
          <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(m.title)}">
            <div class="sheet-handle"></div>
            <div class="sheet-head">
              <div style="flex:1;min-width:0"><h2>${esc(m.title)}</h2><p class="modal-sub">${esc(m.body)}</p></div>
              <button type="button" class="icon-btn" data-overlay-action="close" aria-label="Close">${ic('x', 16)}</button>
            </div>
            <div class="sheet-footer">
              <button type="button" class="btn btn-ghost btn-secondary" data-overlay-action="close">Cancel</button>
              <button type="button" class="btn ${m.danger ? 'btn-danger-soft' : 'btn-primary'}" data-overlay-action="confirm-yes">${esc(m.confirmLabel || 'Confirm')}</button>
            </div>
          </div>
        </div>`;
      return;
    }

    if (m.type === 'copyFallback') {
      overlay.innerHTML = `
        <div class="overlay-backdrop bottom" data-overlay-dismiss="1">
          <div class="sheet" role="dialog" aria-modal="true" aria-label="Copy transcript">
            <div class="sheet-handle"></div>
            <div class="sheet-head">
              <div style="flex:1;min-width:0"><h2>Copy transcript</h2><p class="modal-sub">This browser blocked clipboard access, so the text is selected below. Press ⌘C or Ctrl+C to copy, or long-press and choose Copy.</p></div>
              <button type="button" class="icon-btn" data-overlay-action="close" aria-label="Close">${ic('x', 16)}</button>
            </div>
            <textarea id="copyFallbackText" class="copy-fallback-text" readonly rows="5">${esc(m.text)}</textarea>
            <div class="sheet-footer">
              <button type="button" class="btn btn-primary btn-block" data-overlay-action="close">Done</button>
            </div>
          </div>
        </div>`;
      setTimeout(() => {
        const ta = document.getElementById('copyFallbackText');
        if (ta) { ta.focus(); ta.select(); try { ta.setSelectionRange(0, ta.value.length); } catch (_) { /* ignore */ } }
      }, 40);
    }
  }

  function closePhoneOverlay() {
    if (fbRuntime && fbRuntime.recording) return;
    phoneModal = null;
    renderPhoneOverlay();
  }

  function syncEditorTitle() {
    const input = document.getElementById('edTitle');
    if (input && phoneModal && phoneModal.draft) phoneModal.draft.title = input.value;
  }
  function syncChoreTitle() {
    const input = document.getElementById('choreTitle');
    if (input && phoneModal && phoneModal.draft) phoneModal.draft.title = input.value;
  }

  function updateEditorPreviewOnly() {
    if (!phoneModal || (phoneModal.type !== 'blockEdit' && phoneModal.type !== 'blockAdd')) return;
    const wrap = document.getElementById('editorPreviewWrap');
    const applyBtn = document.getElementById('editorApplyBtn');
    if (!wrap) return;
    const preview = computeEditorPreview();
    const isAdd = phoneModal.type === 'blockAdd';
    wrap.innerHTML = editorPreviewHtml(preview, isAdd);
    if (applyBtn) applyBtn.disabled = !editorCanApply(preview, isAdd);
  }

  /* ---------------------------------------------------------------------- */
  /* Phone overlay apply actions                                             */
  /* ---------------------------------------------------------------------- */

  function applyEditor() {
    syncEditorTitle();
    const m = phoneModal;
    if (!m) return;
    const { scope, draft, type } = m;
    const isAdd = type === 'blockAdd';
    if (!draft.title || !String(draft.title).trim()) { showPhoneToast('Give the block a name first'); return; }
    const blocks = editorScopeBlocks(scope);
    const input = editorInput(scope);
    let res;
    if (scope === 'day') {
      res = computeEditorPreview();
    } else {
      const opt = scope === 'today' ? { simNow: state.simNow } : { template: true };
      res = isAdd ? E.applyAdd(blocks, input, opt) : E.applyEdit(blocks, m.id, input, opt);
    }
    if (!res || !res.ok) { showPhoneToast((res && res.error) || 'Could not apply that'); return; }

    const todayName = todayDayName();
    const wasCaption = isAdd ? input.title.trim() : (blocks.find((b) => b.id === m.id)?.title || draft.title);
    if (scope === 'today') {
      const before = clone(state.todayBlocks);
      state.todayBlocks = res.blocks;
      let note = '';
      let sourceOk = true;
      if (draft.alsoRecurring) {
        const rawBefore = isAdd ? null : before.find((b) => b.id === m.id);
        if (isAdd) {
          if (E.isWeekdayDate(state.todayDate)) {
            const tr = E.applyAdd(state.weekdaysBlocks, input, { template: true });
            if (tr && tr.ok) { state.weekdaysBlocks = tr.blocks; note = ' · Weekdays updated'; }
            else { sourceOk = false; note = ` · Weekdays not updated: ${(tr && tr.error) || 'conflict'}`; }
          } else {
            const tr = E.addDayEvent(state.weekdaysBlocks, state.dayEvents, {
              date: state.todayDate, title: input.title, lane: input.lane, start: input.start,
              duration: input.duration, pinned: input.pinned, recurrence: { type: 'weekly', interval: 1 }
            });
            if (tr && tr.ok) { state.dayEvents = tr.dayEvents; note = ` · repeats every ${todayName}`; }
            else { sourceOk = false; note = ` · recurrence not saved: ${(tr && tr.error) || 'conflict'}`; }
          }
        } else if (rawBefore && rawBefore.origin === 'weekdays') {
          const tr = E.applyDeltasToTemplate(state.weekdaysBlocks, before, res.blocks, []);
          if (tr && tr.ok) { state.weekdaysBlocks = tr.blocks; note = ' · Weekdays updated'; }
          else { sourceOk = false; note = ` · Weekdays not updated: ${(tr && tr.error) || 'conflict'}`; }
        } else {
          const tr = E.applyDeltasToDayEvents(state.weekdaysBlocks, state.dayEvents, state.todayDate, before, res.blocks, []);
          if (tr && tr.ok) { state.dayEvents = tr.dayEvents; note = ` · ${todayName} event updated`; }
          else { sourceOk = false; note = ` · ${todayName} event not updated: ${(tr && tr.error) || 'conflict'}`; }
        }
      }
      const label = isAdd ? `Added “${wasCaption}” to ${LANE_NAMES[draft.lane] || draft.lane}` : `Retimed “${wasCaption}”`;
      const undoable = !(draft.alsoRecurring && sourceOk);
      const undoId = pushTimingEntry({
        source: 'phone', kind: isAdd ? 'add' : 'edit', undoable,
        label: `${label}${note}`, detail: `${fmtTime(draft.start)}–${fmtTime(draft.start + draft.duration)}`, snapshot: before
      });
      logActivity({ actor: 'Parent', kind: 'shift', text: `${label}${note}`, undoId: undoable ? undoId : null });
      phoneModal = null;
      refreshPhone({ keepScroll: true });
      renderIpad({ followNow: false });
      if (draft.alsoRecurring && sourceOk) showPhoneToast(`${label}${note}`);
      else showPhoneToast(`${label}${note}`, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'phone' }) });
      return;
    }
    if (scope === 'weekdays') {
      state.weekdaysBlocks = res.blocks;
      logActivity({ actor: 'Parent', kind: 'shift', text: `${isAdd ? 'Added' : 'Edited'} “${wasCaption}” in the Weekdays plan` });
      phoneModal = null;
      refreshPhone({ keepScroll: true });
      showPhoneToast('Weekdays plan updated · today unchanged');
      return;
    }
    const dayName = E.dayLabelForDate(state.templateDate);
    state.dayEvents = res.dayEvents;
    logActivity({ actor: 'Parent', kind: 'shift', text: `${isAdd ? 'Added' : 'Edited'} “${wasCaption}” in the ${dayName} plan` });
    phoneModal = null;
    refreshPhone({ keepScroll: true });
    showPhoneToast(`${dayName} plan updated · today unchanged`);
  }

  function applyEditorSkip(keepGap) {
    syncEditorTitle();
    const m = phoneModal;
    if (!m || m.type !== 'blockEdit') return;
    const { scope, id } = m;
    const blocks = editorScopeBlocks(scope);
    const raw = blocks.find((b) => b.id === id);
    const title = raw ? raw.title : 'Block';
    const before = clone(state.todayBlocks);
    let res;
    if (scope === 'day') {
      res = E.skipDayEvent(state.weekdaysBlocks, state.dayEvents, state.templateDate, id, { keepGap: !!keepGap });
    } else {
      const opt = scope === 'today' ? { simNow: state.simNow } : { template: true };
      res = E.applySkip(blocks, id, { keepGap: !!keepGap }, opt);
    }
    if (!res || !res.ok) { showPhoneToast((res && res.error) || 'Could not skip that'); return; }
    const todayName = todayDayName();

    if (scope === 'today') {
      state.todayBlocks = res.blocks;
      let note = '';
      let sourceOk = true;
      if (m.draft.alsoRecurring) {
        const rawBefore = before.find((b) => b.id === id);
        if (rawBefore && rawBefore.origin === 'weekdays') {
          const tr = E.applyDeltasToTemplate(state.weekdaysBlocks, before, res.blocks, [id]);
          if (tr && tr.ok) { state.weekdaysBlocks = tr.blocks; note = ' · Weekdays updated'; }
          else { sourceOk = false; note = ` · Weekdays not updated: ${(tr && tr.error) || 'conflict'}`; }
        } else {
          const tr = E.applyDeltasToDayEvents(state.weekdaysBlocks, state.dayEvents, state.todayDate, before, res.blocks, [id]);
          if (tr && tr.ok) { state.dayEvents = tr.dayEvents; note = ` · ${todayName} event updated`; }
          else { sourceOk = false; note = ` · ${todayName} event not updated: ${(tr && tr.error) || 'conflict'}`; }
        }
      }
      const label = `Skipped “${title}”${keepGap ? ' (gap left open)' : res.pulled ? ` (pulled following blocks up ${res.pulled} min)` : ' (gap left open)'}`;
      const undoable = !(m.draft.alsoRecurring && sourceOk);
      const undoId = pushTimingEntry({
        source: 'phone', kind: 'skip', undoable,
        label: `${label}${note}`, detail: keepGap ? 'Clock times unchanged' : `Pulled up ${res.pulled} min before the next barrier`, snapshot: before
      });
      logActivity({ actor: 'Parent', kind: 'shift', text: `${label}${note}`, undoId: undoable ? undoId : null });
      phoneModal = null;
      refreshPhone({ keepScroll: true });
      renderIpad({ followNow: false });
      showPhoneToast(`${label}${note}`, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'phone' }) });
      return;
    }
    if (scope === 'weekdays') {
      state.weekdaysBlocks = res.blocks;
      logActivity({ actor: 'Parent', kind: 'shift', text: `Skipped “${title}” in the Weekdays plan` });
      phoneModal = null;
      refreshPhone({ keepScroll: true });
      showPhoneToast(`${title} skipped in the Weekdays plan · today unchanged`);
      return;
    }
    const dayName = E.dayLabelForDate(state.templateDate);
    state.dayEvents = res.dayEvents;
    logActivity({ actor: 'Parent', kind: 'shift', text: `Skipped “${title}” in the ${dayName} plan` });
    phoneModal = null;
    refreshPhone({ keepScroll: true });
    showPhoneToast(`${title} skipped in the ${dayName} plan · today unchanged`);
  }

  function reopenBlock(scope, id) {
    const blocks = scope === 'today' ? state.todayBlocks : editorScopeBlocks(scope);
    const raw = blocks.find((b) => b.id === id);
    if (!raw || raw.status !== 'done') return;
    if (scope === 'today') {
      const before = clone(state.todayBlocks);
      const b = state.todayBlocks.find((x) => x.id === id);
      b.status = 'upcoming'; b.doneAt = null; b.doneBy = null; b.latePending = false; b.gapClosed = false;
      b.pushedStart = true;
      const undoId = pushTimingEntry({
        source: 'phone', kind: 'reopen', label: `Reopened “${raw.title}” on today`,
        detail: 'Back to upcoming; actual completion cleared', snapshot: before
      });
      logActivity({ actor: 'Parent', kind: 'complete', text: `Reopened “${raw.title}”`, undoId });
      phoneModal = null;
      refreshPhone({ keepScroll: true });
      renderIpad({ followNow: false });
      showPhoneToast(`Reopened “${raw.title}”`, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'phone' }) });
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Global events                                                          */
  /* ---------------------------------------------------------------------- */

  /* ---------- Phone screen delegation ---------- */

  function handlePhoneContentClick(e) {
    if (Date.now() < suppressPhoneClickUntil) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const tlCard = e.target.closest('.ptl-card');
    if (tlCard) {
      if (e.target.closest('[data-ptl-resize]')) return;
      e.stopPropagation();
      if (tlCard.dataset.ptlReadonly === '1') {
        showPhoneToast('Daily event from Weekdays — edit it in the Weekdays tab');
        return;
      }
      openBlockEditor(tlCard.dataset.ptlScope, tlCard.dataset.ptlId);
      return;
    }
    const tabBtn = e.target.closest('[data-phone-tab]');
    if (tabBtn) { setPhoneTab(tabBtn.dataset.phoneTab); return; }

    const el = e.target.closest('[data-phone-action]');
    if (!el) return;
    const action = el.dataset.phoneAction;

    if (action === 'set-mode') {
      const mode = el.dataset.mode;
      if (state.ipadMode === mode) return;
      state.ipadMode = mode;
      logActivity({ actor: 'Parent', kind: 'mode', text: `Switched the iPad to ${mode === 'homeschool' ? 'Homeschool' : 'Chores'}` });
      refreshPhone({ keepScroll: true });
      renderIpad({ followNow: mode === 'homeschool', resetScroll: true });
      showPhoneToast(`iPad is now showing ${ipadModeLabel()}`);
      return;
    }
    if (action === 'shift-chip') {
      const d = Number(el.dataset.delta);
      state.quickShift.delta = state.quickShift.delta === d ? 0 : d;
      if (!state.quickShift.delta) state.quickShift.alsoRecurring = false;
      renderPhoneTodayIntoDom();
      renderPhoneOverlaySafe();
      return;
    }
    if (action === 'shift-cancel') {
      state.quickShift = { delta: 0, alsoRecurring: false };
      renderPhoneTodayIntoDom();
      return;
    }
    if (action === 'shift-apply') { applyQuickShift(); return; }
    if (action === 'add-block') { openAddBlock('today'); return; }
    if (action === 'edit-today-block') { openBlockEditor('today', el.dataset.id); return; }
    if (action === 'set-template-view') {
      if (el.dataset.view === 'weekdays') {
        state.templateView = 'weekdays';
      } else {
        state.templateView = 'day';
        state.templateDate = el.dataset.date || state.todayDate;
      }
      refreshPhone({ keepScroll: true });
      return;
    }
    if (action === 'edit-template-block') { openBlockEditor(templateScope(), el.dataset.id); return; }
    if (action === 'add-template-block') { openAddBlock(templateScope()); return; }
    if (action === 'copy-transcript') {
      const f = state.feedback.find((x) => x.id === el.dataset.id);
      if (!f) return;
      copyText(f.transcript).then((ok) => {
        if (ok) {
          const span = el.querySelector('span');
          if (span) span.textContent = 'Copied ✓';
          showPhoneToast('Transcript copied — paste anywhere');
          setTimeout(() => { if (span && span.isConnected) span.textContent = 'Copy transcript'; }, 1800);
        } else {
          phoneModal = { type: 'copyFallback', text: f.transcript };
          renderPhoneOverlay();
        }
      });
      return;
    }
    if (action === 'play-feedback') { toggleFeedbackPlay(el.dataset.id); return; }
    if (action === 'open-feedback') {
      stopFeedbackPlayback(false);
      phoneModal = { type: 'feedback-record', speaker: PHONE_PARENT_SPEAKER };
      renderPhoneOverlay();
      return;
    }
    if (action === 'set-feedback-status') {
      const f = state.feedback.find((x) => x.id === el.dataset.id);
      if (!f) return;
      f.status = el.dataset.status;
      if (PHONE_ROLE === 'admin') f.read = true;
      logActivity({ actor: 'Parent', kind: 'feedback', text: `Marked ${personName(f.speaker)}’s feedback as ${statusLabel(f.status)}` });
      refreshPhone({ keepScroll: true });
      return;
    }
    if (action === 'delete-feedback') {
      const idx = state.feedback.findIndex((x) => x.id === el.dataset.id);
      if (idx === -1) return;
      stopFeedbackPlayback(false);
      const f = state.feedback.splice(idx, 1)[0];
      // Keep the note and its audio URL so deletion can be undone from the toast
      // or from the Activity log.
      const act = logActivity({ actor: 'Parent', kind: 'feedback', text: `Deleted ${personName(f.speaker)}’s feedback` });
      act.feedbackUndoId = f.id;
      deletedFeedback.push({ id: f.id, item: f, index: idx, activityId: act.id });
      refreshPhone({ keepScroll: true });
      showPhoneToast('Feedback deleted', {
        actionLabel: 'Undo', duration: 7500,
        onAction: () => undoDeleteFeedback(f.id, { from: 'toast' })
      });
      return;
    }
    if (action === 'undo-delete-feedback') {
      undoDeleteFeedback(el.dataset.feedbackId, { from: 'activity' });
      return;
    }
    if (action === 'add-chore') {
      phoneModal = { type: 'choreForm', id: null, draft: { title: '', assignee: 'anyone' } };
      renderPhoneOverlay();
      return;
    }
    if (action === 'edit-chore') {
      const c = state.chores.find((x) => x.id === el.dataset.id);
      if (!c) return;
      phoneModal = { type: 'choreForm', id: c.id, draft: { title: c.title, assignee: c.assignee } };
      renderPhoneOverlay();
      return;
    }
    if (action === 'release-chore') {
      const c = state.chores.find((x) => x.id === el.dataset.id);
      if (!c || c.status !== 'open' || !c.claimedBy) return;
      const who = c.claimedBy;
      c.claimedBy = null; c.claimedAt = null; c.claimedDay = null;
      logActivity({ actor: 'Parent', kind: 'chore', text: `Released “${c.title}” back to the pool` });
      refreshPhone({ keepScroll: true });
      if (state.ipadMode === 'chores') renderIpad({ followNow: false });
      showPhoneToast(`“${c.title}” is back in the pool`);
      return;
    }
    if (action === 'undo-chore') { choreUndo(el.dataset.id, false); return; }
    if (action === 'clear-done') {
      const n = state.chores.filter((c) => c.status === 'done').length;
      if (!n) return;
      phoneModal = {
        type: 'confirm', title: 'Clear completed chores?',
        body: `${n} done chore${n === 1 ? '' : 's'} will be removed from the rolling list for good. Nobody can undo after this.`,
        confirmLabel: `Clear ${n} done`, danger: true, confirmAction: 'clear-done'
      };
      renderPhoneOverlay();
      return;
    }
    if (action === 'clear-all') {
      if (!state.chores.length) return;
      phoneModal = {
        type: 'confirm', title: 'Clear the whole chore list?',
        body: `${state.chores.length} item${state.chores.length === 1 ? '' : 's'} — including ${state.chores.filter((c) => c.status === 'open').length} unfinished chore${state.chores.filter((c) => c.status === 'open').length === 1 ? '' : 's'} — will be removed. This can’t be undone.`,
        confirmLabel: 'Clear everything', danger: true, confirmAction: 'clear-all'
      };
      renderPhoneOverlay();
      return;
    }
    if (action === 'activity-undo') {
      undoTiming(el.dataset.undoId, { device: 'phone' });
      return;
    }
    if (action === 'open-guide') { openGuide(); return; }
    if (action === 'reset-demo') { resetDemo(); return; }
  }

  function renderPhoneTodayIntoDom() {
    if (state.phoneTab !== 'today') return;
    stopFeedbackPlayback(false);
    const content = document.getElementById('phoneContent');
    const prev = content ? content.scrollTop : 0;
    renderPhoneBody();
    if (content) content.scrollTop = prev;
  }
  function renderPhoneOverlaySafe() { /* quick shift doesn't use the phone overlay */ }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.width = '2px'; ta.style.height = '2px'; ta.style.opacity = '0.01';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) { return false; }
  }

  function undoDeleteFeedback(feedbackId, opts = {}) {
    const recIdx = deletedFeedback.findIndex((r) => r.id === feedbackId);
    if (recIdx === -1) return;
    const rec = deletedFeedback.splice(recIdx, 1)[0];
    const item = rec.item;
    const at = Math.max(0, Math.min(state.feedback.length, rec.index));
    state.feedback.splice(at, 0, item);
    const act = state.activity.find((a) => a.id === rec.activityId);
    if (act) act.undone = true;
    logActivity({ actor: 'Parent', kind: 'feedback', text: `Restored ${personName(item.speaker)}’s feedback` });
    refreshPhone({ keepScroll: true });
    showPhoneToast(`${personName(item.speaker)}’s feedback restored`);
  }

  function handlePhoneOverlayClick(e) {
    const backdrop = e.target.closest('.overlay-backdrop');
    if (e.target === backdrop && backdrop.dataset.overlayDismiss) { closePhoneOverlay(); return; }
    const el = e.target.closest('[data-overlay-action]');
    if (!el) return;
    const action = el.dataset.overlayAction;
    if (action === 'close') { closePhoneOverlay(); return; }

    if (phoneModal && (phoneModal.type === 'blockEdit' || phoneModal.type === 'blockAdd')) {
      const m = phoneModal;
      const isAdd = m.type === 'blockAdd';
      if (action === 'editor-lane') {
        syncEditorTitle();
        m.draft.lane = el.dataset.lane;
        if (isAdd) {
          const blocks = editorScopeBlocks(m.scope);
          m.draft.start = findFreeSlot(blocks, m.draft.lane, m.draft.duration, 0, m.scope !== 'today');
        }
        renderPhoneOverlay();
        return;
      }
      if (action === 'editor-step') {
        syncEditorTitle();
        const field = el.dataset.field, delta = Number(el.dataset.delta);
        const d = m.draft;
        if (field === 'start') {
          const minStart = m.scope === 'today' ? ceil5(state.simNow) : 6 * 60;
          if (!(m.scope === 'today' && !isAdd && d.start <= state.simNow)) {
            d.start = Math.max(minStart, Math.min(21 * 60, d.start + delta));
          } else {
            d.start = Math.min(21 * 60, d.start + delta);
          }
        } else {
          d.duration = Math.max(5, Math.min(240, d.duration + delta));
        }
        renderPhoneOverlay();
        return;
      }
      if (action === 'editor-recur-type') {
        syncEditorTitle();
        m.draft.recurrenceType = el.dataset.type;
        if (el.dataset.type === 'nth' && !(m.draft.recurrenceOrdinals || []).length) {
          m.draft.recurrenceOrdinals = [E.weekdayOrdinal(state.templateDate)];
        }
        renderPhoneOverlay();
        return;
      }
      if (action === 'editor-recur-interval') {
        syncEditorTitle();
        const delta = Number(el.dataset.delta);
        m.draft.recurrenceInterval = Math.max(2, Math.min(12, (Number(m.draft.recurrenceInterval) || 2) + delta));
        renderPhoneOverlay();
        return;
      }
      if (action === 'editor-recur-ordinal') {
        syncEditorTitle();
        const n = Number(el.dataset.n);
        const cur = new Set(m.draft.recurrenceOrdinals || []);
        if (cur.has(n)) cur.delete(n); else cur.add(n);
        m.draft.recurrenceOrdinals = Array.from(cur).sort((a, b) => a - b);
        renderPhoneOverlay();
        return;
      }
      if (action === 'editor-apply') { applyEditor(); return; }
      if (action === 'editor-skip') { applyEditorSkip(el.dataset.keepGap === '1'); return; }
      if (action === 'editor-reopen') { reopenBlock(m.scope, m.id); return; }
      return;
    }

    if (phoneModal && phoneModal.type === 'choreForm') {
      if (action === 'chore-assignee') {
        syncChoreTitle();
        phoneModal.draft.assignee = el.dataset.assignee;
        renderPhoneOverlay();
        return;
      }
      if (action === 'chore-save') { saveChoreForm(); return; }
      if (action === 'chore-remove') { removeChoreFromForm(); return; }
      return;
    }

    if (phoneModal && phoneModal.type === 'confirm') {
      if (action === 'confirm-yes') {
        const what = phoneModal.confirmAction;
        phoneModal = null;
        renderPhoneOverlay();
        if (what === 'clear-done') {
          const n = state.chores.filter((c) => c.status === 'done').length;
          state.chores = state.chores.filter((c) => c.status !== 'done');
          logActivity({ actor: 'Parent', kind: 'chore', text: `Cleared ${n} completed chore${n === 1 ? '' : 's'}` });
          refreshPhone({ keepScroll: true });
          if (state.ipadMode === 'chores') renderIpad({ followNow: false });
          showPhoneToast(`Cleared ${n} completed chore${n === 1 ? '' : 's'} · no longer undoable`);
        } else if (what === 'clear-all') {
          const n = state.chores.length;
          state.chores = [];
          logActivity({ actor: 'Parent', kind: 'chore', text: `Cleared the whole chore list (${n} item${n === 1 ? '' : 's'})` });
          refreshPhone({ keepScroll: true });
          if (state.ipadMode === 'chores') renderIpad({ followNow: false });
          showPhoneToast(`Chore list cleared (${n} item${n === 1 ? '' : 's'})`);
        }
      }
    }
  }

  function saveChoreForm() {
    syncChoreTitle();
    const m = phoneModal;
    if (!m || m.type !== 'choreForm') return;
    const title = String(m.draft.title || '').trim();
    if (!title) { showPhoneToast('Give the chore a name first'); return; }
    const assignee = m.draft.assignee || 'anyone';
    if (m.id) {
      const c = state.chores.find((x) => x.id === m.id);
      if (!c) { phoneModal = null; renderPhoneOverlay(); return; }
      const changedAssigned = c.assignee !== assignee;
      c.title = title;
      if (changedAssigned) {
        c.assignee = assignee;
        c.claimedBy = null; c.claimedAt = null; c.claimedDay = null;
      } else {
        c.assignee = assignee;
      }
      logActivity({ actor: 'Parent', kind: 'chore', text: `Edited “${title}” (${assignee === 'anyone' ? 'Anyone' : personName(assignee)})` });
      phoneModal = null;
      refreshPhone({ keepScroll: true });
      if (state.ipadMode === 'chores') renderIpad({ followNow: false });
      showPhoneToast(`Saved “${title}”`);
    } else {
      state.chores.push({
        id: uid('c'), title, assignee, claimedBy: null, claimedAt: null, claimedDay: null,
        status: 'open', createdAt: state.simNow
      });
      logActivity({ actor: 'Parent', kind: 'chore', text: `Added chore “${title}” for ${assignee === 'anyone' ? 'Anyone' : personName(assignee)}` });
      phoneModal = null;
      refreshPhone({ keepScroll: true });
      if (state.ipadMode === 'chores') renderIpad({ followNow: false });
      showPhoneToast(`Added “${title}” to the chore list`);
    }
  }

  function removeChoreFromForm() {
    const m = phoneModal;
    if (!m || m.type !== 'choreForm' || !m.id) return;
    const c = state.chores.find((x) => x.id === m.id);
    if (!c) { phoneModal = null; renderPhoneOverlay(); return; }
    state.chores = state.chores.filter((x) => x.id !== m.id);
    logActivity({ actor: 'Parent', kind: 'chore', text: `Removed chore “${c.title}”` });
    phoneModal = null;
    refreshPhone({ keepScroll: true });
    if (state.ipadMode === 'chores') renderIpad({ followNow: false });
    showPhoneToast(`Removed “${c.title}”`);
  }

  /* ---------- iPad delegation ---------- */

  function handleIpadOverlayClick(e) {
    const backdrop = e.target.closest('.overlay-backdrop');
    if (e.target === backdrop && backdrop.dataset.overlayDismiss) { closeIpadOverlay(); return; }
    const el = e.target.closest('[data-overlay-action]');
    if (!el) return;
    const action = el.dataset.overlayAction;
    if (action === 'close') { closeIpadOverlay(); return; }
    if (action === 'fb-speaker') {
      ipadOverlayState = { type: 'feedback-record', speaker: el.dataset.speaker };
      renderIpadOverlay();
      return;
    }
    if (action === 'undo-timing') {
      const id = el.dataset.entryId;
      undoTiming(id, { device: 'ipad', renderOverlay: false });
      // If the sheet stays open, refresh its list (via renderIpadOverlay below)
      ipadOverlayState = { type: 'undo-history' };
      renderIpadOverlay();
      return;
    }
    if (action === 'chore-actor') {
      const actionType = el.dataset.action, actor = el.dataset.actor, id = el.dataset.id;
      ipadOverlayState = null;
      renderIpadOverlay();
      handleChoreAction(actionType, id, actor);
      return;
    }
  }

  function handleIpadClick(e) {
    if (e.target.closest('#ipadOverlay')) return;
    const el = e.target.closest('[data-ipad-action]');
    if (!el) return;
    const action = el.dataset.ipadAction;
    const id = el.dataset.id;
    if (action === 'open-feedback') { openIpadModal({ type: 'feedback-pick' }); return; }
    if (action === 'open-undo') { openIpadModal({ type: 'undo-history' }); return; }
    if (action === 'now') { scrollToNow('smooth'); return; }
    if (action === 'complete-lane') { completeLaneBlock(id); return; }
    if (action === 'complete-shared') { completeSharedBlock(id); return; }
    if (action === 'close-lane-gap') { actionCloseLaneGap(id); return; }
    if (action === 'push-late') { actionPushLate(id); return; }
    if (action === 'close-shared-gap') { actionCloseSharedGap(id); return; }
    if (action === 'close-shared-done-gap') { actionCloseSharedDoneGap(id); return; }
    if (action === 'chore-take' || action === 'chore-done') {
      const c = state.chores.find((x) => x.id === id);
      if (!c || c.status !== 'open') return;
      const actionType = action === 'chore-take' ? 'take' : 'done';
      if (actionType === 'take') {
        if (c.claimedBy) return;
        openIpadModal({ type: 'chore-actor', action: 'take', choreId: id });
      } else {
        openIpadModal({ type: 'chore-actor', action: 'done', choreId: id });
      }
      return;
    }
    if (action === 'chore-release') { choreRelease(id); return; }
    if (action === 'chore-undo') { choreUndo(id, true); return; }
  }

  function handleIpadKeydown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('[data-ipad-action="complete-shared"]');
    if (card && e.target === card) { e.preventDefault(); completeSharedBlock(card.dataset.id); }
  }

  /* ---------- Phone timeline drag / resize gestures ---------- */

  function ptlScopeOpts(scope) {
    return scope === 'today' ? { simNow: state.simNow } : { template: true };
  }

  function ptlNormalizedBase(scope) {
    const raw = scopeBlocksFor(scope);
    return E.normalizeBlocks(raw, scope === 'today' ? Infinity : null);
  }

  function phoneFlowEdit(scope, id, input) {
    if (scope === 'day') {
      return E.applyDayFlowEdit(state.weekdaysBlocks, state.dayEvents, state.templateDate, id, input);
    }
    return E.applyFlowEdit(scopeBlocksFor(scope), id, input, ptlScopeOpts(scope));
  }

  function clearPhoneDragUi() {
    if (phoneDrag) {
      if (phoneDrag.timer) clearTimeout(phoneDrag.timer);
      if (phoneDrag.scrollTimer) clearInterval(phoneDrag.scrollTimer);
    }
    phoneDrag = null;
    document.body.classList.remove('ptl-dragging');
    const canvas = document.getElementById('phoneTlCanvas');
    if (canvas) canvas.classList.remove('is-dragging');
  }

  function onPhoneContentPointerDown(e) {
    if (phoneDrag || phoneModal) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const handle = e.target.closest('[data-ptl-resize]');
    if (handle) { beginPhoneResize(e, handle); return; }
    const card = e.target.closest('.ptl-card');
    if (!card || !card.closest('#phoneTimeline')) return;
    if (card.dataset.ptlDrag !== '1') return;
    beginPhonePress(e, card);
  }

  function beginPhonePress(e, card) {
    const scope = card.dataset.ptlScope, id = card.dataset.ptlId;
    const base = ptlNormalizedBase(scope);
    const block = base.find((b) => b.id === id);
    const canvas = document.getElementById('phoneTlCanvas');
    const content = document.getElementById('phoneContent');
    if (!block || !canvas || !content) return;
    const canvasRect = canvas.getBoundingClientRect();
    const pointerCanvasY = e.clientY - canvasRect.top;
    const origTop = ptlY(block.start) + 1;
    const d = {
      mode: 'drag', scope, id, pointerId: e.pointerId, pointerType: e.pointerType || 'mouse',
      startX: e.clientX, startY: e.clientY, lastY: e.clientY,
      pointerStartCanvasY: pointerCanvasY, grabOffset: pointerCanvasY - origTop,
      startScroll: content.scrollTop, baseBlocks: base, block,
      origStart: block.start, origDuration: block.duration,
      targetStart: block.start, targetDuration: block.duration,
      key: null, preview: null, valid: true, error: '',
      active: false, dragMoved: false, scrolling: false, timer: null, scrollTimer: null, ghostEl: null, cardEl: card
    };
    phoneDrag = d;
    const delay = (d.pointerType === 'touch' || d.pointerType === 'pen') ? 350 : 240;
    d.timer = setTimeout(() => {
      if (phoneDrag === d) { d.timer = null; activatePhoneDrag(); }
    }, delay);
  }

  function beginPhoneResize(e, handle) {
    e.preventDefault();
    e.stopPropagation();
    const card = handle.closest('.ptl-card');
    if (!card) return;
    const scope = card.dataset.ptlScope, id = card.dataset.ptlId;
    const base = ptlNormalizedBase(scope);
    const block = base.find((b) => b.id === id);
    const canvas = document.getElementById('phoneTlCanvas');
    const content = document.getElementById('phoneContent');
    if (!block || !canvas || !content) return;
    const canvasRect = canvas.getBoundingClientRect();
    phoneDrag = {
      mode: 'resize', scope, id, pointerId: e.pointerId, pointerType: e.pointerType || 'mouse',
      startX: e.clientX, startY: e.clientY, lastY: e.clientY,
      pointerStartCanvasY: e.clientY - canvasRect.top, grabOffset: 0,
      startScroll: content.scrollTop, baseBlocks: base, block,
      origStart: block.start, origDuration: block.duration,
      targetStart: block.start, targetDuration: block.duration,
      key: null, preview: null, valid: true, error: '',
      active: false, dragMoved: false, scrolling: false, timer: null, scrollTimer: null, ghostEl: null, cardEl: card,
      resizeMoved: false
    };
    activatePhoneDrag();
  }

  function activatePhoneDrag() {
    const d = phoneDrag;
    if (!d || d.active) return;
    if (d.timer) { clearTimeout(d.timer); d.timer = null; }
    const canvas = document.getElementById('phoneTlCanvas');
    const content = document.getElementById('phoneContent');
    if (!canvas || !content) return;
    d.active = true;
    try { content.setPointerCapture(d.pointerId); } catch (_) { /* ignore */ }
    canvas.classList.add('is-dragging');
    document.body.classList.add('ptl-dragging');
    suppressPhoneClickUntil = Date.now() + 500;
    const laneClass = d.block.lane === 'shared' ? 'shared' : d.block.lane;
    const wrap = document.createElement('div');
    wrap.id = 'ptlGhostWrap';
    wrap.className = `ptl-ghost-wrap ${laneClass}`;
    wrap.innerHTML = `<div class="ptl-drag-bubble" id="ptlBubble"></div><div class="ptl-ghost ${laneClass}"><span class="ptl-ghost-title">${esc(d.block.title)}</span></div>`;
    canvas.appendChild(wrap);
    d.ghostEl = wrap;
    d.lastY = d.startY;
    if (d.mode === 'drag') {
      updatePhoneDragFromPointer(d.lastY, true, false);
    } else {
      d.preview = { ok: true, blocks: d.baseBlocks };
      d.valid = true;
      d.key = `d:${d.targetDuration}`;
      applyPhoneDragCandidate(true);
    }
    d.scrollTimer = setInterval(phoneDragAutoScroll, 16);
  }

  function updatePhoneDragFromPointer(clientY, force = false, markMoved = true) {
    const d = phoneDrag;
    if (!d || !d.active) return;
    d.lastY = clientY;
    if (markMoved) d.dragMoved = true;
    const canvas = document.getElementById('phoneTlCanvas');
    if (!canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const pointerCanvasY = clientY - canvasRect.top;

    if (d.mode === 'drag') {
      const desiredCardTop = pointerCanvasY - d.grabOffset;
      const rawStart = ptlTimeAtY(desiredCardTop - 1);
      const minStart = Math.ceil(TL_START / 15) * 15;
      const maxStart = Math.floor((E.DAY_END - d.origDuration) / 15) * 15;
      const target = clampNum(snap15(rawStart), minStart, Math.max(minStart, maxStart));
      const key = `d:${target}`;
      if (!force && key === d.key) return;
      d.targetStart = target;
      d.key = key;
      const res = phoneFlowEdit(d.scope, d.id, { start: target });
      d.preview = res;
      d.valid = !!res.ok;
      d.error = res.error || '';
      applyPhoneDragCandidate(false);
      return;
    }

    // resize
    const deltaPx = pointerCanvasY - d.pointerStartCanvasY;
    if (!force && !d.resizeMoved && Math.abs(deltaPx) < 2) return;
    const rawDur = d.origDuration + deltaPx / ptlPxPerMin();
    const maxDur = Math.floor((E.DAY_END - d.origStart) / 15) * 15;
    let minDur = 15;
    if (d.scope === 'today' && ptActive(d.block, d.scope)) {
      minDur = Math.max(15, Math.ceil((state.simNow - d.origStart + 1) / 15) * 15);
    }
    const targetDur = clampNum(snap15(rawDur), Math.min(minDur, maxDur), maxDur);
    const key = `d:${targetDur}`;
    if (!force && key === d.key) return;
    d.resizeMoved = true;
    d.targetDuration = targetDur;
    d.key = key;
    const res = phoneFlowEdit(d.scope, d.id, { duration: targetDur });
    d.preview = res;
    d.valid = !!res.ok;
    d.error = res.error || '';
    applyPhoneDragCandidate(false);
  }

  function applyPhoneDragCandidate() {
    const d = phoneDrag;
    if (!d || !d.ghostEl) return;
    const wrap = d.ghostEl;
    const bubble = wrap.querySelector('.ptl-drag-bubble');
    const ghostCard = wrap.querySelector('.ptl-ghost');
    const cardsLayer = document.getElementById('phoneTlCards');
    const start = d.mode === 'drag' ? d.targetStart : d.origStart;
    const dur = d.mode === 'drag' ? d.origDuration : d.targetDuration;
    const top = ptlY(start) + 1;
    const height = Math.max((dur / 60) * PT_HOUR_H - 2, 21);
    wrap.style.top = `${top.toFixed(1)}px`;
    wrap.style.height = `${height.toFixed(1)}px`;
    wrap.classList.toggle('is-invalid', !d.valid);
    wrap.classList.toggle('bubble-below', top < 38);
    ghostCard.classList.toggle('short', dur <= 20);
    ghostCard.classList.toggle('tiny', dur <= 15);
    const label = d.mode === 'drag' ? fmtTime(start, { minutes: true }) : fmtDur(dur);
    bubble.innerHTML = `<span>${esc(label)}</span>${!d.valid ? `<em>${d.mode === 'drag' ? 'can’t drop' : 'can’t resize'}</em>` : ''}`;
    if (cardsLayer) {
      const src = (d.preview && d.preview.ok && d.preview.blocks) ? d.preview.blocks : d.baseBlocks;
      cardsLayer.innerHTML = ptlCardsHtml(src.filter((b) => b.id !== d.id), d.scope);
    }
  }

  function phoneDragAutoScroll() {
    const d = phoneDrag;
    if (!d || !d.active || !d.dragMoved) return;
    const content = document.getElementById('phoneContent');
    if (!content) return;
    const rect = content.getBoundingClientRect();
    const zone = 54;
    const y = d.lastY;
    let delta = 0;
    if (y < rect.top + zone) delta = -clampNum((rect.top + zone - y) / 3 + 2, 2, 14);
    else if (y > rect.bottom - zone) delta = clampNum((y - (rect.bottom - zone)) / 3 + 2, 2, 14);
    if (!delta) return;
    const max = Math.max(0, content.scrollHeight - content.clientHeight);
    const prev = content.scrollTop;
    content.scrollTop = clampNum(prev + delta, 0, max);
    if (content.scrollTop !== prev) updatePhoneDragFromPointer(y);
  }

  function onPhonePointerMove(e) {
    const d = phoneDrag;
    if (!d || e.pointerId !== d.pointerId) return;
    d.lastY = e.clientY;
    if (d.active) {
      if (e.cancelable) e.preventDefault();
      updatePhoneDragFromPointer(e.clientY);
      return;
    }
    const dx = e.clientX - d.startX, dy = e.clientY - d.startY;
    const dist = Math.hypot(dx, dy);
    if (d.pointerType === 'mouse') {
      if (dist > 4) {
        if (d.timer) { clearTimeout(d.timer); d.timer = null; }
        activatePhoneDrag();
        if (phoneDrag) updatePhoneDragFromPointer(e.clientY);
      }
      return;
    }
    // Touch / pen: moving before the long-press timer means the user is scrolling.
    if (dist > 8) {
      if (d.timer) { clearTimeout(d.timer); d.timer = null; }
      d.scrolling = true;
      suppressPhoneClickUntil = Date.now() + 220;
      const content = document.getElementById('phoneContent');
      if (content) {
        const max = Math.max(0, content.scrollHeight - content.clientHeight);
        content.scrollTop = clampNum(d.startScroll - (e.clientY - d.startY), 0, max);
      }
    }
  }

  function onPhonePointerUp(e) {
    const d = phoneDrag;
    if (!d || e.pointerId !== d.pointerId) return;
    if (!d.active) {
      if (d.timer) clearTimeout(d.timer);
      const scrolling = d.scrolling;
      phoneDrag = null;
      if (scrolling) suppressPhoneClickUntil = Date.now() + 180;
      return;
    }
    finishPhoneDrag(false);
  }

  function onPhonePointerCancel(e) {
    const d = phoneDrag;
    if (!d || e.pointerId !== d.pointerId) return;
    if (!d.active) {
      if (d.timer) clearTimeout(d.timer);
      phoneDrag = null;
      return;
    }
    finishPhoneDrag(true);
  }

  function finishPhoneDrag(cancelled) {
    const d = phoneDrag;
    if (!d) return;
    if (d.timer) { clearTimeout(d.timer); d.timer = null; }
    if (d.scrollTimer) { clearInterval(d.scrollTimer); d.scrollTimer = null; }
    document.body.classList.remove('ptl-dragging');
    const canvas = document.getElementById('phoneTlCanvas');
    if (canvas) canvas.classList.remove('is-dragging');
    if (!d.active) { phoneDrag = null; return; }
    phoneDrag = null;
    suppressPhoneClickUntil = Date.now() + 220;
    if (cancelled || !d.valid || !d.preview || !d.preview.ok) {
      if (!cancelled && d.error) showPhoneToast(d.error);
      refreshPhone({ keepScroll: true });
      return;
    }
    const changed = d.mode === 'drag' ? d.targetStart !== d.origStart : d.targetDuration !== d.origDuration;
    if (!changed) { refreshPhone({ keepScroll: true }); return; }
    applyPhoneFlowResult(d);
  }

  function applyPhoneFlowResult(d) {
    const scope = d.scope;
    const title = d.block.title;
    const baseLabel = d.mode === 'drag'
      ? `Moved “${title}” to ${fmtTime(d.targetStart)}`
      : `Resized “${title}” to ${fmtDur(d.targetDuration)}`;
    if (scope === 'today') {
      const before = clone(state.todayBlocks);
      state.todayBlocks = d.preview.blocks;
      const undoId = pushTimingEntry({
        source: 'phone', kind: d.mode === 'drag' ? 'drag' : 'resize', label: baseLabel,
        detail: d.mode === 'drag'
          ? `Duration ${fmtDur(d.origDuration)} · 15-min grid`
          : `Start ${fmtTime(d.origStart)} · duration in 15-min steps`,
        snapshot: before
      });
      logActivity({ actor: 'Parent', kind: 'shift', text: baseLabel, undoId });
      state.quickShift = { delta: 0, alsoRecurring: false };
      refreshPhone({ keepScroll: true });
      renderIpad({ followNow: false });
      showPhoneToast(baseLabel, { actionLabel: 'Undo', onAction: () => undoTiming(undoId, { device: 'phone' }) });
      return;
    }
    if (scope === 'weekdays') {
      state.weekdaysBlocks = d.preview.blocks;
      logActivity({ actor: 'Parent', kind: 'shift', text: `${baseLabel} in the Weekdays plan` });
      refreshPhone({ keepScroll: true });
      showPhoneToast('Weekdays plan updated · today unchanged');
      return;
    }
    const dayName = E.dayLabelForDate(state.templateDate);
    state.dayEvents = d.preview.dayEvents;
    logActivity({ actor: 'Parent', kind: 'shift', text: `${baseLabel} in the ${dayName} plan` });
    refreshPhone({ keepScroll: true });
    showPhoneToast(`${dayName} plan updated · today unchanged`);
  }

  function onPhoneContentKeydown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('.ptl-card');
    if (!card) return;
    e.preventDefault();
    if (card.dataset.ptlReadonly === '1') {
      showPhoneToast('Daily event from Weekdays — edit it in the Weekdays tab');
      return;
    }
    openBlockEditor(card.dataset.ptlScope, card.dataset.ptlId);
  }

  /* ---------- Clock controls ---------- */

  function advanceTime(delta) {
    const oldNow = state.simNow;
    const newNow = Math.max(E.DAY_START, Math.min(E.DAY_END, oldNow + delta));
    if (newNow === oldNow) return;
    state.simNow = newNow;
    let crossedStart = false;

    if (delta > 0) {
      // Fire start pushes for blocks/events that begin in (oldNow, newNow]
      const blocks = state.todayBlocks.slice().sort((a, b) => a.start - b.start || (a.lane === 'shared' ? -1 : 1));
      const starting = [];
      for (const b of blocks) {
        if (b.status === 'done') continue;
        if (!b.pushedStart && b.start > oldNow && b.start <= newNow) {
          b.pushedStart = true;
          starting.push(b);
          crossedStart = true;
        }
      }
      starting.forEach((b) => {
        if (b.lane === 'shared') {
          pushParent({
            kind: 'start', title: 'Starting now', body: `${b.title} starts now for everyone — time to head over.`,
            footer: 'Event-start pings go to Admin & Parent · no chore pings'
          });
        } else {
          pushParent({
            kind: 'start', title: 'Starting now', body: `${personName(b.lane)} · ${b.title} starts now — help them get started.`,
            footer: 'Event-start pings go to Admin & Parent · no chore pings'
          });
        }
      });
    } else {
      // Moving the demo clock backwards lets start pushes fire again when time moves forward.
      for (const b of state.todayBlocks) {
        if (b.start > newNow) b.pushedStart = false;
      }
    }

    // If the clock crosses a start, scroll the timeline back to now (per auto-follow rule).
    const follow = crossedStart || !ipadManualScroll;
    renderDemoBar();
    if (state.ipadMode === 'homeschool') {
      renderPhoneStatusbar();
      renderPhoneTabbar();
      renderPhoneBodyPreserveScroll();
      renderIpad({ followNow: follow });
    } else {
      renderPhoneStatusbar();
      renderPhoneTabbar();
      renderPhoneBodyPreserveScroll();
      renderIpad({ followNow: false });
    }
  }

  function renderPhoneBodyPreserveScroll() {
    stopFeedbackPlayback(false);
    const content = document.getElementById('phoneContent');
    const prev = content ? content.scrollTop : 0;
    renderPhoneStatusbar();
    renderPhoneTabbar();
    renderPhoneBody();
    renderPhoneOverlay();
    if (content) content.scrollTop = prev;
  }

  /* ---------- Guide + reset ---------- */

  function openGuide() {
    const modal = document.getElementById('guideModal');
    if (modal) modal.hidden = false;
  }
  function closeGuide() {
    const modal = document.getElementById('guideModal');
    if (modal) modal.hidden = true;
  }
  function resetDemo() {
    initState(true);
    closeGuide();
    renderDemoBar();
    renderPhoneChrome();
    renderIpad({ followNow: true, resetScroll: true });
    renderIpadOverlay();
    setTimeout(() => {
      const scroll = document.getElementById('tlScroll');
      if (scroll) scrollToNow('auto');
    }, 30);
  }

  /* ---------------------------------------------------------------------- */
  /* Event wiring                                                           */
  /* ---------------------------------------------------------------------- */

  function wireEvents() {
    // Demo bar
    document.querySelectorAll('[data-view-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.viewBtn));
    });
    document.getElementById('timeBackBtn').addEventListener('click', () => advanceTime(-5));
    document.getElementById('timeFwdBtn').addEventListener('click', () => advanceTime(5));
    document.getElementById('resetBtn').addEventListener('click', resetDemo);
    document.getElementById('guideBtn').addEventListener('click', openGuide);
    document.getElementById('guideCloseBtn').innerHTML = ic('x', 17);
    document.getElementById('guideCloseBtn').addEventListener('click', closeGuide);
    document.getElementById('guideDoneBtn').addEventListener('click', closeGuide);
    document.getElementById('guideModal').addEventListener('click', (e) => {
      if (e.target.id === 'guideModal') closeGuide();
    });

    // iPad
    const ipadScreen = document.getElementById('ipadScreen');
    ipadScreen.addEventListener('click', handleIpadClick);
    ipadScreen.addEventListener('keydown', handleIpadKeydown);
    document.getElementById('ipadOverlay').addEventListener('click', handleIpadOverlayClick);

    // Phone
    const phoneScreen = document.getElementById('phoneScreen');
    const phoneContent = document.getElementById('phoneContent');
    phoneScreen.addEventListener('click', (e) => {
      if (e.target.closest('#phoneOverlay')) return;
      handlePhoneContentClick(e);
    });
    phoneContent.addEventListener('pointerdown', onPhoneContentPointerDown);
    phoneContent.addEventListener('keydown', onPhoneContentKeydown);
    window.addEventListener('pointermove', onPhonePointerMove, { passive: false });
    window.addEventListener('pointerup', onPhonePointerUp);
    window.addEventListener('pointercancel', onPhonePointerCancel);
    document.getElementById('phoneOverlay').addEventListener('click', handlePhoneOverlayClick);

    // Inputs (title edits update draft without re-rendering)
    document.getElementById('phoneOverlay').addEventListener('input', (e) => {
      if (e.target.matches('[data-editor-title]')) {
        syncEditorTitle();
        updateEditorPreviewOnly();
      } else if (e.target.matches('[data-chore-title]')) {
        syncChoreTitle();
      }
    });
    document.getElementById('phoneOverlay').addEventListener('change', (e) => {
      const chk = e.target.closest('[data-editor-check]');
      if (chk && phoneModal && (phoneModal.type === 'blockEdit' || phoneModal.type === 'blockAdd')) {
        syncEditorTitle();
        const field = chk.dataset.editorCheck;
        phoneModal.draft[field] = chk.checked;
        renderPhoneOverlay();
      }
    });
    document.getElementById('phoneContent').addEventListener('change', (e) => {
      if (e.target && e.target.id === 'alsoRecurringChk') {
        state.quickShift.alsoRecurring = e.target.checked;
        renderQuickShiftPreview();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const guide = document.getElementById('guideModal');
      if (guide && !guide.hidden) { closeGuide(); return; }
      if (phoneModal) { closePhoneOverlay(); return; }
      if (ipadOverlayState) closeIpadOverlay();
    });

    // Resize: relayout timeline; keep now visible when not manually scrolled.
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.view !== 'phone') {
          const scroll = document.getElementById('tlScroll');
          const prev = scroll ? scroll.scrollTop : null;
          layoutTimeline({ followNow: !ipadManualScroll, restoreScrollTop: ipadManualScroll ? prev : null });
        }
      }, 140);
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Boot                                                                   */
  /* ---------------------------------------------------------------------- */

  function boot() {
    state = { view: defaultView() };
    initState(true);
    document.body.dataset.view = state.view;
    wireEvents();
    renderDemoBar();
    renderPhoneChrome();
    renderIpad({ followNow: true });
    renderIpadOverlay();
    // Initial scroll-to-now after layout settles; helpful when fonts/layout shift.
    requestAnimationFrame(() => {
      if (state.ipadMode === 'homeschool' && state.view !== 'phone') {
        const scroll = document.getElementById('tlScroll');
        if (scroll) scrollToNow('auto');
      }
      if (!guideShownOnce) {
        guideShownOnce = true;
        openGuide();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
