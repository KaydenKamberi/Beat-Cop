// First launch: height, age, weight → starting food targets (PRD 6.7, checkpoint 7).
import { h } from './dom.js';
import { startCalories, proteinTarget, recordPhysical } from '../logic/food.js';
import { today } from '../logic/dates.js';
import { sprite } from '../art/sprites.js';
import { toCanvas } from '../art/pixel.js';

export function showOnboarding(ctx) {
  const o = document.getElementById('overlay');
  if (o.querySelector('#onboarding')) return;
  const p = ctx.state.profile;
  const ft = h('input', { type: 'number', id: 'ob-ft', inputmode: 'numeric', value: Math.floor(p.heightIn / 12) });
  const inch = h('input', { type: 'number', id: 'ob-in', inputmode: 'decimal', value: Math.round((p.heightIn % 12) * 10) / 10 });
  const age = h('input', { type: 'number', id: 'ob-age', inputmode: 'numeric', value: p.age });
  const wt = h('input', { type: 'number', id: 'ob-weight', inputmode: 'decimal', step: 0.1, value: p.weightLb });
  const out = h('div', { class: 'grid2', id: 'ob-targets', style: { marginTop: '10px' } });
  const read = () => ({ heightIn: (+ft.value || 0) * 12 + (+inch.value || 0), age: +age.value || 0, weightLb: +wt.value || 0 });
  const draw = () => {
    const r = read(); out.innerHTML = '';
    const ok = r.heightIn > 48 && r.age > 9 && r.weightLb > 60;
    out.append(h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Calories/day'), h('div', { class: 'n amber', id: 'ob-cal' }, ok ? '~' + startCalories(r).toLocaleString() : '—')),
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Protein/day'), h('div', { class: 'n', id: 'ob-protein' }, ok ? proteinTarget(r.weightLb) + ' g' : '—')));
  };
  [ft, inch, age, wt].forEach(i => i.oninput = draw);
  const fld = (l, i) => h('label', { class: 'field' }, h('span', {}, l), i);
  const box = h('div', { class: 'modal center', id: 'onboarding', style: { maxWidth: '480px' } },
    h('div', { style: { display: 'flex', justifyContent: 'center' } }, toCanvas(sprite(0), 2)),
    h('h1', { style: { textAlign: 'center' } }, 'Beat Cop'),
    h('p', { class: 'small', style: { textAlign: 'center' } }, 'Rookie, report for duty. A few stats so the department can set your food targets. Everything stays on this phone.'),
    h('div', { class: 'grid3' }, fld('Height ft', ft), fld('in', inch), fld('Age', age)), fld('Weight (lb)', wt), out,
    h('p', { class: 'small muted' }, 'Calories: Mifflin-St Jeor × 1.55 activity + 300 to build muscle. Protein: 0.75 g per lb. Rough guides, not rules.'),
    h('button', { class: 'btn primary block', id: 'ob-start', onclick: () => {
      const r = read(); if (!(r.heightIn > 48 && r.age > 9 && r.weightLb > 60)) return;
      Object.assign(ctx.state.profile, r);
      ctx.state.calorieTarget = startCalories(r);
      if (!ctx.state.weighIns.length) recordPhysical(ctx.state, today(), r.weightLb);
      ctx.state.onboarded = true; ctx.save(); hideOnboarding(); ctx.render();
    } }, 'Report for duty'));
  o.innerHTML = ''; o.append(h('div', { class: 'modal-back', style: { alignItems: 'center' } }, box)); o.classList.add('show');
  draw();
}
export function hideOnboarding() {
  const o = document.getElementById('overlay');
  if (o.querySelector('#onboarding')) { o.classList.remove('show'); o.innerHTML = ''; }
}
