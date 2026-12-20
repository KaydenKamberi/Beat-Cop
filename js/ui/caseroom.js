// Case Room screen (PRD 4.4 + 6.5).
import { h } from './dom.js';
import { today, pretty, addDays } from '../logic/dates.js';
import { computeStreak, roomTier, nextTier } from '../logic/streak.js';
import { dayInfo } from '../logic/schedule.js';
import { caseRoom, flyingPapers, W, H } from '../art/caseroom.js';
import { RANKS } from '../art/sprites.js';
import { animCanvas } from './anim.js';

export function streakOf(state) {
  const r = computeStreak(state.workouts, today());
  if (r.best > (state.bestStreak || 0)) state.bestStreak = r.best;
  return { ...r, best: Math.max(r.best, state.bestStreak || 0) };
}

export function render(el, ctx) {
  const s = ctx.state;
  const r = streakOf(s);
  const tier = roomTier(r.current), next = nextTier(r.current);
  const base = caseRoom(s.rank, tier.tier);
  const canvas = animCanvas(W, H, t => tier.tier >= 6 ? flyingPapers(base.clone(), t) : base);
  el.append(
    h('h1', {}, 'The Case Room'),
    h('div', { class: 'scene', id: 'caseroom-scene', 'data-tier': tier.tier }, canvas, h('div', { class: 'caption' }, RANKS[s.rank])),
    h('p', { class: 'small muted', id: 'tier-text', style: { textAlign: 'center' } }, `Room level ${tier.tier} of 6 · ${tier.text}`),
    h('div', { class: 'grid2', style: { marginTop: '10px' } },
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Case Record'), h('div', { class: 'n ' + (r.current ? 'amber' : 'red'), id: 'streak-current' }, String(r.current)), h('div', { class: 'l' }, r.current === 1 ? 'day' : 'days')),
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Best record'), h('div', { class: 'n', id: 'streak-best' }, String(r.best)), h('div', { class: 'l' }, 'days'))),
    h('div', { class: 'card' },
      h('h3', {}, 'How the record works'),
      h('p', { class: 'small' }, 'Every scheduled workout you close adds one day. A workout day not closed by midnight wipes the record — the room goes back to one small stack. Rest days and food never change it.'),
      next ? h('p', { class: 'small amber' }, `${next.min - r.current} more to reach: ${next.text.toLowerCase()}.`) : h('p', { class: 'small amber' }, 'The room is overflowing. Legendary.')),
  );
  // last 4 weeks
  const grid = h('div', { class: 'cal-grid', id: 'history-grid' });
  const d = today(), info = dayInfo(d);
  const mon = addDays(d, -((new Date(d + 'T12:00').getDay() + 6) % 7) - 21);
  ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(x => grid.append(h('div', { style: { border: 0 } }, x)));
  const byDate = Object.fromEntries(r.history.map(x => [x.date, x.status]));
  for (let i = 0; i < 28; i++) {
    const dd = addDays(mon, i), di = dayInfo(dd), st = byDate[dd];
    grid.append(h('div', { class: [di.type === 'rest' || di.type === 'pre' ? 'rest' : '', st === 'done' ? 'done' : '', st === 'missed' ? 'miss' : '', dd === d ? 'today' : ''].join(' '), title: dd },
      String(+dd.slice(8))));
  }
  el.append(h('div', { class: 'card' }, h('h3', {}, 'Last 4 weeks'), grid,
    h('p', { class: 'small muted', style: { marginTop: '8px' } }, info.week ? `Amber = closed · red = missed · faded = rest day` : 'Day 1 is Monday, December 21.')));
}
