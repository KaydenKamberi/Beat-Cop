// Progress: rank, Review Board (retest), charts per test, training status (PRD 5, 6.4).
import { h, modal, toast } from './dom.js';
import { today, pretty } from '../logic/dates.js';
import { dayInfo } from '../logic/schedule.js';
import { RANK_NAMES, checklist, reviewDue, submitReview, TESTS, series, REQUIREMENTS } from '../logic/ranks.js';
import { SLOTS, slotState, stepDef } from '../logic/workouts.js';
import { sprite } from '../art/sprites.js';
import { icon } from '../art/icons.js';
import { toCanvas } from '../art/pixel.js';
import { lineChart } from './chart.js';
import { fmtTime } from './workout.js';

export const hooks = { physical: null };
const fmtFor = t => t.unit === 'time' ? v => fmtTime(v) : t.unit === 'sec' ? v => `${v}s` : t.unit === 'mi' ? v => `${v} mi` : v => String(v);

export function latestReview(state) { return state.reviews[state.reviews.length - 1] || null; }

export function render(el, ctx, opts) {
  if (opts.view === 'review') return reviewForm(el, ctx);
  const s = ctx.state, d = today(), info = dayInfo(d);
  const last = latestReview(s);
  const nextRank = s.rank < 3 ? s.rank + 1 : null;

  el.append(h('h1', {}, 'Progress'));
  // Rank card
  const rankCard = h('div', { class: 'card accent', id: 'rank-card' },
    h('div', { class: 'row' }, toCanvas(sprite(s.rank), 2),
      h('div', { class: 'grow' }, h('h3', {}, 'Rank'), h('h2', { style: { margin: '0 0 6px', color: 'var(--amber)' }, id: 'rank-name' }, RANK_NAMES[s.rank]),
        h('p', { class: 'small muted' }, nextRank ? `Next: ${RANK_NAMES[nextRank]}. Pass a Review Board with every box checked.` : 'Top rank reached. Keep the record going.'))));
  if (nextRank) {
    const ul = h('ul', { class: 'list small', id: 'next-rank-list' });
    for (const c of checklist(last, nextRank)) ul.append(h('li', {}, h('span', { class: 'check' + (c.met ? ' on' : '') }, c.met ? '✓' : ''), c.label));
    rankCard.append(h('h3', { style: { marginTop: '10px' } }, `${RANK_NAMES[nextRank]} requirements (latest Review Board)`), ul);
  }
  el.append(rankCard);

  // Review Board
  const due = reviewDue(s, d);
  el.append(h('div', { class: 'card' + (due ? ' alert' : ''), id: 'review-card' },
    h('div', { class: 'row' }, toCanvas(icon('review'), 2), h('div', { class: 'grow' }, h('h2', { style: { margin: 0 } }, 'Review Board'),
      h('div', { class: 'small ' + (due ? 'red' : 'muted') }, due ? 'Due this week — retest to rank up.' : info.week ? `Next one: week ${Math.ceil(Math.max(info.week, 1) / 4) * 4 + (info.weekInBlock === 4 ? 4 : 0)}.` : 'First one: week 4 (Jan 11–17).'))),
    h('p', { class: 'small muted' }, 'Every 4 weeks: push-ups, squats, plank, 1-minute sit-ups, wall sit, dead hang and a timed mile. Only full push-ups and full pull-ups count.'),
    h('button', { class: 'btn block ' + (due ? 'primary' : ''), id: 'start-review', onclick: () => ctx.go('progress', { view: 'review' }) }, 'Start Review Board')));

  // Charts
  const sel = h('select', { id: 'chart-pick' }, TESTS.map(t => h('option', { value: t.key }, t.label)));
  const chartBox = h('div', { id: 'chart-box' });
  const drawChart = () => {
    const t = TESTS.find(x => x.key === sel.value);
    const pts = series(s, t.key);
    const goalReq = nextRank && REQUIREMENTS[nextRank].find(q => q.field === t.key);
    chartBox.innerHTML = '';
    chartBox.append(lineChart(pts, { fmt: fmtFor(t), goal: goalReq ? goalReq.need : null, goalLabel: goalReq ? RANK_NAMES[nextRank].split(' ')[0] : '' }));
    if (pts.length) chartBox.append(h('table', { class: 'small', style: { width: '100%', marginTop: '6px', color: 'var(--muted)' } },
      pts.slice(-6).reverse().map(p => h('tr', {}, h('td', {}, pretty(p.date, false)), h('td', { style: { textAlign: 'right', color: 'var(--text)' } }, fmtFor(t)(p.v))))));
  };
  sel.onchange = drawChart;
  el.append(h('div', { class: 'card', id: 'charts' }, h('h3', {}, 'Results over time'), sel, chartBox));
  drawChart();

  if (hooks.physical) el.append(hooks.physical(ctx));

  // Training status: ladders
  const ul = h('ul', { class: 'list small' });
  for (const id of ['push', 'squat', 'wallsit', 'core', 'glutes', 'pull']) {
    if (id === 'pull' && !s.settings.pullupBar) continue;
    const p = slotState(s, id), def = stepDef(id, p.step);
    ul.append(h('li', {}, h('span', { class: 'grow' }, def.name), h('span', { class: 'muted' }, `target ${p.target}${def.unit === 'sec' ? 's' : ''} · ${p.range[0]}–${p.range[1]}`)));
  }
  el.append(h('div', { class: 'card' }, h('h3', {}, info.week ? `Week ${info.week} · Phase ${info.phase.n}: ${info.phase.name}` : 'Training plan'), ul));
}

function reviewForm(el, ctx) {
  const s = ctx.state;
  const num = (id, label, hint = '') => h('label', { class: 'field' }, h('span', {}, label), h('input', { type: 'number', id: 'rv-' + id, inputmode: 'decimal', min: 0, step: 'any', placeholder: hint }));
  const form = h('div', {},
    h('div', { class: 'row between' }, h('button', { class: 'btn sm ghost', onclick: () => ctx.go('progress') }, '◀ Back')),
    h('div', { class: 'row', style: { marginTop: '10px' } }, toCanvas(icon('review'), 2), h('h1', { style: { margin: 0 } }, 'Review Board')),
    h('p', { class: 'small muted' }, `${pretty(today())}. Warm up first. Rest 3–5 minutes between tests. Leave a box empty if you skip that test.`),
    h('div', { class: 'card' }, h('h3', {}, 'Strength'),
      h('div', { class: 'grid2' }, num('pushups', 'Push-ups (full only)'), num('squats', 'Squats'), num('plank', 'Plank (sec)'), num('situps', 'Sit-ups in 1 min'), num('wallSit', 'Wall sit (sec)'), num('deadHang', 'Dead hang (sec)', 'needs a bar'))),
    h('div', { class: 'card' }, h('h3', {}, 'Pull-up bar'),
      h('div', { class: 'grid2' }, num('negPullups', 'Negative pull-ups'), num('pullups', 'Full pull-ups'))),
    h('div', { class: 'card' }, h('h3', {}, 'Run'),
      h('label', { class: 'field' }, h('span', {}, 'The mile'), h('select', { id: 'rv-mile' },
        h('option', { value: 'none' }, 'Did not finish / skipped'), h('option', { value: 'breaks' }, 'Finished with walk breaks'), h('option', { value: 'nostop' }, 'Ran it without stopping'))),
      h('label', { class: 'field' }, h('span', {}, 'Mile time (mm:ss)'), h('input', { type: 'text', id: 'rv-mileTime', inputmode: 'numeric', placeholder: '9:30' })),
      num('runMiles', 'Longest run without stopping (miles)', 'e.g. 1.5')),
    h('button', { class: 'btn primary block', id: 'submit-review', onclick: submit }, 'Submit to the Board'));
  el.append(form);

  function submit() {
    const r = { date: today() };
    let any = false;
    for (const k of ['pushups', 'squats', 'plank', 'situps', 'wallSit', 'deadHang', 'negPullups', 'pullups', 'runMiles']) {
      const v = el.querySelector('#rv-' + k).value;
      if (v !== '') { r[k] = Math.max(0, parseFloat(v)); any = true; }
    }
    const mile = el.querySelector('#rv-mile').value;
    r.mileDone = mile !== 'none'; r.mileNoStop = mile === 'nostop';
    const mt = el.querySelector('#rv-mileTime').value.trim();
    const m = mt.match(/^(\d{1,2}):(\d{2})$/);
    if (m) { r.mileTime = +m[1] * 60 + +m[2]; r.mileDone = true; any = true; }
    if (mt && !m) return toast('Mile time looks like 9:30');
    if (!any && mile === 'none') return toast('Enter at least one result');
    const res = submitReview(s, r);
    ctx.save();
    const targets = Object.entries(res.targets).map(([id, t]) => `${stepDef(id, slotState(s, id).step).name}: ${t}`);
    const m2 = modal([
      res.promoted ? h('div', { style: { textAlign: 'center' } }, h('h3', {}, 'The Board has decided'), h('h1', { id: 'promoted' }, `Promoted: ${RANK_NAMES[res.rank]}`),
        h('div', { style: { display: 'flex', justifyContent: 'center' } }, toCanvas(sprite(res.rank), 3)))
        : h('div', {}, h('h2', {}, 'Results filed'), h('p', { class: 'small muted' }, `Still ${RANK_NAMES[res.rank]}. Check the Progress tab to see what's left.`)),
      targets.length ? h('div', {}, h('h3', { style: { marginTop: '12px' } }, 'New working targets (60% of your max)'), h('ul', { class: 'list small' }, targets.map(t => h('li', {}, t)))) : null,
      h('button', { class: 'btn primary block', id: 'review-done', style: { marginTop: '14px' }, onclick: () => { m2.close(); } }, 'Dismissed'),
    ], { center: true, onClose: () => ctx.go('progress') });
  }
}
