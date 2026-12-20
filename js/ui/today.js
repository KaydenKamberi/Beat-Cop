// Home — "Today's Case" (PRD 6.1).
import { h } from './dom.js';
import { today, pretty, diffDays } from '../logic/dates.js';
import { dayInfo, DAY_LABEL } from '../logic/schedule.js';
import { getWorkout } from '../logic/workouts.js';
import { icon } from '../art/icons.js';
import { toCanvas } from '../art/pixel.js';
import * as workout from './workout.js';

export const hooks = { scene: null, streak: null, food: null, banners: [] }; // filled in by later modules

export function render(el, ctx, opts) {
  if (opts.view === 'case') return workout.render(el, ctx, opts);
  const s = ctx.state, d = today(), info = dayInfo(d);
  const daysLeft = diffDays(d, s.settings.academyDate);

  el.append(h('div', { class: 'row between' },
    h('div', {}, h('h3', { style: { margin: 0 } }, pretty(d)), h('h1', { style: { margin: '6px 0 0' } }, 'Today’s Case')),
    h('div', { class: 'stat', id: 'countdown', style: { padding: '8px 10px' } },
      h('div', { class: 'row', style: { gap: '6px', justifyContent: 'center' } }, toCanvas(icon('countdown'), 1), h('span', { class: 'l' }, 'Academy')),
      h('div', { class: 'n amber', style: { fontSize: '14px' } }, daysLeft >= 0 ? String(daysLeft) : '0'),
      h('div', { class: 'l' }, daysLeft === 1 ? 'day left' : 'days left'))));

  if (hooks.scene) el.append(hooks.scene(ctx));
  if (hooks.streak) el.append(hooks.streak(ctx));
  for (const b of hooks.banners) { const n = b(ctx); if (n) el.append(n); }

  // Today's workout card
  const card = h('div', { class: 'card accent', id: 'today-case' });
  if (info.type === 'pre') {
    card.append(h('div', { class: 'row' }, toCanvas(icon('countdown'), 2), h('div', {},
      h('h2', { style: { margin: 0 } }, 'Day 1 is Monday'),
      h('p', { class: 'small muted' }, `Week 1 starts ${pretty('2026-12-21')} with Strength A. Rest up, eat well.`))));
  } else if (info.type === 'rest') {
    card.append(h('div', { class: 'row' }, toCanvas(icon('rest'), 2), h('div', {},
      h('h2', { style: { margin: 0 } }, 'Rest day'),
      h('p', { class: 'small muted' }, 'No case today. Rest days never touch your Case Record. Walk, stretch, eat your protein.'))));
  } else {
    const w = getWorkout(s, d);
    const doneSets = w.exercises.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0);
    const total = w.exercises.reduce((n, e) => n + e.sets.length, 0);
    card.append(
      h('div', { class: 'row' }, toCanvas(icon(info.type === 'run' ? 'run' : 'strength'), 2), h('div', { class: 'grow' },
        h('h2', { style: { margin: 0 } }, info.label),
        h('div', { class: 'small muted' }, `Week ${info.week} · Phase ${info.phase.n}: ${info.phase.name}${info.lightWeek ? ' · lighter week' : ''}`)),
        w.closed ? h('span', { class: 'tag amber' }, 'Closed') : null),
      h('ul', { class: 'list small', style: { margin: '8px 0' } }, w.exercises.filter(e => e.slot !== 'warmup').map(e =>
        h('li', {}, h('span', { class: 'grow' }, e.name), h('span', { class: 'muted' }, e.sets[0].target == null ? 'test' : `${e.sets.length}×${e.unit === 'sec' ? e.sets[0].target + 's' : e.unit === 'round' ? '' : e.sets[0].target}${e.unit === 'mi' ? ' mi' : ''}`.replace(/×$/, ' rds'))))),
      h('button', { class: 'btn primary block', id: 'open-case', onclick: () => ctx.go('today', { view: 'case', date: d }) },
        w.closed ? 'View closed case' : doneSets ? `Continue case (${doneSets}/${total})` : 'Open the case'));
  }
  el.append(card);

  // Week strip
  const strip = h('div', { class: 'card' }, h('h3', {}, info.week ? `Week ${info.week} schedule` : 'Weekly schedule'));
  const grid = h('div', { class: 'cal-grid' });
  const monday = info.week ? addDaysLocal(d, -((new Date(d + 'T12:00').getDay() + 6) % 7)) : '2026-12-21';
  for (let i = 0; i < 7; i++) {
    const dd = addDaysLocal(monday, i), di = dayInfo(dd), w = s.workouts[dd];
    const cls = [di.type === 'rest' ? 'rest' : '', w && w.closed ? 'done' : '', dd === d ? 'today' : '',
      di.isWorkout && dd < d && !(w && w.closed) ? 'miss' : ''].join(' ');
    grid.append(h('div', { class: cls, title: DAY_LABEL[di.type] }, h('span', {}, ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] + '\n' + ({ A: 'A', B: 'B', run: 'RUN', rest: '—', pre: '' }[di.type]))));
  }
  strip.append(grid);
  el.append(strip);
  if (hooks.food) el.append(hooks.food(ctx));
}
function addDaysLocal(s, n) { const x = new Date(s + 'T12:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }

// Streak strip on the home screen (Case Record + best).
import { streakOf } from './caseroom.js';
hooks.streak = ctx => {
  const r = streakOf(ctx.state);
  return h('div', { class: 'grid2', id: 'home-streak', style: { marginTop: '10px' } },
    h('button', { class: 'stat', style: { cursor: 'pointer', color: 'inherit' }, onclick: () => ctx.go('caseroom') },
      h('div', { class: 'row', style: { justifyContent: 'center', gap: '6px' } }, toCanvas(icon('streak'), 1), h('span', { class: 'l' }, 'Case Record')),
      h('div', { class: 'n ' + (r.current ? 'amber' : 'red') }, String(r.current)), h('div', { class: 'l' }, 'day streak')),
    h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Best'), h('div', { class: 'n' }, String(r.best)), h('div', { class: 'l' }, 'days')));
};

// Review Board due banner on the home screen.
import { reviewDue } from '../logic/ranks.js';
hooks.banners.push(ctx => reviewDue(ctx.state, today()) ? h('button', { class: 'card alert row', id: 'review-banner', style: { width: '100%', textAlign: 'left', color: 'inherit', cursor: 'pointer' }, onclick: () => ctx.go('progress', { view: 'review' }) },
  toCanvas(icon('review'), 2), h('div', { class: 'grow' }, h('h2', { style: { margin: 0, color: 'var(--red)' } }, 'Review Board due'), h('div', { class: 'small muted' }, 'Week 4: retest and go for your next rank.'))) : null);

// Rank scene on the home screen (PRD 4.3).
import { sceneFor, W as SW, H as SH } from '../art/scenes.js';
import { animCanvas } from './anim.js';
import { RANKS } from '../art/sprites.js';
hooks.scene = ctx => {
  const frame = sceneFor(ctx.state.rank);
  return h('div', { class: 'scene', id: 'home-scene', 'data-rank': ctx.state.rank, style: { marginTop: '12px' } },
    animCanvas(SW, SH, frame), h('div', { class: 'caption' }, RANKS[ctx.state.rank]));
};

// PRD 6.10: pull-up bar switch also available from the home screen.
import { setPullupBar } from '../logic/store.js';
import { toast } from './dom.js';
hooks.banners.push(ctx => ctx.state.settings.pullupBar ? null : h('button', { class: 'btn block ghost', id: 'home-pullup', style: { margin: '10px 0' }, onclick: () => {
  setPullupBar(ctx.state, true, today()); ctx.save(); toast('Pull-up block added from the next strength day'); ctx.render();
} }, 'I have a pull-up bar now'));
