/* Lift Log — vanilla JS, no build step. Data lives in localStorage 'liftlog.v1'. */
(function () {
  'use strict';
  const KEY = 'liftlog.v1';
  const P = window.PROGRAM;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Program lookup ----------
  const EX = {}; // id -> exercise (with dayId)
  P.days.forEach((d) => d.exercises.forEach((e) => { EX[e.id] = Object.assign({ type: 'weight' }, e, { dayId: d.id }); }));
  const dayById = (id) => P.days.find((d) => d.id === id);
  const G = window.GUIDES || {};
  const openGuides = new Set(); // keeps a guide open when its card re-renders
  function guideHtml(id) {
    const g = G[id]; if (!g) return '';
    const list = (title, items, ordered) => (items && items.length ? `<div class="g-sec"><b>${title}</b><${ordered ? 'ol' : 'ul'}>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}></div>` : '');
    const ph = (window.GUIDE_PHOTOS || {})[id];
    let photos = '';
    if (ph != null) {
      const o = typeof ph === 'string' ? { files: [id + '-0', id + '-1'], labels: ['Start', 'Finish'], note: ph } : ph;
      photos = `<div class="g-photos">${o.files.map((f, i) => `<figure><img src="images/guides/${f}.jpg" alt="${esc(o.labels[i])}" loading="lazy"><figcaption>${esc(o.labels[i])}</figcaption></figure>`).join('')}</div>${o.note ? `<div class="g-note">${esc(o.note)}</div>` : ''}`;
    }
    return `<details class="guide" data-guide="${id}"${openGuides.has(id) ? ' open' : ''}><summary>How to do it</summary><div class="g-body">
      ${photos}${list('Setup', g.setup)}${list('Each rep', g.steps, true)}${list('Avoid', g.avoid)}${g.alt ? `<div class="g-sec"><b>Machine taken?</b> ${esc(g.alt)}</div>` : ''}</div></details>`;
  }
  document.addEventListener('toggle', (e) => { const d = e.target; if (d.matches && d.matches('details.guide')) d.open ? openGuides.add(d.dataset.guide) : openGuides.delete(d.dataset.guide); }, true);
  const dayIndex = (id) => P.days.findIndex((d) => d.id === id);

  // ---------- Storage ----------
  const DEFAULT_SETTINGS = { weeklyGoal: 3, unit: 'lb', nextDay: 0, syncUrl: '', syncToken: '', lastSync: null, ghRepo: '', ghToken: '', ghPath: 'lift-log.json', ghLastSync: null, updated: 0 };
  let db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
    if (!db || !Array.isArray(db.sessions)) {
      // New device: start empty and ask on the Today tab whether to load the trainer session.
      db = { sessions: [], settings: Object.assign({}, DEFAULT_SETTINGS), draft: null, deleted: [], firstRun: true };
      save();
    }
    db.settings = Object.assign({}, DEFAULT_SETTINGS, db.settings);
    if (!Array.isArray(db.deleted)) db.deleted = []; // ids of deleted sessions, so deletes sync too
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

  // ---------- Date helpers ----------
  const pad = (n) => String(n).padStart(2, '0');
  const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  function weekStart(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const dow = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dow); return x; }
  const weekKey = (d) => localDate(weekStart(d));
  const daysBetween = (a, b) => Math.round((parseDate(localDate(b)) - parseDate(localDate(a))) / 864e5);
  const fmtDate = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const fmtDur = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`; };
  const clock = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`; };

  // ---------- Number helpers ----------
  const num = (v) => { const n = parseFloat(v); return isFinite(n) ? n : null; };
  const roundTo = (x, step) => step ? Math.round(x / step) * step : x;
  const fmtW = (w) => (w == null ? '–' : (Math.round(w * 100) / 100).toString());
  const unit = () => db.settings.unit || 'lb';
  const e1rm = (w, r) => w * (1 + r / 30);
  const setStr = (s) => `${fmtW(s.w)}×${fmtW(s.r)}${s.drop ? '↓' : ''}`;

  // ---------- History & progression ----------
  const sk = (s) => { const t = s.start ? new Date(s.start) : null; return s.date + '|' + (t && !isNaN(t) ? t.toISOString() : ''); };
  const sortedSessions = () => db.sessions.slice().sort((a, b) => sk(a).localeCompare(sk(b)));
  function exHistory(exId, excludeId) {
    return sortedSessions().filter((s) => s.id !== excludeId).map((s) => ({ session: s, sets: s.sets.filter((x) => x.ex === exId) })).filter((h) => h.sets.length);
  }
  const isAssisted = (ex) => ex.type === 'assisted';
  // Analyse one session's sets for an exercise. Drop sets are excluded from progression.
  function analyse(ex, sets) {
    const ws = sets.filter((s) => !s.drop && s.r != null);
    if (!ws.length) return null;
    const weights = ws.map((s) => s.w || 0);
    const W = isAssisted(ex) ? Math.min(...weights) : Math.max(...weights); // the hardest weight used
    const atW = ws.filter((s) => (s.w || 0) === W).map((s) => s.r);
    let status = 'in';
    if (atW.every((r) => r >= ex.max)) status = 'top';
    else if (Math.max(...atW) < ex.min) status = 'below';
    return { W, ws, atW, status, sum: atW.reduce((a, b) => a + b, 0) };
  }
  const clampR = (r, ex) => Math.min(ex.max, Math.max(ex.min, r));

  // Returns { text, weight, targets[], dropWeight, last, kind }
  function suggest(ex, excludeId) {
    const hist = exHistory(ex.id, excludeId);
    const n = ex.sets;
    const dflt = Array(n).fill(ex.min);
    if (!hist.length) {
      const text = ex.type === 'bodyweight' ? `First time: aim for ${ex.min}–${ex.max} reps` : `First time: pick a weight you can do for ~${ex.max - 2} reps with 2 in reserve`;
      return { kind: 'first', text, weight: ex.type === 'bodyweight' ? 0 : null, targets: dflt, last: '' };
    }
    const lastH = hist[hist.length - 1];
    const a = analyse(ex, lastH.sets);
    const last = lastH.sets.map(setStr).join(', ');
    if (!a) return { kind: 'first', text: 'No completed sets last time', weight: null, targets: dflt, last };
    const prevDrop = lastH.sets.filter((s) => s.drop).pop();
    const W = a.W, inc = ex.inc || 0, u = unit();
    const plusOne = () => Array.from({ length: n }, (_, i) => {
      const p = a.ws[i];
      return p && (p.w || 0) === W ? clampR(Math.floor(p.r) + 1, ex) : clampR(Math.floor(Math.min(...a.atW)) + 1, ex);
    });
    const out = (kind, text, weight, targets) => {
      const res = { kind, text, weight, targets, last };
      if (ex.dropLast) res.dropWeight = prevDrop ? prevDrop.w : Math.max(0, roundTo(weight * 0.7, inc || 2.5));
      return res;
    };

    if (ex.type === 'power') return out('power', `Keep ${fmtW(W)} ${u}, max intent. Add ${fmtW(inc)} ${u} when every rep is explosive`, W, Array(n).fill(ex.max));
    if (ex.type === 'bodyweight' || (!isAssisted(ex) && W === 0)) {
      if (a.status === 'top') return out('top', `Top of range: add load or slow the tempo (3 s down)`, W, Array(n).fill(ex.max));
      return out('in', `Beat last time: aim for ${plusOne().join(', ')} reps`, W, plusOne());
    }
    const dir = isAssisted(ex) ? -1 : 1;
    const lbl = isAssisted(ex) ? `${u} assist` : u;
    if (a.status === 'top') {
      const nw = Math.max(0, W + dir * inc);
      const text = isAssisted(ex) ? (nw === 0 ? 'Top of range: try it unassisted!' : `Go down to ${fmtW(nw)} ${lbl} (lower = stronger)`) : `Go up to ${fmtW(nw)} ${u}`;
      return out('up', text, nw, Array(n).fill(ex.min));
    }
    const prevH = hist[hist.length - 2];
    const pa = prevH && analyse(ex, prevH.sets);
    if (a.status === 'below' && pa && pa.status === 'below' && pa.W === W) {
      const nw = Math.max(0, W - dir * inc);
      return out('down', `Below ${ex.min} reps 2 sessions in a row → ${isAssisted(ex) ? 'add assistance' : 'drop'} to ${fmtW(nw)} ${lbl}`, nw, Array(n).fill(ex.min));
    }
    if (hist.length >= 3) {
      const last3 = hist.slice(-3).map((h) => analyse(ex, h.sets));
      if (last3.every((x) => x && x.W === W) && last3[2].sum <= last3[0].sum && last3[2].sum <= last3[1].sum) {
        const nw = isAssisted(ex) ? roundTo(W * 1.1, inc) : roundTo(W * 0.9, inc);
        return out('stall', `Stalled 3 sessions at ${fmtW(W)} ${lbl} → deload ~10% to ${fmtW(nw)} or swap to a variation`, nw, Array(n).fill(ex.max));
      }
    }
    if (a.status === 'below') return out('hold', `Below range: hold ${fmtW(W)} ${lbl}, aim for ${ex.min}+ reps (drop if missed again)`, W, Array(n).fill(ex.min));
    return out('hold', `Keep ${fmtW(W)} ${lbl}, beat last time: aim for ${plusOne().join(', ')}`, W, plusOne());
  }

  function defaultRir(ex, i, n) {
    switch (ex.failure) {
      case 'last': return i === n - 1 ? 0 : 2;
      case 'near': return i === n - 1 ? 1 : 2;
      case 'all': return 1;
      default: return 3;
    }
  }

  // ---------- PRs ----------
  function prMetric(ex, sets) {
    const valid = sets.filter((s) => s.r != null && s.r > 0);
    if (!valid.length) return null;
    if (isAssisted(ex)) { const q = valid.filter((s) => s.r >= ex.min); return q.length ? { v: Math.min(...q.map((s) => s.w)), better: (a, b) => a < b, label: (v) => `${fmtW(v)} ${unit()} assist at ${ex.min}+ reps` } : null; }
    if (ex.type === 'bodyweight' || valid.every((s) => !s.w)) return { v: Math.max(...valid.map((s) => s.r)), better: (a, b) => a > b, label: (v) => `${fmtW(v)} reps` };
    if (ex.type === 'power') return { v: Math.max(...valid.map((s) => s.w)), better: (a, b) => a > b, label: (v) => `${fmtW(v)} ${unit()}` };
    return { v: Math.max(...valid.map((s) => e1rm(s.w, s.r))), better: (a, b) => a > b + 0.01, label: (v) => `e1RM ${fmtW(Math.round(v * 10) / 10)} ${unit()}` };
  }
  function detectPRs(session) {
    const prs = [];
    const exIds = [...new Set(session.sets.map((s) => s.ex))];
    const key = sk(session);
    exIds.forEach((id) => {
      const ex = EX[id]; if (!ex) return;
      const cur = prMetric(ex, session.sets.filter((s) => s.ex === id));
      if (!cur) return;
      const prior = db.sessions.filter((s) => s.id !== session.id && sk(s) < key).flatMap((s) => s.sets.filter((x) => x.ex === id));
      const old = prMetric(ex, prior);
      if (old && cur.better(cur.v, old.v)) prs.push({ ex: id, name: ex.name, text: `${cur.label(cur.v)} (was ${old.label(old.v).replace(/^e1RM /, '')})` });
    });
    return prs;
  }

  // ---------- Stats ----------
  function weekCounts() { const m = {}; db.sessions.forEach((s) => { const k = weekKey(parseDate(s.date)); m[k] = (m[k] || 0) + 1; }); return m; }
  function stats() {
    const goal = db.settings.weeklyGoal || 3;
    const wc = weekCounts();
    const now = new Date();
    const thisWeek = wc[weekKey(now)] || 0;
    let streak = 0; const d = weekStart(now);
    if (thisWeek < goal) d.setDate(d.getDate() - 7); // current week counts once met
    while ((wc[localDate(d)] || 0) >= goal) { streak++; d.setDate(d.getDate() - 7); }
    const last = sortedSessions().pop();
    return { goal, thisWeek, streak, total: db.sessions.length, since: last ? daysBetween(parseDate(last.date), now) : null };
  }

  // ---------- Toast / modal ----------
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 2600); }
  function modal(html) { $('#modalCard').innerHTML = html; $('#modal').classList.remove('hidden'); }
  function closeModal() { $('#modal').classList.add('hidden'); }
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });

  // ---------- Audio / rest timer ----------
  let audioCtx;
  function unlockAudio() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { /* no audio */ } }
  function beep() {
    if (!audioCtx) return;
    [0, 0.25, 0.5].forEach((t) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      const s = audioCtx.currentTime + t; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.4, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.18);
      o.start(s); o.stop(s + 0.2);
    });
    if (navigator.vibrate) navigator.vibrate([300, 120, 300]);
  }
  const rest = { end: 0, total: 0, label: '', fired: false, t: null };
  function startRest(sec, label) {
    rest.end = Date.now() + sec * 1000; rest.total = sec; rest.label = label; rest.fired = false;
    $('#restBar').classList.remove('hidden', 'zero');
    clearInterval(rest.t); rest.t = setInterval(tickRest, 250); tickRest();
  }
  function stopRest() { clearInterval(rest.t); $('#restBar').classList.add('hidden'); }
  function tickRest() {
    const left = (rest.end - Date.now()) / 1000;
    $('#restLabel').textContent = `Rest · ${rest.label}`;
    $('#restTime').textContent = left > 0 ? clock(Math.ceil(left)) : 'Go!';
    $('#restFill').style.width = `${Math.min(100, Math.max(0, 100 * (1 - left / rest.total)))}%`;
    if (left <= 0 && !rest.fired) { rest.fired = true; $('#restBar').classList.add('zero'); beep(); setTimeout(() => { if (rest.fired && Date.now() - rest.end > 8000) stopRest(); }, 8500); }
  }
  $('#restBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rest]'); if (!b) return;
    const v = b.dataset.rest;
    if (v === 'skip') return stopRest();
    rest.end += Number(v) * 1000; rest.total = Math.max(1, rest.total + Number(v));
    if (rest.end > Date.now()) { rest.fired = false; $('#restBar').classList.remove('zero'); }
    tickRest();
  });

  // ---------- Router ----------
  const TABS = ['today', 'history', 'progress', 'plan', 'settings'];
  let elapsedT;
  function route() {
    const tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    $$('.tabs a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
    clearInterval(elapsedT);
    ({ today: renderToday, history: renderHistory, progress: renderProgress, plan: renderPlan, settings: renderSettings })[tab]();
  }
  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
  $('#refreshBtn').addEventListener('click', () => {
    const go = () => location.reload();
    if (!('serviceWorker' in navigator)) return go();
    navigator.serviceWorker.getRegistration().then((r) => (r ? r.update() : null)).catch(() => {}).finally(go);
  });

  // ---------- TODAY ----------
  function loadSeed() {
    const seed = JSON.parse(JSON.stringify(P.seedSessions || []));
    seed.forEach((x) => { if (!db.sessions.some((y) => y.id === x.id) && !db.deleted.includes(x.id)) db.sessions.push(x); });
    const last = seed[seed.length - 1];
    if (last) { db.settings.nextDay = (dayIndex(last.dayId) + 1) % P.days.length; db.settings.updated = Date.now(); }
  }
  function renderWelcome() {
    const seed = (P.seedSessions || [])[0];
    $('#view').innerHTML = `<div class="card upnext"><div class="eyebrow">Welcome</div><h3>Set up Lift Log</h3>
      <p class="small">How do you want to start?</p>
      <button class="btn block" id="freshBtn">Start fresh</button>
      ${seed ? `<p class="muted small" style="margin:14px 0 8px">Or load the trainer session from ${fmtDate(seed.date)} (${esc((dayById(seed.dayId) || {}).name || '')}, ${seed.sets.length} sets) as the first workout:</p>
      <button class="btn block ghost" id="seedBtn">Load trainer session</button>` : ''}
      <p class="muted small" style="margin-top:14px">Already use Lift Log with GitHub backup? Go to <a href="#settings" style="color:var(--accent-strong)">Settings</a>, connect it, and your history loads here.</p></div>`;
    $('#freshBtn').addEventListener('click', () => { db.firstRun = false; db.settings.nextDay = 0; save(); renderToday(); });
    const sb = $('#seedBtn'); if (sb) sb.addEventListener('click', () => { db.firstRun = false; loadSeed(); save(); renderToday(); toast('Trainer session loaded'); ghSync(true); });
  }

  function renderToday() {
    clearInterval(elapsedT);
    if (db.draft) return renderWorkout();
    if (db.firstRun) return renderWelcome();
    const s = stats();
    const day = P.days[db.settings.nextDay % P.days.length];
    $('#view').innerHTML = `
      <div class="tiles">
        <div class="tile"><div class="val">${s.thisWeek}<small>/${s.goal}</small></div><div class="lbl">This week</div></div>
        <div class="tile"><div class="val">${s.streak}${s.streak ? ' 🔥' : ''}</div><div class="lbl">Week streak</div></div>
        <div class="tile"><div class="val">${s.total}</div><div class="lbl">Total sessions</div></div>
        <div class="tile"><div class="val">${s.since == null ? '–' : s.since}</div><div class="lbl">Days since last workout</div></div>
      </div>
      <div class="card upnext">
        <div class="eyebrow">Up next</div>
        <h3>${esc(day.name)}</h3>
        <div class="muted small">${esc(day.focus)} · ${day.exercises.length} exercises · ~60 min</div>
        <ul class="preview">${day.exercises.map((ex) => { const g = suggest(EX[ex.id]); return `<li><span>${esc(ex.name)} <span class="muted small">${ex.sets}×${ex.min === ex.max ? ex.min : ex.min + '–' + ex.max}${ex.perSide ? '/side' : ''}</span></span><span class="sug">${g.weight != null && g.kind !== 'first' ? fmtW(g.weight) + ' ' + unit() + (isAssisted(ex) ? ' asst' : '') : g.kind === 'first' ? 'new' : ''}</span></li>`; }).join('')}</ul>
        <button class="btn block" id="startBtn">Start ${esc(day.name.split('–')[0].trim())}</button>
      </div>
      <div class="card"><div class="muted small" style="margin-bottom:8px">Or pick a different day</div>
        <div class="daypick">${P.days.map((d) => `<button class="btn ghost" data-start="${d.id}">${d.id}<br><span class="small muted">${esc(d.name.split('–')[1] || '').trim()}</span></button>`).join('')}</div>
      </div>`;
    $$('.daypick .btn').forEach((b) => (b.style.minHeight = '58px'));
    $('#startBtn').addEventListener('click', () => startWorkout(day.id));
    $$('[data-start]').forEach((b) => b.addEventListener('click', () => startWorkout(b.dataset.start)));
  }

  function startWorkout(dayId) {
    unlockAudio();
    const day = dayById(dayId);
    const sets = {};
    day.exercises.forEach((e) => {
      const ex = EX[e.id];
      sets[ex.id] = Array.from({ length: ex.sets }, (_, i) => ({ w: '', r: '', rir: '', done: false, drop: !!(ex.dropLast && i === ex.sets - 1) }));
    });
    db.draft = { id: 's' + Date.now().toString(36), dayId, start: new Date().toISOString(), date: localDate(), notes: '', sets };
    save(); renderToday(); window.scrollTo(0, 0);
  }

  // Placeholder values (what an empty field means) for a set row
  function placeholders(ex, g, i, rows) {
    const row = rows[i];
    const n = rows.filter((r) => !r.drop).length;
    if (row.drop) return { w: g.dropWeight != null ? fmtW(g.dropWeight) : '', r: String(ex.max), rir: '0' };
    const wi = rows.slice(0, i).filter((r) => !r.drop).length;
    return { w: g.weight != null ? fmtW(g.weight) : '', r: String(g.targets[wi] ?? ex.min), rir: String(defaultRir(ex, wi, n)) };
  }

  function renderWorkout() {
    const d = db.draft, day = dayById(d.dayId);
    const sug = {}; day.exercises.forEach((e) => (sug[e.id] = suggest(EX[e.id])));
    $('#view').innerHTML = `
      <div class="wo-head">
        <div class="title"><b>${esc(day.name)}</b><span class="elapsed" id="elapsed">0:00</span></div>
        <button class="btn small danger" id="discardBtn">Discard</button>
        <button class="btn small" id="finishBtn">Finish</button>
      </div>
      <div class="card warmup"><h3>${esc(P.warmup.title)}</h3><ul>${P.warmup.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="muted small" style="margin-top:6px">${esc(P.warmup.note)}</div>${guideHtml('warmup')}</div>
      ${day.exercises.map((e) => exCard(EX[e.id], sug[e.id])).join('')}
      <div class="card"><h3>Notes</h3><textarea class="notes" id="notes" placeholder="How did it feel?">${esc(d.notes)}</textarea></div>
      <button class="btn block" id="finishBtn2">Finish workout</button>`;
    // One timer only, always reading the current workout (an old timer from a discarded workout caused flicker).
    clearInterval(elapsedT);
    const tick = () => { const el = $('#elapsed'); if (!el || !db.draft) { clearInterval(elapsedT); return; } el.textContent = clock((Date.now() - new Date(db.draft.start)) / 1000); };
    tick(); elapsedT = setInterval(tick, 1000);
    $('#discardBtn').addEventListener('click', () => { if (confirm('Discard this workout? Logged sets will be lost.')) { db.draft = null; save(); stopRest(); renderToday(); } });
    $('#finishBtn').addEventListener('click', finishWorkout);
    $('#finishBtn2').addEventListener('click', finishWorkout);
    $('#notes').addEventListener('input', (e) => { d.notes = e.target.value; save(); });
    const view = $('#view');
    view.oninput = (e) => {
      const inp = e.target.closest('.set-row input'); if (!inp) return;
      const row = inp.closest('.set-row'); const r = d.sets[row.dataset.ex][+row.dataset.i];
      r[inp.dataset.f] = inp.value; save();
    };
    view.onclick = (e) => {
      const chk = e.target.closest('.check');
      if (chk) return toggleSet(chk.closest('.set-row'), sug);
      const add = e.target.closest('[data-addset]');
      if (add) { const rows = d.sets[add.dataset.addset]; const dropAt = rows.findIndex((r) => r.drop); const nr = { w: '', r: '', rir: '', done: false, drop: false }; dropAt >= 0 ? rows.splice(dropAt, 0, nr) : rows.push(nr); save(); rerenderCard(add.dataset.addset, sug); return; }
      const rm = e.target.closest('[data-rmset]');
      if (rm) { const rows = d.sets[rm.dataset.rmset]; if (rows.length > 1) { const i = rows.map((r) => r.done).lastIndexOf(false); rows.splice(i >= 0 ? i : rows.length - 1, 1); save(); rerenderCard(rm.dataset.rmset, sug); } }
    };
  }

  function rerenderCard(exId, sug) { const old = $(`.ex-card[data-ex="${exId}"]`); const tmp = document.createElement('div'); tmp.innerHTML = exCard(EX[exId], sug[exId]); old.replaceWith(tmp.firstElementChild); }

  function exCard(ex, g) {
    const rows = db.draft.sets[ex.id] || [];
    const reps = `${ex.min === ex.max ? ex.min : ex.min + '–' + ex.max}${ex.perSide ? '/side' : ''}`;
    const chips = [`${ex.sets} × ${reps}`, `Rest ${ex.rest}s`, P.failureRules[ex.failure].label];
    if (ex.perHand) chips.push('per hand');
    const warn = isAssisted(ex) ? '<span class="chip warn">Assisted: lower = better</span>' : ex.dropLast ? '<span class="chip warn">Last set = drop set</span>' : '';
    const allDone = rows.length && rows.every((r) => r.done);
    return `<div class="card ex-card${allDone ? ' complete' : ''}" data-ex="${ex.id}">
      <h3>${esc(ex.name)}</h3>
      <div class="rx">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}${warn}</div>
      <div class="sugline">${g.last ? `Last: ${esc(g.last)} <span class="arrow">→</span> ` : ''}${esc(g.text)}</div>
      <div class="cue">${esc(ex.cue)}</div>
      ${guideHtml(ex.id)}
      <div class="sets-head"><span>Set</span><span>${isAssisted(ex) ? 'Assist' : unit()}${ex.perHand ? '/hand' : ''}</span><span>Reps</span><span>RIR</span><span></span></div>
      ${rows.map((r, i) => { const ph = placeholders(ex, g, i, rows); const label = r.drop ? 'DROP' : rows.slice(0, i + 1).filter((x) => !x.drop).length; return `<div class="set-row${r.done ? ' done' : ''}" data-ex="${ex.id}" data-i="${i}">
        <span class="n${r.drop ? ' drop' : ''}">${label}</span>
        <input data-f="w" inputmode="decimal" type="number" step="any" value="${esc(r.w)}" placeholder="${esc(ph.w || 'wt')}" aria-label="weight">
        <input data-f="r" inputmode="decimal" type="number" step="any" value="${esc(r.r)}" placeholder="${esc(ph.r)}" aria-label="reps">
        <input data-f="rir" inputmode="numeric" type="number" step="1" value="${esc(r.rir)}" placeholder="${esc(ph.rir)}" aria-label="reps in reserve">
        <button class="check" aria-label="complete set">✓</button></div>`; }).join('')}
      <div class="row"><button class="btn small ghost" data-addset="${ex.id}">+ Set</button><button class="btn small ghost" data-rmset="${ex.id}">− Set</button></div>
    </div>`;
  }

  function toggleSet(rowEl, sug) {
    unlockAudio();
    const exId = rowEl.dataset.ex, i = +rowEl.dataset.i, ex = EX[exId];
    const rows = db.draft.sets[exId], r = rows[i];
    if (r.done) { r.done = false; save(); rerenderCard(exId, sug); return; }
    const ph = placeholders(ex, sug[exId], i, rows);
    ['w', 'r', 'rir'].forEach((f) => { if (r[f] === '' || r[f] == null) r[f] = ph[f]; });
    if (r.w === '' && ex.type === 'bodyweight') r.w = '0';
    if (num(r.r) == null) { toast('Enter reps first'); return; }
    if (num(r.w) == null) { toast('Enter a weight first'); return; }
    r.done = true; save(); rerenderCard(exId, sug);
    startRest(ex.rest, ex.name);
  }

  function finishWorkout() {
    const d = db.draft, day = dayById(d.dayId);
    const sets = [];
    day.exercises.forEach((e) => (d.sets[e.id] || []).forEach((r) => {
      if (!r.done) return;
      const s = { ex: e.id, w: num(r.w) ?? 0, r: num(r.r) ?? 0, rir: num(r.rir) };
      if (r.drop) s.drop = true;
      sets.push(s);
    }));
    if (!sets.length) { if (confirm('No sets are checked off. Discard this workout?')) { db.draft = null; save(); stopRest(); renderToday(); } return; }
    const session = { id: d.id, date: d.date, dayId: d.dayId, start: d.start, end: new Date().toISOString(), notes: d.notes || '', sets };
    session.updated = Date.now();
    db.sessions.push(session);
    const prs = detectPRs(session);
    db.draft = null;
    db.settings.nextDay = (dayIndex(d.dayId) + 1) % P.days.length; db.settings.updated = Date.now();
    save(); stopRest();
    const vol = sets.reduce((a, s) => a + (isAssisted(EX[s.ex] || {}) ? 0 : s.w * s.r * (EX[s.ex] && EX[s.ex].perHand ? 2 : 1)), 0);
    const next = P.days[db.settings.nextDay];
    modal(`<h2>Workout saved 💪</h2>
      <div class="tiles">
        <div class="tile"><div class="val">${fmtDur(new Date(session.end) - new Date(session.start))}</div><div class="lbl">Duration</div></div>
        <div class="tile"><div class="val">${sets.length}</div><div class="lbl">Sets</div></div>
        <div class="tile"><div class="val">${Math.round(vol).toLocaleString()}</div><div class="lbl">Volume (${unit()})</div></div>
        <div class="tile"><div class="val">${prs.length}</div><div class="lbl">PRs</div></div>
      </div>
      ${prs.length ? `<h3>🏆 New PRs</h3><ul class="prs">${prs.map((p) => `<li><b>${esc(p.name)}</b><br><span class="small">${esc(p.text)}</span></li>`).join('')}</ul>` : '<p class="muted">No PRs this time. Consistency is the PR.</p>'}
      <p>Up next: <b>${esc(next.name)}</b></p>
      <button class="btn block" data-close>Done</button>`);
    renderToday();
    if (db.settings.syncUrl) pushSheet(true);
    ghSync(true);
  }

  // ---------- HISTORY ----------
  const exName = (id) => (EX[id] ? EX[id].name : id);
  function groupSets(sets) { const g = []; sets.forEach((s) => { let x = g.find((y) => y.ex === s.ex); if (!x) g.push((x = { ex: s.ex, sets: [] })); x.sets.push(s); }); return g; }
  function renderHistory() {
    const list = sortedSessions().reverse();
    $('#view').innerHTML = `<h2>History <span class="muted small">${list.length} sessions</span></h2>` + (list.length ? list.map((s) => {
      const day = dayById(s.dayId);
      const dur = s.start && s.end ? fmtDur(new Date(s.end) - new Date(s.start)) : '';
      return `<details class="sess" data-id="${esc(s.id)}"><summary><span><b>${esc(day ? day.name : s.dayId)}</b><br><span class="muted small">${fmtDate(s.date)}${dur ? ' · ' + dur : ''} · ${s.sets.length} sets</span></span><span class="muted">▾</span></summary>
        <div class="body">${s.notes ? `<div class="muted small" style="margin-bottom:6px">📝 ${esc(s.notes)}</div>` : ''}
        ${groupSets(s.sets).map((g) => `<div class="exlog"><b>${esc(exName(g.ex))}</b><span class="sets">${g.sets.map(setStr).join(', ')}</span></div>`).join('')}
        <div class="row" style="margin-top:10px"><button class="btn small ghost" data-edit="${esc(s.id)}">Edit</button><button class="btn small danger" data-del="${esc(s.id)}">Delete</button></div></div></details>`;
    }).join('') : '<div class="card muted">No workouts yet.</div>');
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => {
      if (!confirm('Delete this session?')) return;
      db.sessions = db.sessions.filter((s) => s.id !== b.dataset.del); if (!db.deleted.includes(b.dataset.del)) db.deleted.push(b.dataset.del); save(); renderHistory(); toast('Session deleted'); ghSync(true);
    }));
    $$('[data-edit]').forEach((b) => b.addEventListener('click', () => editSession(b.dataset.edit)));
  }
  function editSession(id) {
    const s = db.sessions.find((x) => x.id === id);
    const el = $(`details[data-id="${CSS.escape(id)}"] .body`);
    el.innerHTML = `<div class="field"><label>Date</label><input type="date" id="edDate" value="${esc(s.date)}"></div>
      <div class="field"><label>Notes</label><input id="edNotes" value="${esc(s.notes)}"></div>
      ${groupSets(s.sets).map((g) => `<div class="exlog"><b>${esc(exName(g.ex))}</b><div class="muted small edit-set"><span>${unit()}</span><span>reps</span><span>RIR</span><span></span></div>
        ${g.sets.map((x) => `<div class="edit-set" data-set="${s.sets.indexOf(x)}"><input data-f="w" type="number" step="any" value="${fmtW(x.w)}"><input data-f="r" type="number" step="any" value="${fmtW(x.r)}"><input data-f="rir" type="number" step="1" value="${x.rir ?? ''}"><button class="btn small ghost" data-rm>✕</button></div>`).join('')}</div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn small" id="edSave">Save</button><button class="btn small ghost" id="edCancel">Cancel</button></div>`;
    $$('[data-rm]', el).forEach((b) => b.addEventListener('click', () => b.closest('.edit-set').remove()));
    $('#edCancel').addEventListener('click', renderHistory);
    $('#edSave').addEventListener('click', () => {
      const kept = $$('.edit-set[data-set]', el).map((row) => { const o = Object.assign({}, s.sets[+row.dataset.set]); $$('input', row).forEach((i) => { o[i.dataset.f] = num(i.value); }); if (o.w == null) o.w = 0; return o; }).filter((o) => o.r != null);
      s.sets = kept; s.date = $('#edDate').value || s.date; s.notes = $('#edNotes').value; s.updated = Date.now(); save(); renderHistory(); toast('Session updated'); ghSync(true);
    });
  }

  // ---------- PROGRESS ----------
  let progressEx = null;
  function renderProgress() {
    const logged = new Set(db.sessions.flatMap((s) => s.sets.map((x) => x.ex)));
    if (!progressEx || !EX[progressEx]) progressEx = [...logged][0] || P.days[0].exercises[0].id;
    const opts = P.days.map((d) => `<optgroup label="${esc(d.name)}">${d.exercises.map((e) => `<option value="${e.id}"${e.id === progressEx ? ' selected' : ''}>${esc(e.name)}${logged.has(e.id) ? '' : ' (no data)'}</option>`).join('')}</optgroup>`).join('');
    const ex = EX[progressEx];
    const hist = exHistory(ex.id);
    const points = hist.map((h) => {
      const v = h.sets.filter((s) => s.r > 0);
      const ws = v.filter((s) => !s.drop);
      return {
        date: h.session.date,
        e1: v.length && !isAssisted(ex) ? Math.max(...v.map((s) => e1rm(s.w, s.r))) : null,
        top: ws.length ? (isAssisted(ex) ? Math.min(...ws.map((s) => s.w)) : Math.max(...ws.map((s) => s.w))) : null,
        reps: v.length ? Math.max(...v.map((s) => s.r)) : null,
        sets: h.sets
      };
    });
    let series, yLabel;
    if (isAssisted(ex)) { series = [{ key: 'top', name: 'Assistance (lower is better)', color: 'var(--accent)' }]; yLabel = `${unit()} assist`; }
    else if (ex.type === 'bodyweight') { series = [{ key: 'reps', name: 'Best set reps', color: 'var(--accent)' }]; yLabel = 'reps'; }
    else { series = [{ key: 'e1', name: 'Est. 1RM (Epley)', color: 'var(--accent)' }, { key: 'top', name: 'Top working weight', color: 'var(--series2)', dash: true }]; yLabel = unit(); }

    $('#view').innerHTML = `
      <h2>Progress</h2>
      <select class="picker" id="exPick" aria-label="Exercise">${opts}</select>
      <div class="card" style="margin-top:12px">
        <h3>${esc(ex.name)}</h3>
        ${isAssisted(ex) ? '<div class="chip warn" style="display:inline-block;margin-bottom:6px">Lower is better</div>' : ''}
        ${series.length > 1 ? `<div class="legend">${series.map((s) => `<span><span class="sw${s.dash ? ' dash' : ''}" style="border-color:${s.color}"></span>${esc(s.name)}</span>`).join('')}</div>` : `<div class="legend">${esc(series[0].name)}</div>`}
        ${points.length ? lineChart(points, series, yLabel) : '<div class="muted">No sessions logged for this exercise yet.</div>'}
      </div>
      <div class="card"><h3>Recent sessions</h3>${points.length ? `<table><thead><tr><th>Date</th><th>Sets</th>${isAssisted(ex) || ex.type === 'bodyweight' ? '' : '<th class="num">e1RM</th>'}</tr></thead><tbody>
        ${points.slice(-8).reverse().map((p) => `<tr><td>${fmtDate(p.date)}</td><td>${p.sets.map(setStr).join(', ')}</td>${isAssisted(ex) || ex.type === 'bodyweight' ? '' : `<td class="num">${p.e1 ? fmtW(Math.round(p.e1)) : '–'}</td>`}</tr>`).join('')}</tbody></table>` : '<div class="muted">–</div>'}</div>
      <div class="card"><h3>All-time bests</h3>${bestsTable()}</div>
      <div class="card"><h3>Sessions per week</h3><div class="legend">Last 12 weeks · dashed line = goal (${db.settings.weeklyGoal})</div>${weeklyChart()}</div>`;
    $('#exPick').addEventListener('change', (e) => { progressEx = e.target.value; renderProgress(); });
    wireCharts();
  }

  function bestsTable() {
    const rows = [];
    P.days.forEach((d) => d.exercises.forEach((e) => {
      const ex = EX[e.id];
      const all = db.sessions.flatMap((s) => s.sets.filter((x) => x.ex === e.id && x.r > 0).map((x) => Object.assign({ date: s.date }, x)));
      if (!all.length) return;
      let best, val;
      if (isAssisted(ex)) { const q = all.filter((x) => x.r >= ex.min); best = (q.length ? q : all).reduce((a, b) => (b.w < a.w ? b : a)); val = `${fmtW(best.w)} assist × ${fmtW(best.r)}`; }
      else if (ex.type === 'bodyweight') { best = all.reduce((a, b) => (b.r > a.r ? b : a)); val = `${fmtW(best.r)} reps`; }
      else { best = all.reduce((a, b) => (e1rm(b.w, b.r) > e1rm(a.w, a.r) ? b : a)); val = `${fmtW(best.w)} × ${fmtW(best.r)} <span class="muted">(e1RM ${Math.round(e1rm(best.w, best.r))})</span>`; }
      rows.push(`<tr><td>${esc(ex.name)}</td><td>${val}</td><td class="num muted">${fmtDate(best.date).replace(/^\w+, /, '')}</td></tr>`);
    }));
    return rows.length ? `<table><thead><tr><th>Exercise</th><th>Best</th><th class="num">Date</th></tr></thead><tbody>${rows.join('')}</tbody></table>` : '<div class="muted">Log a workout to see bests.</div>';
  }

  // Hand-rolled SVG charts. Single y-axis in one unit; hover crosshair + tooltip.
  const W_ = 340, H_ = 200, M = { l: 38, r: 12, t: 12, b: 26 };
  function niceTicks(min, max, n = 4) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const t = []; for (let v = lo; v <= hi + 1e-9; v += step) t.push(Math.round(v * 100) / 100);
    return t;
  }
  const chartData = {};
  function lineChart(points, series, yLabel) {
    const id = 'c' + Math.random().toString(36).slice(2, 8);
    const vals = points.flatMap((p) => series.map((s) => p[s.key])).filter((v) => v != null);
    const ticks = niceTicks(Math.min(...vals), Math.max(...vals));
    const y0 = ticks[0], y1 = ticks[ticks.length - 1];
    // Sessions are evenly spaced (one step per session), so same-day sessions don't collide.
    const n = points.length, pad = 10;
    const x = (i) => (n === 1 ? (M.l + W_ - M.r) / 2 : M.l + pad + (i / (n - 1)) * (W_ - M.l - M.r - 2 * pad));
    const y = (v) => M.t + (1 - (v - y0) / (y1 - y0)) * (H_ - M.t - M.b);
    const xs = points.map((p, i) => x(i));
    const xt = n === 1 || points[0].date === points[n - 1].date ? [0] : [0, n - 1];
    let svg = `<svg viewBox="0 0 ${W_} ${H_}" role="img" aria-label="${esc(series.map((s) => s.name).join(' and '))} over time">`;
    svg += `<g class="grid">${ticks.map((t) => `<line x1="${M.l}" x2="${W_ - M.r}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}</g>`;
    svg += `<g class="axis">${ticks.map((t) => `<text x="${M.l - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      <text x="${M.l}" y="${M.t - 2}" font-size="10">${esc(yLabel)}</text>
      ${xt.map((i) => `<text x="${xt.length > 1 ? x(i) : (M.l + W_ - M.r) / 2}" y="${H_ - 6}" text-anchor="${xt.length > 1 ? (i === 0 ? 'start' : 'end') : 'middle'}">${fmtDate(points[i].date).replace(/^\w+, /, '')}${xt.length === 1 && n > 1 ? ` · ${n} sessions` : ''}</text>`).join('')}</g>`;
    series.forEach((s) => {
      const pts = points.map((p, i) => (p[s.key] == null ? null : [xs[i], y(p[s.key])])).filter(Boolean);
      if (pts.length > 1) svg += `<path d="M${pts.map((p) => p.join(',')).join('L')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
      svg += pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${s.color}" stroke="var(--surface)" stroke-width="2"/>`).join('');
    });
    svg += `<line class="xhair" x1="0" x2="0" y1="${M.t}" y2="${H_ - M.b}" stroke="var(--muted)" stroke-width="1" visibility="hidden"/>`;
    svg += `<rect class="hit" x="${M.l}" y="0" width="${W_ - M.l - M.r}" height="${H_}" fill="transparent"/></svg>`;
    chartData[id] = { type: 'line', xs, tips: points.map((p) => `<b>${fmtDate(p.date)}</b><br>${series.map((s) => `${esc(s.name)}: ${p[s.key] == null ? '–' : fmtW(Math.round(p[s.key] * 10) / 10)}`).join('<br>')}`) };
    return `<div class="chart-wrap" data-chart="${id}">${svg}<div class="tip hidden"></div></div>`;
  }
  function weeklyChart() {
    const wc = weekCounts(), goal = db.settings.weeklyGoal || 3;
    const weeks = []; const d = weekStart(new Date()); d.setDate(d.getDate() - 77);
    for (let i = 0; i < 12; i++) { weeks.push({ k: localDate(d), n: wc[localDate(d)] || 0 }); d.setDate(d.getDate() + 7); }
    const maxV = Math.max(goal + 1, ...weeks.map((w) => w.n));
    const id = 'c' + Math.random().toString(36).slice(2, 8);
    const H = 160, bw = (W_ - M.l - M.r) / 12, y = (v) => M.t + (1 - v / maxV) * (H - M.t - M.b);
    let svg = `<svg viewBox="0 0 ${W_} ${H}" role="img" aria-label="Sessions per week, last 12 weeks">`;
    const ticks = Array.from({ length: maxV + 1 }, (_, i) => i).filter((v) => maxV <= 6 || v % 2 === 0);
    svg += `<g class="grid">${ticks.map((t) => `<line x1="${M.l}" x2="${W_ - M.r}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}</g>`;
    svg += `<g class="axis">${ticks.map((t) => `<text x="${M.l - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      <text x="${M.l + bw / 2}" y="${H - 6}" text-anchor="start">${fmtDate(weeks[0].k).replace(/^\w+, /, '')}</text><text x="${W_ - M.r}" y="${H - 6}" text-anchor="end">This week</text></g>`;
    weeks.forEach((w, i) => {
      if (!w.n) return;
      const x0 = M.l + i * bw + 2, h = y(0) - y(w.n), top = y(w.n), wd = bw - 4, r = Math.min(4, wd / 2, h);
      svg += `<path d="M${x0},${y(0)} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + wd - r} Q${x0 + wd},${top} ${x0 + wd},${top + r} V${y(0)} Z" fill="var(--accent)"${w.n >= goal ? '' : ' fill-opacity=".55"'}/>`;
    });
    svg += `<line x1="${M.l}" x2="${W_ - M.r}" y1="${y(goal)}" y2="${y(goal)}" stroke="var(--gold)" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${W_ - M.r}" y="${y(goal) - 4}" text-anchor="end" fill="var(--gold)" font-size="10">goal ${goal}</text>`;
    svg += weeks.map((w, i) => `<rect class="bhit" data-i="${i}" x="${M.l + i * bw}" y="${M.t}" width="${bw}" height="${H - M.t - M.b}" fill="transparent"/>`).join('') + '</svg>';
    chartData[id] = { type: "bar", tips: weeks.map((w) => `<b>Week of ${fmtDate(w.k).replace(/^\w+, /, '')}</b><br>${w.n} session${w.n === 1 ? '' : 's'}${w.n >= goal ? ' ✓ goal met' : ''}`), bw, n: 12 };
    return `<div class="chart-wrap" data-chart="${id}">${svg}<div class="tip hidden"></div></div>`;
  }
  function wireCharts() {
    $$('[data-chart]').forEach((wrap) => {
      const cd = chartData[wrap.dataset.chart], svg = $('svg', wrap), tip = $('.tip', wrap);
      const show = (clientX) => {
        const rect = svg.getBoundingClientRect(), scale = rect.width / W_, vx = (clientX - rect.left) / scale;
        let i, px;
        if (cd.type === 'line') { i = cd.xs.reduce((b, v, j) => (Math.abs(v - vx) < Math.abs(cd.xs[b] - vx) ? j : b), 0); px = cd.xs[i]; const xh = $('.xhair', svg); xh.setAttribute('x1', px); xh.setAttribute('x2', px); xh.setAttribute('visibility', 'visible'); }
        else { i = Math.max(0, Math.min(cd.n - 1, Math.floor((vx - M.l) / cd.bw))); px = M.l + (i + 0.5) * cd.bw; }
        tip.innerHTML = cd.tips[i]; tip.classList.remove('hidden');
        tip.style.left = `${Math.min(rect.width - 70, Math.max(70, px * scale))}px`; tip.style.top = `${M.t * scale + 4}px`;
      };
      const hide = () => { tip.classList.add('hidden'); const xh = $('.xhair', svg); if (xh) xh.setAttribute('visibility', 'hidden'); };
      svg.addEventListener('pointermove', (e) => show(e.clientX));
      svg.addEventListener('pointerdown', (e) => show(e.clientX));
      svg.addEventListener('pointerleave', hide);
    });
  }

  // ---------- PLAN ----------
  function renderPlan() {
    $('#view').innerHTML = `<h2>${esc(P.name)}</h2>
      <div class="card"><h3>How it works</h3><p class="small">Rotation, not weekdays: A → B → C → D → A… The app always shows what's up next, so a missed day never breaks the plan. Weekly goal: ${db.settings.weeklyGoal} sessions.</p>
      <h3>Double progression</h3><ul class="small">
        <li>Every working set at the <b>top</b> of the rep range → go up one increment next time.</li>
        <li>Inside the range → keep the weight, beat last time by +1 rep.</li>
        <li>Below the <b>bottom</b> for 2 sessions in a row → drop one increment.</li>
        <li>Stalled 3 sessions (same weight, no rep gain) → deload ~10% or swap to a variation.</li>
        <li><b>Assisted</b> lifts: the number is assistance, so lower = progress. The logic is inverted.</li>
        <li><b>Bodyweight</b>: progress on reps; at the top, add load or slow the tempo.</li>
        <li><b>Drop sets</b> (marked DROP) don't count toward progression.</li>
        <li>Dumbbell weights are per hand.</li></ul>
      <h3>Proximity to failure (RIR = reps in reserve)</h3><ul class="small">${Object.values(P.failureRules).map((f) => `<li><b>${esc(f.label)}:</b> ${esc(f.detail)}</li>`).join('')}</ul></div>
      <div class="card warmup"><h3>Every day: ${esc(P.warmup.title)}</h3><ul>${P.warmup.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${guideHtml('warmup')}</div>
      ${P.days.map((d) => `<div class="card"><h3>${esc(d.name)} <span class="muted small">${esc(d.focus)}</span></h3>${d.exercises.map((e) => { const ex = EX[e.id]; return `<div class="plan-ex"><b>${esc(ex.name)}</b><div class="meta">${ex.sets} × ${ex.min === ex.max ? ex.min : ex.min + '–' + ex.max}${ex.perSide ? '/side' : ''} · rest ${ex.rest}s · +${ex.inc ? fmtW(ex.inc) + ' ' + unit() + (ex.perHand ? '/hand' : '') : 'reps'}${isAssisted(ex) ? ' (assisted: lower = better)' : ''} · ${esc(P.failureRules[ex.failure].label)}</div><div class="meta"><i>${esc(ex.cue)}</i></div>${guideHtml(ex.id)}</div>`; }).join('')}</div>`).join('')}
      <p class="muted small">Chest volume: Day A 9 sets + Day D 9 sets = 18/week. Edit the program in <code>program.js</code>. Exercise photos: free-exercise-db (public domain).</p>`;
  }

  // ---------- SETTINGS ----------
  function renderSettings() {
    const s = db.settings;
    $('#view').innerHTML = `<h2>Settings</h2>
      <div class="card">
        <div class="field"><label>Weekly goal (sessions)</label><select id="goal">${[2, 3, 4, 5, 6].map((n) => `<option${n === s.weeklyGoal ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="field"><label>Units (label only, no conversion)</label><select id="unit">${['lb', 'kg'].map((u) => `<option${u === s.unit ? ' selected' : ''}>${u}</option>`).join('')}</select></div>
        <div class="field"><label>Next day in rotation</label><select id="nextDay">${P.days.map((d, i) => `<option value="${i}"${i === s.nextDay ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>
      </div>
      <div class="card"><h3>Backup</h3><p class="muted small">Export everything as JSON. Import merges by session id.</p>
        <div class="row"><button class="btn small" id="exportBtn">Export JSON</button><label class="btn small ghost" style="display:inline-flex;align-items:center">Import JSON<input type="file" id="importFile" accept="application/json,.json" hidden></label></div></div>
      <div class="card"><h3>GitHub backup</h3><p class="muted small">Saves your full history to a file in a <b>private</b> GitHub repository, and loads it on any device you set up. Syncs when the app opens and after every change. See the README for the 2-minute setup.</p>
        <div class="field"><label>Private repository (owner/name)</label><input id="ghRepo" placeholder="dr-gorb/lift-log-data" value="${esc(s.ghRepo)}" autocapitalize="off" autocorrect="off" spellcheck="false"></div>
        <div class="field"><label>Access token (fine-grained, Contents: read and write on that repository only)</label><input id="ghToken" type="password" value="${esc(s.ghToken)}" autocomplete="off"></div>
        <div class="row"><button class="btn small" id="ghSyncBtn">Sync now</button></div>
        <p class="muted small" id="ghStatus">${s.ghLastSync ? 'Last synced: ' + new Date(s.ghLastSync).toLocaleString() : 'Not set up'}</p></div>
      <div class="card"><h3>Google Sheet sync (optional)</h3><p class="muted small">See the README for the 4-step Apps Script setup.</p>
        <div class="field"><label>Web app URL</label><input id="syncUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(s.syncUrl)}"></div>
        <div class="field"><label>Token</label><input id="syncToken" type="password" value="${esc(s.syncToken)}"></div>
        <div class="row"><button class="btn small" id="pushBtn">Push to Sheet</button><button class="btn small ghost" id="pullBtn">Pull from Sheet</button></div>
        <p class="muted small" id="syncStatus">${s.lastSync ? 'Last sync: ' + new Date(s.lastSync).toLocaleString() : 'Never synced'}</p></div>
      <div class="card"><h3>Danger zone</h3><button class="btn small danger" id="resetBtn">Reset all data</button></div>
      <p class="muted small">Lift Log version 8 · data is stored on this device, plus your GitHub backup or Sheet if set.</p>`;
    // Save on every keystroke/paste too: on iPhone, tapping a button right after pasting may not fire 'change'.
    const bind = (id, fn) => ['change', 'input'].forEach((ev) => $('#' + id).addEventListener(ev, (e) => { fn(e.target.value); save(); }));
    bind('goal', (v) => { s.weeklyGoal = +v; s.updated = Date.now(); });
    bind('unit', (v) => { s.unit = v; s.updated = Date.now(); });
    bind('nextDay', (v) => { s.nextDay = +v; s.updated = Date.now(); });
    bind('ghRepo', (v) => (s.ghRepo = v.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '')));
    bind('ghToken', (v) => (s.ghToken = v.trim()));
    const readGh = () => { s.ghRepo = $('#ghRepo').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, ''); s.ghToken = $('#ghToken').value.trim(); save(); };
    $('#ghSyncBtn').addEventListener('click', () => { readGh(); ghSync(false); });
    bind('syncUrl', (v) => (s.syncUrl = v.trim()));
    bind('syncToken', (v) => (s.syncToken = v.trim()));
    $('#exportBtn').addEventListener('click', exportJSON);
    $('#importFile').addEventListener('change', importJSON);
    const readSheet = () => { s.syncUrl = $('#syncUrl').value.trim(); s.syncToken = $('#syncToken').value.trim(); save(); };
    $('#pushBtn').addEventListener('click', () => { readSheet(); pushSheet(false); });
    $('#pullBtn').addEventListener('click', () => { readSheet(); pullSheet(); });
    $('#resetBtn').addEventListener('click', () => {
      if (!confirm('Reset ALL data on this device? Your GitHub backup is not touched, and it will load again on the next sync.')) return;
      if (!confirm('Really? Export a backup first if unsure. This cannot be undone.')) return;
      const keep = { ghRepo: db.settings.ghRepo, ghToken: db.settings.ghToken }; localStorage.removeItem(KEY); load(); Object.assign(db.settings, keep, { nextDay: 0, ghLastSync: null }); save(); toast('Data on this device reset'); renderSettings();
    });
  }
  function exportJSON() {
    const blob = new Blob([JSON.stringify({ app: 'lift-log', version: 1, exported: new Date().toISOString(), sessions: db.sessions, settings: Object.assign({}, db.settings, { syncToken: '' }) }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `lift-log-${localDate()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function mergeSessions(incoming) {
    let added = 0, updated = 0;
    incoming.forEach((s) => { if (!s || !s.id || !Array.isArray(s.sets)) return; const i = db.sessions.findIndex((x) => x.id === s.id); if (i >= 0) { db.sessions[i] = s; updated++; } else { db.sessions.push(s); added++; } });
    save(); return { added, updated };
  }
  function importJSON(e) {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((t) => { const data = JSON.parse(t); const r = mergeSessions(data.sessions || []); toast(`Imported: ${r.added} new, ${r.updated} updated`); }).catch(() => toast('Could not read that file'));
  }

  // ---------- Google Sheet sync ----------
  const COLS = ['session_id', 'date', 'day_id', 'day_name', 'exercise_id', 'exercise', 'set', 'weight', 'reps', 'rir', 'start', 'end', 'notes'];
  function toRows() {
    const rows = [];
    sortedSessions().forEach((s) => s.sets.forEach((x, i) => rows.push([s.id, s.date, s.dayId, (dayById(s.dayId) || {}).name || '', x.ex, exName(x.ex) + (x.drop ? ' (drop)' : ''), i + 1, x.w, x.r, x.rir ?? '', s.start || '', s.end || '', s.notes || ''])));
    return rows;
  }
  function fromRows(rows) {
    const m = {};
    rows.forEach((r) => {
      const o = Array.isArray(r) ? Object.fromEntries(COLS.map((c, i) => [c, r[i]])) : r;
      if (!o.session_id) return;
      const s = m[o.session_id] || (m[o.session_id] = { id: String(o.session_id), date: String(o.date).slice(0, 10), dayId: o.day_id, start: o.start || '', end: o.end || '', notes: o.notes || '', sets: [] });
      const set = { ex: o.exercise_id, w: num(o.weight) ?? 0, r: num(o.reps) ?? 0, rir: num(o.rir), _n: Number(o.set) || s.sets.length + 1 };
      if (/\(drop\)$/.test(o.exercise || '')) set.drop = true;
      s.sets.push(set);
    });
    return Object.values(m).map((s) => { s.sets.sort((a, b) => a._n - b._n).forEach((x) => delete x._n); return s; });
  }
  function setSyncStatus(t) { const el = $('#syncStatus'); if (el) el.textContent = t; }
  async function pushSheet(auto) {
    const s = db.settings; if (!s.syncUrl) return toast('Add your Sheet URL first');
    try {
      setSyncStatus('Pushing…');
      const res = await fetch(s.syncUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: s.syncToken, columns: COLS, rows: toRows() }) });
      const j = await res.json(); if (!j.ok) throw new Error(j.error || 'failed');
      s.lastSync = new Date().toISOString(); save(); setSyncStatus('Last sync: ' + new Date(s.lastSync).toLocaleString()); toast(`Pushed ${j.rows} rows to Sheet`);
    } catch (e) { setSyncStatus('Sync failed: ' + e.message); if (!auto) toast('Push failed: ' + e.message); else toast('Saved locally; Sheet sync failed'); }
  }
  async function pullSheet() {
    const s = db.settings; if (!s.syncUrl) return toast('Add your Sheet URL first');
    try {
      setSyncStatus('Pulling…');
      const res = await fetch(`${s.syncUrl}${s.syncUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(s.syncToken)}`);
      const j = await res.json(); if (!j.ok) throw new Error(j.error || 'failed');
      const r = mergeSessions(fromRows(j.rows || []));
      s.lastSync = new Date().toISOString(); save(); setSyncStatus('Last sync: ' + new Date(s.lastSync).toLocaleString()); toast(`Pulled: ${r.added} new, ${r.updated} updated`);
    } catch (e) { setSyncStatus('Pull failed: ' + e.message); toast('Pull failed: ' + e.message); }
  }

  // ---------- GitHub backup ----------
  // The whole log lives in one JSON file in a private repo, read and written with the GitHub Contents API.
  // Merge rule: union of sessions by id; when both sides have a session, the later `updated` wins;
  // ids in `deleted` (from either side) are removed. Settings: the later `updated` wins.
  const b64encode = (str) => { const bytes = new TextEncoder().encode(str); let bin = ''; bytes.forEach((b) => (bin += String.fromCharCode(b))); return btoa(bin); };
  const b64decode = (b64) => { const bin = atob(b64.replace(/\s/g, '')); return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))); };
  const SYNCED_SETTINGS = ['weeklyGoal', 'unit', 'nextDay'];
  function mergeRemote(remote) {
    const byId = {};
    (remote.sessions || []).forEach((x) => { if (x && x.id) byId[x.id] = x; });
    db.sessions.forEach((x) => { const r = byId[x.id]; if (!r || (x.updated || 0) >= (r.updated || 0)) byId[x.id] = x; });
    if ((remote.sessions || []).length) db.firstRun = false; // history came from GitHub: skip the welcome screen
    const del = [...new Set([...(db.deleted || []), ...(remote.deleted || [])])];
    db.deleted = del;
    db.sessions = Object.values(byId).filter((x) => !del.includes(x.id));
    const rs = remote.settings || {};
    if ((rs.updated || 0) > (db.settings.updated || 0)) { SYNCED_SETTINGS.forEach((k) => { if (rs[k] != null) db.settings[k] = rs[k]; }); db.settings.updated = rs.updated; }
  }
  const ghPayload = () => JSON.stringify({ app: 'lift-log', version: 1, saved: new Date().toISOString(), settings: Object.assign({ updated: db.settings.updated || 0 }, ...SYNCED_SETTINGS.map((k) => ({ [k]: db.settings[k] }))), deleted: db.deleted, sessions: sortedSessions() }, null, 1);
  function setGhStatus(t) { const el = $('#ghStatus'); if (el) el.textContent = t; }
  let ghBusy = null;
  function ghSync(quiet) {
    const s = db.settings;
    if (!s.ghRepo || !s.ghToken) { if (!quiet) toast(!s.ghRepo ? 'Enter the repository, like dr-gorb/lift-log-data' : 'Paste your token first'); return Promise.resolve(false); }
    if (!navigator.onLine) { setGhStatus('Offline: will sync when you are back online'); return Promise.resolve(false); }
    if (ghBusy) return ghBusy.then(() => ghSync(quiet));
    const url = `https://api.github.com/repos/${s.ghRepo}/contents/${encodeURIComponent(s.ghPath || 'lift-log.json')}`;
    const headers = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${s.ghToken}`, 'X-GitHub-Api-Version': '2022-11-28' };
    const attempt = async (tries) => {
      const before = JSON.stringify([db.sessions, db.deleted, SYNCED_SETTINGS.map((k) => db.settings[k])]);
      const res = await fetch(url, { headers, cache: 'no-store' });
      let sha;
      if (res.status === 200) { const j = await res.json(); sha = j.sha; mergeRemote(JSON.parse(b64decode(j.content || '') || '{}')); }
      else if (res.status !== 404) throw new Error(res.status === 401 ? 'token rejected' : res.status === 403 ? 'token lacks access to this repository' : `GitHub error ${res.status}`);
      else if (tries === 2) { const r = await fetch(`https://api.github.com/repos/${s.ghRepo}`, { headers, cache: 'no-store' }); if (!r.ok) throw new Error('repository not found, or the token cannot see it'); }
      save();
      const body = { message: `Lift Log sync ${new Date().toISOString()}`, content: b64encode(ghPayload()) };
      if (sha) body.sha = sha;
      const put = await fetch(url, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, headers), body: JSON.stringify(body) });
      if ((put.status === 409 || put.status === 422) && tries > 0) return attempt(tries - 1); // someone else saved in between: merge again
      if (!put.ok) throw new Error(put.status === 403 || put.status === 404 ? 'token cannot write to this repository' : `GitHub error ${put.status}`);
      return before !== JSON.stringify([db.sessions, db.deleted, SYNCED_SETTINGS.map((k) => db.settings[k])]);
    };
    setGhStatus('Syncing…');
    ghBusy = attempt(2).then((changed) => {
      s.ghLastSync = new Date().toISOString(); save();
      setGhStatus('Last synced: ' + new Date(s.ghLastSync).toLocaleString());
      if (!quiet) toast('Synced with GitHub');
      if (changed && !db.draft && !document.querySelector('#view input:focus')) route(); // show what came in from another device
      return true;
    }).catch((e) => { setGhStatus('Sync failed: ' + e.message); if (!quiet || /token|repository/.test(e.message)) toast('GitHub sync failed: ' + e.message); return false; })
      .finally(() => { ghBusy = null; });
    return ghBusy;
  }
  window.addEventListener('online', () => ghSync(true));

  // ---------- Boot ----------
  load();
  route();
  ghSync(true);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // When an app update installs, reload once so the new version shows right away (a live workout is kept in the draft).
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // Expose a tiny API for tests/debugging.
  window.LiftLog = { suggest: (id) => suggest(EX[id]), stats, db: () => db, detectPRs, analyse: (id, sets) => analyse(EX[id], sets), ghSync };
})();
