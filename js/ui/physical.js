// Monthly Physical (weigh-in) card on Progress + home-screen food summary and Physical banner.
import { h, toast } from './dom.js';
import { today, pretty } from '../logic/dates.js';
import { recordPhysical, physicalDue, targets, totals } from '../logic/food.js';
import { icon } from '../art/icons.js';
import { toCanvas } from '../art/pixel.js';
import { lineChart } from './chart.js';
import { hooks as progressHooks } from './progress.js';
import { hooks as todayHooks } from './today.js';
import { barsCard, dayLog } from './food.js';

progressHooks.physical = ctx => {
  const s = ctx.state, d = today(), due = physicalDue(s, d), t = targets(s);
  const last = s.weighIns[s.weighIns.length - 1];
  const input = h('input', { type: 'number', id: 'physical-weight', inputmode: 'decimal', step: 0.1, placeholder: String(s.profile.weightLb) });
  return h('div', { class: 'card' + (due ? ' accent' : ''), id: 'physical-card' },
    h('div', { class: 'row' }, toCanvas(icon('physical'), 2), h('div', { class: 'grow' }, h('h2', { style: { margin: 0 } }, 'Monthly Physical'),
      h('div', { class: 'small ' + (due ? 'amber' : 'muted') }, due ? 'Due this month — weigh in (morning, before eating).' : `Done for ${pretty(d).split(', ')[1].split(' ')[0]}.`))),
    last ? h('p', { class: 'small', id: 'physical-message' }, h('b', { class: 'amber' }, last.message), ` Last: ${last.weight} lb on ${pretty(last.date, false)}${last.gain != null ? ` (${last.gain >= 0 ? '+' : ''}${last.gain} lb)` : ''}.`) : null,
    h('div', { class: 'grid2' },
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Calories/day'), h('div', { class: 'n amber', id: 'cal-target' }, '~' + t.calories.toLocaleString())),
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Protein/day'), h('div', { class: 'n', id: 'protein-target' }, t.protein + ' g'))),
    h('div', { class: 'row', style: { marginTop: '10px' } }, h('label', { class: 'field grow', style: { margin: 0 } }, h('span', {}, 'Weight today (lb)'), input),
      h('button', { class: 'btn primary', id: 'physical-save', style: { alignSelf: 'flex-end' }, onclick: () => {
        const w = parseFloat(input.value); if (!(w > 60 && w < 500)) return toast('Enter your weight in pounds');
        const r = recordPhysical(s, d, w); ctx.save(); toast(r.message); ctx.render();
      } }, 'Log')),
    h('h3', { style: { marginTop: '12px' } }, 'Weight'),
    lineChart(s.weighIns.map(w => ({ date: w.date, v: w.weight })), { fmt: v => `${v} lb` }),
    h('p', { class: 'small muted' }, 'Targets are rough guides, not strict rules. Gained under 0.5 lb in a month → +150 cal. 0.5–2 lb → on track. Over 2.5 lb → −150 cal. Never below maintenance.'));
};

todayHooks.food = ctx => {
  const log = dayLog(ctx.state), t = targets(ctx.state), sum = totals(log.entries);
  const checks = ['breakfast', 'lunch', 'dinner', 'water'].filter(k => log.checklist[k]).length + (sum.protein >= t.protein ? 1 : 0);
  const card = barsCard(ctx, { compact: true });
  card.id = 'home-food';
  card.append(h('div', { class: 'row between', style: { marginTop: '8px' } }, h('span', { class: 'small muted', id: 'home-checklist' }, `Checklist ${checks}/5`),
    h('button', { class: 'btn sm', onclick: () => ctx.go('food') }, 'Log food')));
  return card;
};

todayHooks.banners.push(ctx => physicalDue(ctx.state, today()) && ctx.state.weighIns.length ? h('button', { class: 'card accent row', id: 'physical-banner', style: { width: '100%', textAlign: 'left', color: 'inherit', cursor: 'pointer' }, onclick: () => ctx.go('progress') },
  toCanvas(icon('physical'), 2), h('div', { class: 'grow' }, h('h2', { style: { margin: 0, color: 'var(--amber)' } }, 'Physical due'), h('div', { class: 'small muted' }, 'New month: weigh in to adjust your calorie target.'))) : null);
