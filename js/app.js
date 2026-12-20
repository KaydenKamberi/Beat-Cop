import { icon } from './art/icons.js';
import { toCanvas } from './art/pixel.js';

const TABS = [
  { id: 'today', label: 'Today', icon: 'strength' },
  { id: 'caseroom', label: 'Case Room', icon: 'streak' },
  { id: 'food', label: 'Food', icon: 'food' },
  { id: 'progress', label: 'Progress', icon: 'review' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];
const screenEl = document.getElementById('screen');
const tabsEl = document.getElementById('tabs');
let current = 'today';

function renderTabs() {
  tabsEl.innerHTML = '<div class="inner"></div>';
  const inner = tabsEl.firstChild;
  for (const t of TABS) {
    const b = document.createElement('button');
    b.dataset.tab = t.id; b.setAttribute('role', 'tab');
    b.appendChild(toCanvas(icon(t.icon), 2));
    b.append(t.label);
    b.onclick = () => show(t.id);
    inner.appendChild(b);
  }
}
export function show(id) {
  current = id;
  tabsEl.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
  const t = TABS.find(x => x.id === id);
  screenEl.innerHTML = `<h1>${t.label}</h1><div class="card"><p>Case file under construction.</p></div>`;
  screenEl.dataset.screen = id;
}
renderTabs(); show(current);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
