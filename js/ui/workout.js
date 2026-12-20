// "Today's Case" workout logging: tap = done at target, hold (or Edit mode) = change number,
// 90-sec rest timer between sets, CASE CLOSED stamp + thud on finish (PRD 6.3, 6.10).
import { h, modal, pressable, toast } from './dom.js';
import { getWorkout, closeWorkout, allSetsDone } from '../logic/workouts.js';
import { dayInfo } from '../logic/schedule.js';
import { pretty } from '../logic/dates.js';
import { thud, beep } from './sound.js';
import { icon } from '../art/icons.js';
import { toCanvas } from '../art/pixel.js';

export const REST_SECONDS = 90;
let timer = null;

function unitLabel(e, v) {
  if (v == null) return e.unit === 'min' && e.slot === 'mile' ? 'time' : 'max';
  if (e.unit === 'sec') return `${v}s`;
  if (e.unit === 'mi') return `${v} mi`;
  if (e.unit === 'min') return e.slot === 'mile' ? fmtTime(v) : `${v} min`;
  if (e.unit === 'round') return '✓';
  return String(v);
}
export function fmtTime(sec) { sec = Math.round(sec); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }

export function render(el, ctx, opts) {
  const date = opts.date;
  const s = ctx.state;
  const info = dayInfo(date);
  let w = getWorkout(s, date);
  let editMode = false;
  const persist = () => { s.workouts[date] = w; ctx.save(); };

  const head = h('div', { class: 'row between' },
    h('button', { class: 'btn sm ghost', id: 'case-back', onclick: () => ctx.go('today') }, '◀ Back'),
    w.closed ? h('span', { class: 'tag amber' }, 'Case closed') : h('button', { class: 'btn sm ghost', id: 'edit-mode', onclick: e => {
      editMode = !editMode; e.target.textContent = editMode ? 'Done editing' : 'Edit numbers'; e.target.classList.toggle('primary', editMode);
    } }, 'Edit numbers'));
  const title = h('div', { class: 'row', style: { marginTop: '12px' } },
    toCanvas(icon(info.type === 'run' ? 'run' : 'strength'), 2),
    h('div', {}, h('h1', { style: { margin: 0 } }, `Case: ${info.label}`),
      h('div', { class: 'small muted' }, `${pretty(date)} · Week ${info.week} · Phase ${info.phase.n}: ${info.phase.name}${info.lightWeek ? ' · lighter week' : ''}`)));
  const list = h('div', { id: 'exercises' });
  const closeBtn = h('button', { class: 'btn primary block', id: 'close-case', style: { marginTop: '14px' }, onclick: () => finish() }, 'Close the case');
  const hint = h('p', { class: 'small muted', style: { textAlign: 'center' } }, 'Tap a set when it’s done. Hold a set (or use Edit numbers) to change reps or seconds.');
  el.append(head, title, hint, list, w.closed ? h('p', { class: 'amber px small', style: { textAlign: 'center', marginTop: '16px' } }, 'Case closed. Good work.') : closeBtn);

  function draw() {
    list.innerHTML = '';
    w.exercises.forEach((e, ei) => {
      const targetTxt = e.sets[0].target == null ? '' : `${e.sets.length} × ${unitLabel(e, e.sets[0].target)}${e.perSide ? ' per side' : ''}`;
      const meta = [targetTxt, e.range ? `range ${e.range[0]}–${e.range[1]}${e.unit === 'sec' ? 's' : ''}` : ''].filter(Boolean).join(' · ');
      const sets = h('div', { class: 'sets' });
      e.sets.forEach((st, si) => {
        const val = st.done ? (st.actual ?? st.target) : st.target;
        const cls = ['set']; if (st.done) cls.push('done');
        if (st.done && st.target != null && typeof st.actual === 'number' && e.unit !== 'round') { if (st.actual < st.target) cls.push('under'); if (st.actual > st.target) cls.push('over'); }
        const b = h('button', { class: cls.join(' '), 'data-ex': ei, 'data-set': si, 'aria-pressed': st.done ? 'true' : 'false' },
          unitLabel(e, val), h('small', {}, e.unit === 'round' ? `Rd ${si + 1}` : `Set ${si + 1}`));
        if (!w.closed) pressable(b, { tap: () => editMode ? edit(ei, si) : toggle(ei, si), hold: () => edit(ei, si) });
        sets.append(b);
      });
      list.append(h('div', { class: 'ex', 'data-slot': e.slot }, h('div', { class: 'name' }, e.name), h('div', { class: 'meta' }, meta), e.note ? h('div', { class: 'meta' }, e.note) : null, sets));
    });
    if (closeBtn) closeBtn.disabled = !allSetsDone(w);
  }
  function needsValue(e, st) { return st.target == null; }
  function toggle(ei, si) {
    const e = w.exercises[ei], st = e.sets[si];
    if (!st.done && needsValue(e, st)) return edit(ei, si);
    st.done = !st.done; st.actual = st.done ? (st.actual ?? st.target) : null;
    persist(); draw();
    if (st.done && !allSetsDone(w) && e.slot !== 'warmup' && e.unit !== 'mi') startRest();
  }
  function edit(ei, si) {
    const e = w.exercises[ei], st = e.sets[si];
    const isTime = e.slot === 'mile';
    let v = st.actual ?? st.target ?? (isTime ? 600 : 0);
    const step = e.unit === 'mi' ? 0.25 : e.unit === 'sec' ? 5 : isTime ? 5 : 1;
    const show = h('div', { class: 'timer' }, h('div', { class: 'big', id: 'edit-value' }, isTime ? fmtTime(v) : String(v)));
    const input = h('input', { type: isTime ? 'text' : 'number', id: 'edit-input', inputmode: 'decimal', value: isTime ? fmtTime(v) : v, step });
    const set = nv => { v = Math.max(0, Math.round(nv * 100) / 100); show.firstChild.textContent = isTime ? fmtTime(v) : v; input.value = isTime ? fmtTime(v) : v; };
    input.oninput = () => { const t = isTime ? parseTime(input.value) : parseFloat(input.value); if (!isNaN(t)) { v = t; show.firstChild.textContent = isTime ? fmtTime(v) : v; } };
    const m = modal([
      h('h2', {}, `${e.name} — ${e.unit === 'round' ? 'Round' : 'Set'} ${si + 1}`),
      h('p', { class: 'small muted' }, st.target != null ? `Target: ${unitLabel(e, st.target)}. Enter what you actually did.` : 'Enter your result.'),
      show,
      h('div', { class: 'grid3' }, h('button', { class: 'btn', id: 'edit-minus', onclick: () => set(v - step) }, '−'), input, h('button', { class: 'btn', id: 'edit-plus', onclick: () => set(v + step) }, '+')),
      h('div', { class: 'grid2', style: { marginTop: '14px' } },
        h('button', { class: 'btn', onclick: () => { st.done = false; st.actual = null; persist(); draw(); m.close(); } }, 'Not done'),
        h('button', { class: 'btn primary', id: 'edit-save', onclick: () => { st.actual = v; st.done = true; persist(); draw(); m.close(); } }, 'Save')),
    ]);
  }
  function finish() {
    if (!allSetsDone(w)) return toast('Finish every set first');
    stopRest();
    const notes = closeWorkout(s, w);
    ctx.afterClose && ctx.afterClose(w);
    ctx.save();
    stamp(notes, () => ctx.go('today'), pretty(date, false));
  }
  draw();
  el._cleanup = stopRest;
  return { draw };
}

function parseTime(t) { const m = String(t).match(/^(\d+):(\d{1,2})$/); return m ? +m[1] * 60 + +m[2] : parseFloat(t) * 60; }

export function startRest(seconds = REST_SECONDS) {
  stopRest();
  const end = Date.now() + seconds * 1000;
  const label = h('div', { class: 'px', id: 'rest-left', style: { fontSize: '18px', color: 'var(--amber)' } }, fmtTime(seconds));
  const bar = h('div', { class: 'card accent', id: 'rest-timer', style: { position: 'fixed', top: 'calc(env(safe-area-inset-top) + 8px)', left: '12px', right: '12px', zIndex: 30, margin: 0, display: 'flex', alignItems: 'center', gap: '12px', maxWidth: '496px', marginInline: 'auto' } },
    h('div', { class: 'grow' }, h('h3', { style: { margin: 0 } }, 'Rest'), label),
    h('button', { class: 'btn sm', id: 'rest-more' }, '+30s'), h('button', { class: 'btn sm', id: 'rest-skip', onclick: () => stopRest() }, 'Skip'));
  bar.children[1].onclick = () => { timer.end += 30000; };
  document.body.append(bar);
  timer = { end, bar, iv: setInterval(() => {
    const left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
    label.textContent = fmtTime(left);
    if (left <= 0) { beep(); stopRest(); }
  }, 250) };
}
export function stopRest() { if (timer) { clearInterval(timer.iv); timer.bar.remove(); timer = null; } }

export function stamp(notes = [], done, label = new Date().toLocaleDateString()) {
  thud();
  if (navigator.vibrate) navigator.vibrate(60);
  const wrap = h('div', { class: 'stamp-wrap', id: 'stamp' },
    h('div', { class: 'stamp' }, 'CASE', h('br'), 'CLOSED', h('small', {}, label)),
    notes.length ? h('div', { style: { position: 'absolute', bottom: '18%', left: '20px', right: '20px', textAlign: 'center' } }, notes.map(n => h('p', { class: 'px small amber' }, n))) : null);
  document.getElementById('app').classList.add('shake');
  document.body.append(wrap);
  const end = () => { wrap.remove(); document.getElementById('app').classList.remove('shake'); done && done(); };
  wrap.onclick = end;
  setTimeout(end, notes.length ? 3200 : 2000);
}
