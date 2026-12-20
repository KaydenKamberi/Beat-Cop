// Minimal single-series SVG line chart in the PRD palette. One series → no legend; the latest value
// is labeled directly; every point has a tap/hover tooltip; an optional dashed goal line.
import { pretty } from '../logic/dates.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };

export function lineChart(points, { fmt = v => String(v), goal = null, goalLabel = '', height = 130 } = {}) {
  const W = 340, H = height, L = 34, R = 44, T = 14, B = 22;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
  const wrap = document.createElement('div'); wrap.className = 'chart'; wrap.append(svg);
  if (!points.length) { svg.append(el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle' }, 'No results yet')); return wrap; }
  const t0 = Date.parse(points[0].date), t1 = Date.parse(points[points.length - 1].date);
  const vals = points.map(p => p.v).concat(goal != null ? [goal] : []);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.15; lo = Math.max(0, lo - pad); hi += pad;
  const x = d => points.length === 1 ? (L + W - R) / 2 : L + (Date.parse(d) - t0) / (t1 - t0 || 1) * (W - L - R);
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  // recessive grid: 3 lines
  for (let i = 0; i <= 2; i++) {
    const v = lo + (hi - lo) * i / 2, yy = y(v);
    svg.append(el('line', { x1: L, x2: W - R, y1: yy, y2: yy, stroke: '#1F222B', 'stroke-width': 1 }));
    svg.append(el('text', { x: L - 6, y: yy + 3, 'text-anchor': 'end' }, fmt(hi - lo > 4 ? Math.round(v) : Math.round(v * 10) / 10)));
  }
  if (goal != null) {
    svg.append(el('line', { x1: L, x2: W - R, y1: y(goal), y2: y(goal), stroke: '#5E626C', 'stroke-width': 1, 'stroke-dasharray': '4 3' }));
    svg.append(el('text', { x: W - R + 4, y: y(goal) + 3 }, goalLabel || 'goal'));
  }
  svg.append(el('text', { x: L, y: H - 6 }, pretty(points[0].date, false)));
  if (points.length > 1) svg.append(el('text', { x: W - R, y: H - 6, 'text-anchor': 'end' }, pretty(points[points.length - 1].date, false)));
  svg.append(el('polyline', { points: points.map(p => `${x(p.date)},${y(p.v)}`).join(' '), fill: 'none', stroke: '#B9782C', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  const tip = el('text', { x: 0, y: 0, 'text-anchor': 'middle', style: 'fill:#C9C2B4;font-weight:600' });
  points.forEach((p, i) => {
    const last = i === points.length - 1;
    svg.append(el('circle', { cx: x(p.date), cy: y(p.v), r: 4, fill: last ? '#B9782C' : '#12141A', stroke: '#B9782C', 'stroke-width': 2 }));
    const hit = el('circle', { cx: x(p.date), cy: y(p.v), r: 14, fill: 'transparent', style: 'cursor:pointer' });
    hit.append(el('title', {}, `${pretty(p.date, false)}: ${fmt(p.v)}`));
    const showTip = () => { tip.setAttribute('x', Math.min(W - 30, Math.max(30, x(p.date)))); tip.setAttribute('y', Math.max(10, y(p.v) - 9)); tip.textContent = `${fmt(p.v)} · ${pretty(p.date, false)}`; };
    hit.addEventListener('pointerenter', showTip); hit.addEventListener('click', showTip);
    svg.append(hit);
  });
  const lp = points[points.length - 1];
  svg.append(el('text', { x: x(lp.date) + 7, y: y(lp.v) + 3, style: 'fill:#C9C2B4' }, fmt(lp.v)));
  svg.append(tip);
  return wrap;
}
