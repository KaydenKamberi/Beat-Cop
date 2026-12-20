import { icon } from './art/icons.js';
import { toCanvas } from './art/pixel.js';
import { h } from './ui/dom.js';
import { load, save, KEY } from './logic/store.js';
import { setToday } from './logic/dates.js';
import * as settings from './ui/settings.js';
import * as todayScreen from './ui/today.js';
import * as caseroom from './ui/caseroom.js';
import * as progress from './ui/progress.js';
import * as food from './ui/food.js';
import './ui/physical.js';

// ?today=YYYY-MM-DD pretends it is that date (used by tests).
const q = new URLSearchParams(location.search);
if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('today') || '')) setToday(q.get('today'));

const placeholder = name => ({ render(el) { el.append(h('h1', {}, name), h('div', { class: 'card' }, h('p', {}, 'Case file under construction.'))); } });
const SCREENS = {
  today: todayScreen, caseroom, food,
  progress, settings,
};
const TABS = [
  { id: 'today', label: 'Today', icon: 'strength' },
  { id: 'caseroom', label: 'Case Room', icon: 'streak' },
  { id: 'food', label: 'Food', icon: 'food' },
  { id: 'progress', label: 'Progress', icon: 'review' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];
const screenEl = document.getElementById('screen');
const tabsEl = document.getElementById('tabs');

export const ctx = {
  state: load(),
  tab: 'today',
  save() { save(this.state); },
  replace(next) { this.state = next; this.save(); this.render(); },
  go(tab, opts) { this.tab = tab; this.opts = opts || {}; this.render(); window.scrollTo(0, 0); },
  render() {
    if (screenEl._cleanup) { screenEl._cleanup(); screenEl._cleanup = null; }
    tabsEl.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === this.tab));
    screenEl.innerHTML = ''; screenEl.dataset.screen = this.tab;
    SCREENS[this.tab].render(screenEl, this, this.opts || {});
  },
};
window.__beatcop = ctx; // handy for debugging and tests

function renderTabs() {
  const inner = h('div', { class: 'inner' });
  for (const t of TABS) inner.append(h('button', { 'data-tab': t.id, role: 'tab', onclick: () => ctx.go(t.id) }, toCanvas(icon(t.icon), 2), t.label));
  tabsEl.innerHTML = ''; tabsEl.append(inner);
}
renderTabs(); ctx.render();
// Another tab/window changed data: reload state.
window.addEventListener('storage', e => { if (e.key === KEY) { ctx.state = load(); ctx.render(); } });
if ('serviceWorker' in navigator && !q.has('nosw')) navigator.serviceWorker.register('sw.js').catch(() => {});
