// Food tab: targets, checklist, protein logger, food logger (built-in list, Open Food Facts, My foods),
// recipe book (air fryer, frozen, my recipes) — PRD 6.6, 6.8, 6.12.
import { h, modal, toast, closeModal } from './dom.js';
import { today, pretty } from '../logic/dates.js';
import { targets, totals, unitsFor, entryFor, recipeTotals, fromOFF, offProductUrl, offSearchUrl } from '../logic/food.js';
import { RECIPES, frozenList } from '../logic/recipes.js';
import { icon } from '../art/icons.js';
import { toCanvas } from '../art/pixel.js';
import { scanBarcode } from './scanner.js';

let FOODS = null;
export function loadFoods() {
  if (!FOODS) FOODS = fetch('data/foods.json').then(r => r.json()).then(j => j.foods);
  return FOODS;
}
export function dayLog(state, d = today()) {
  if (!state.food[d]) state.food[d] = { checklist: { breakfast: false, lunch: false, dinner: false, water: false }, entries: [] };
  return state.food[d];
}
const uid = () => Math.random().toString(36).slice(2, 9);
function logEntry(ctx, e) {
  const log = dayLog(ctx.state);
  log.entries.push({ id: uid(), time: Date.now(), ...e });
  ctx.save(); toast(`+${Math.round(e.protein)} g protein · ${e.cal} cal`);
}

// Quick protein buttons (amounts from the built-in food list)
export const QUICK = [
  { label: '2 eggs', name: 'Eggs (2 large)', protein: 12.6, cal: 143, carbs: 0.7, fat: 9.5 },
  { label: 'Milk 1 cup', name: 'Milk, 2% (1 cup)', protein: 8.1, cal: 122, carbs: 11.7, fat: 4.9 },
  { label: 'Chicken 4 oz', name: 'Chicken breast, cooked (4 oz)', protein: 35.2, cal: 187, carbs: 0, fat: 4.1 },
  { label: 'Greek yogurt', name: 'Greek yogurt (170 g)', protein: 17.5, cal: 100, carbs: 6.1, fat: 0.7 },
  { label: 'PB 2 tbsp', name: 'Peanut butter (2 tbsp)', protein: 8, cal: 188, carbs: 6.4, fat: 16.1 },
  { label: 'Whey scoop', name: 'Whey protein (1 scoop)', protein: 24.2, cal: 124, carbs: 3.1, fat: 1.9 },
];

export function render(el, ctx, opts) {
  const tab = opts.sub || 'today';
  el.append(h('h1', {}, 'Food'),
    h('div', { class: 'seg', id: 'food-seg' }, [['today', 'Today'], ['recipes', 'Recipes'], ['mine', 'My foods']].map(([id, label]) =>
      h('button', { class: tab === id ? 'active' : '', 'data-sub': id, onclick: () => ctx.go('food', { sub: id }) }, label))));
  if (tab === 'recipes') return recipesView(el, ctx, opts);
  if (tab === 'mine') return myFoodsView(el, ctx);
  todayView(el, ctx);
}

export function barsCard(ctx, { compact = false } = {}) {
  const t = targets(ctx.state), log = dayLog(ctx.state), sum = totals(log.entries);
  const pct = (a, b) => Math.min(100, Math.round(a / b * 100));
  return h('div', { class: 'card', id: 'food-bars' },
    h('div', { class: 'row', style: { gap: '8px' } }, toCanvas(icon('food'), 1), h('h3', { style: { margin: 0 } }, 'Today’s fuel')),
    h('div', { class: 'barlabel', style: { marginTop: '8px' } }, h('span', {}, 'Protein'), h('span', {}, h('b', { id: 'protein-total' }, String(Math.round(sum.protein))), ` / ${t.protein} g`)),
    h('div', { class: 'bar' }, h('i', { style: { width: pct(sum.protein, t.protein) + '%' } })),
    h('div', { class: 'barlabel', style: { marginTop: '6px' } }, h('span', {}, 'Calories (rough guide)'), h('span', {}, h('b', { id: 'cal-total' }, String(sum.cal)), ` / ~${t.calories.toLocaleString()}`)),
    h('div', { class: 'bar cal' }, h('i', { style: { width: pct(sum.cal, t.calories) + '%' } })),
    compact ? null : h('p', { class: 'small muted', style: { marginBottom: 0 } }, `Carbs ${sum.carbs} g · fat ${sum.fat} g. Targets are rough guides, not rules — logging is optional and never touches your streak.`));
}

function checklistCard(ctx) {
  const t = targets(ctx.state), log = dayLog(ctx.state), sum = totals(log.entries);
  const items = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['protein', `Hit ${t.protein} g protein`], ['water', 'Drink water (8+ cups)']];
  const ul = h('ul', { class: 'list', id: 'food-checklist' });
  for (const [k, label] of items) {
    const on = k === 'protein' ? sum.protein >= t.protein : !!log.checklist[k];
    ul.append(h('li', { 'data-item': k, style: { cursor: k === 'protein' ? 'default' : 'pointer' }, onclick: () => {
      if (k === 'protein') return toast('Checks itself when you log enough protein');
      log.checklist[k] = !log.checklist[k]; ctx.save(); ctx.render();
    } }, h('span', { class: 'check' + (on ? ' on' : '') }, on ? '✓' : ''), h('span', {}, label)));
  }
  return h('div', { class: 'card' }, h('h3', {}, 'Daily checklist'), ul);
}

function todayView(el, ctx) {
  el.append(barsCard(ctx), checklistCard(ctx));
  // protein quick-add
  const custom = h('input', { type: 'number', id: 'custom-protein', inputmode: 'decimal', placeholder: 'grams', style: { width: '100px' } });
  el.append(h('div', { class: 'card' }, h('h3', {}, 'Quick protein'),
    h('div', { class: 'grid3' }, QUICK.map((q, i) => h('button', { class: 'btn sm', 'data-quick': i, onclick: () => { logEntry(ctx, { ...q, amount: '', source: 'quick' }); ctx.render(); } }, q.label))),
    h('div', { class: 'row', style: { marginTop: '10px' } }, custom, h('button', { class: 'btn sm grow', id: 'add-custom-protein', onclick: () => {
      const g = parseFloat(custom.value); if (!(g > 0)) return toast('Enter grams of protein');
      logEntry(ctx, { name: 'Protein (custom)', amount: '', protein: g, cal: Math.round(g * 4), carbs: 0, fat: 0, source: 'custom' }); ctx.render();
    } }, '+ Add grams'))));
  // add food
  el.append(h('div', { class: 'grid2' },
    h('button', { class: 'btn primary', id: 'add-food', onclick: () => addFoodModal(ctx) }, 'Add food'),
    h('button', { class: 'btn', id: 'scan-food', onclick: () => scanAndLog(ctx) }, 'Scan barcode')));
  // entries
  const log = dayLog(ctx.state);
  const ul = h('ul', { class: 'list', id: 'food-entries' });
  if (!log.entries.length) ul.append(h('li', { class: 'muted small' }, 'Nothing logged yet today.'));
  for (const e of log.entries.slice().reverse()) ul.append(h('li', {},
    h('div', { class: 'grow' }, h('div', {}, e.name), h('div', { class: 'small muted' }, [e.amount, `${Math.round(e.protein)} g protein`, `${e.cal} cal`].filter(Boolean).join(' · '))),
    h('button', { class: 'btn sm ghost x', 'aria-label': 'Remove', onclick: () => { log.entries = log.entries.filter(x => x.id !== e.id); ctx.save(); ctx.render(); } }, '✕')));
  el.append(h('div', { class: 'card' }, h('h3', {}, `Logged · ${pretty(today(), false)}`), ul));
}

// ---------- Add food modal: built-in list (offline) + Open Food Facts search + My foods ----------
export async function addFoodModal(ctx, { onPick } = {}) {
  const foods = await loadFoods();
  const q = h('input', { type: 'search', id: 'food-search', placeholder: 'Search foods (e.g. chicken, rice, eggs)', autocomplete: 'off' });
  const list = h('ul', { class: 'list', id: 'food-results' });
  const offBtn = h('button', { class: 'btn sm block', id: 'off-search', onclick: () => searchOFF(q.value) }, 'Search packaged foods online');
  const m = modal([h('h2', {}, 'Add food'), q, h('div', { style: { margin: '8px 0' } }, offBtn), list,
    h('button', { class: 'btn block ghost', style: { marginTop: '10px' }, onclick: () => closeModal() }, 'Close')]);
  const pick = onPick || (item => amountModal(ctx, item));
  const draw = () => {
    const term = q.value.trim().toLowerCase();
    list.innerHTML = '';
    const mine = ctx.state.myFoods.filter(f => !term || f.name.toLowerCase().includes(term)).slice(0, 8);
    for (const f of mine) list.append(h('li', { class: 'pick', style: { cursor: 'pointer' }, onclick: () => pick({ kind: 'my', item: f }) },
      h('span', { class: 'tag amber' }, 'Mine'), h('div', { class: 'grow' }, f.name, h('div', { class: 'small muted' }, `${f.serving} · ${f.protein} g protein · ${f.cal} cal`))));
    const terms = term.split(/\s+/).filter(Boolean);
    const hits = foods.filter(f => terms.every(t => f.name.toLowerCase().includes(t))).slice(0, 40);
    for (const f of hits) list.append(h('li', { class: 'pick', 'data-food': f.id, style: { cursor: 'pointer' }, onclick: () => pick({ kind: 'db', item: f }) },
      h('div', { class: 'grow' }, f.name, h('div', { class: 'small muted' }, `${f.cat} · per 100 g: ${f.p} g protein · ${f.kcal} cal`))));
    if (!hits.length && !mine.length) list.append(h('li', { class: 'small muted' }, 'No match in the built-in list. Try the online search, scan the barcode, or add it under My foods.'));
  };
  async function searchOFF(term) {
    if (!term.trim()) return toast('Type a product name first');
    list.innerHTML = ''; list.append(h('li', { class: 'small muted' }, 'Searching Open Food Facts…'));
    try {
      const j = await (await fetch(offSearchUrl(term))).json();
      const items = (j.products || []).map(fromOFF).filter(Boolean);
      list.innerHTML = '';
      if (!items.length) list.append(h('li', { class: 'small muted' }, 'No packaged products found.'));
      for (const it of items) list.append(h('li', { class: 'pick', style: { cursor: 'pointer' }, onclick: () => pick({ kind: 'off', item: it }) },
        h('span', { class: 'tag' }, 'OFF'), h('div', { class: 'grow' }, it.name, h('div', { class: 'small muted' }, `${it.serving} · ${it.protein} g protein · ${it.cal} cal`))));
    } catch { list.innerHTML = ''; list.append(h('li', { class: 'small red' }, 'Online search failed — are you offline? The built-in list still works.')); }
  }
  q.oninput = draw; draw(); setTimeout(() => q.focus(), 50);
  return m;
}

export async function lookupBarcode(code) {
  const j = await (await fetch(offProductUrl(code))).json();
  return j && j.status !== 0 ? fromOFF({ ...j.product, code }) : null;
}
async function scanAndLog(ctx) {
  const code = await scanBarcode();
  if (!code) return;
  toast('Looking up ' + code + '…');
  try {
    const it = await lookupBarcode(code);
    if (!it) return toast('Not found on Open Food Facts — add it under My foods');
    amountModal(ctx, { kind: 'off', item: it });
  } catch { toast('Lookup failed — check your connection'); }
}

// Choose an amount, preview protein/calories/carbs/fat, then log.
export function amountModal(ctx, { kind, item }, { onAdd } = {}) {
  const isDb = kind === 'db';
  const amount = h('input', { type: 'number', id: 'amount', inputmode: 'decimal', value: isDb ? (item.piece ? 1 : 100) : 1, min: 0, step: 'any' });
  const unit = isDb ? h('select', { id: 'unit' }, unitsFor(item).map(u => h('option', { value: u, selected: (item.piece ? u === 'piece' : u === 'g') }, u === 'piece' ? (item.pieceName || 'piece') : u))) : h('span', { class: 'small muted' }, `× ${item.serving}`);
  const preview = h('div', { class: 'grid2', id: 'amount-preview' });
  const calc = () => {
    const a = parseFloat(amount.value) || 0;
    if (isDb) return entryFor(item, a, unit.value);
    return { name: item.name, amount: `${a} × ${item.serving}`, protein: Math.round(item.protein * a * 10) / 10, cal: Math.round(item.cal * a), carbs: Math.round((item.carbs || 0) * a * 10) / 10, fat: Math.round((item.fat || 0) * a * 10) / 10 };
  };
  const draw = () => {
    const e = calc(); preview.innerHTML = '';
    [['Protein', e.protein + ' g'], ['Calories', e.cal], ['Carbs', e.carbs + ' g'], ['Fat', e.fat + ' g']].forEach(([l, v]) =>
      preview.append(h('div', { class: 'stat' }, h('div', { class: 'l' }, l), h('div', { class: 'n', style: { fontSize: '13px' } }, String(v)))));
  };
  amount.oninput = draw; if (isDb) unit.onchange = draw;
  const m = modal([h('h2', {}, item.name), h('p', { class: 'small muted' }, isDb ? 'Built-in list (USDA values)' : kind === 'off' ? `Open Food Facts · per ${item.serving}` : `My food · per ${item.serving}`),
    h('div', { class: 'row' }, h('label', { class: 'field grow' }, h('span', {}, 'Amount'), amount), isDb ? h('label', { class: 'field', style: { width: '40%' } }, h('span', {}, 'Unit'), unit) : unit),
    preview,
    kind === 'off' ? h('button', { class: 'btn sm block ghost', style: { marginTop: '10px' }, onclick: () => { saveMyFood(ctx, item); } }, 'Save to My foods') : null,
    h('button', { class: 'btn primary block', id: 'amount-add', style: { marginTop: '12px' }, onclick: () => {
      const e = calc(); if (!e || !(parseFloat(amount.value) > 0)) return toast('Enter an amount');
      m.close();
      if (onAdd) return onAdd(e, { kind, item, amount: parseFloat(amount.value), unit: isDb ? unit.value : 'serving' });
      logEntry(ctx, { ...e, source: kind }); ctx.render();
    } }, onAdd ? 'Add to recipe' : 'Log it')]);
  draw();
}
function saveMyFood(ctx, it) {
  ctx.state.myFoods.push({ id: uid(), name: it.name, serving: it.serving, protein: it.protein, cal: it.cal, carbs: it.carbs || 0, fat: it.fat || 0, barcode: it.barcode || '' });
  ctx.save(); toast('Saved to My foods');
}

// ---------- My foods ----------
function myFoodsView(el, ctx) {
  const s = ctx.state;
  const f = { name: h('input', { type: 'text', id: 'mf-name', placeholder: 'e.g. Chipotle chicken bowl' }), serving: h('input', { type: 'text', id: 'mf-serving', placeholder: '1 bowl' }),
    protein: h('input', { type: 'number', id: 'mf-protein', inputmode: 'decimal' }), cal: h('input', { type: 'number', id: 'mf-cal', inputmode: 'numeric' }),
    carbs: h('input', { type: 'number', id: 'mf-carbs', inputmode: 'decimal' }), fat: h('input', { type: 'number', id: 'mf-fat', inputmode: 'decimal' }) };
  const fld = (l, i) => h('label', { class: 'field' }, h('span', {}, l), i);
  el.append(h('div', { class: 'card' }, h('h3', {}, 'Add a food once, log it in one tap'),
    h('p', { class: 'small muted' }, 'Use the label or the restaurant’s nutrition page.'),
    fld('Name', f.name), h('div', { class: 'grid2' }, fld('Serving', f.serving), fld('Protein (g)', f.protein), fld('Calories', f.cal), fld('Carbs (g)', f.carbs)), fld('Fat (g)', f.fat),
    h('button', { class: 'btn primary block', id: 'mf-save', onclick: () => {
      if (!f.name.value.trim() || f.protein.value === '' || f.cal.value === '') return toast('Name, protein and calories are needed');
      s.myFoods.push({ id: uid(), name: f.name.value.trim(), serving: f.serving.value.trim() || '1 serving', protein: +f.protein.value, cal: +f.cal.value, carbs: +f.carbs.value || 0, fat: +f.fat.value || 0 });
      ctx.save(); toast('Saved'); ctx.render();
    } }, 'Save food')));
  const ul = h('ul', { class: 'list', id: 'my-foods' });
  if (!s.myFoods.length) ul.append(h('li', { class: 'small muted' }, 'No foods saved yet.'));
  for (const it of s.myFoods) ul.append(h('li', {},
    h('div', { class: 'grow', style: { cursor: 'pointer' }, onclick: () => { logEntry(ctx, { name: it.name, amount: it.serving, protein: it.protein, cal: it.cal, carbs: it.carbs, fat: it.fat, source: 'my' }); } },
      it.name, h('div', { class: 'small muted' }, `${it.serving} · ${it.protein} g · ${it.cal} cal · tap to log`)),
    h('button', { class: 'btn sm ghost x', onclick: () => { s.myFoods = s.myFoods.filter(x => x.id !== it.id); ctx.save(); ctx.render(); } }, '✕')));
  el.append(h('div', { class: 'card' }, h('h3', {}, 'My foods'), ul));
}

// ---------- Recipe book ----------
function recipesView(el, ctx, opts) {
  const sub = opts.book || 'air';
  el.append(h('div', { class: 'seg', id: 'recipe-seg' }, [['air', 'Air fryer'], ['frozen', 'Frozen'], ['custom', 'My recipes']].map(([id, label]) =>
    h('button', { class: sub === id ? 'active' : '', 'data-book': id, onclick: () => ctx.go('food', { sub: 'recipes', book: id }) }, label))));
  if (sub === 'frozen') return frozenView(el, ctx);
  if (sub === 'custom') return customView(el, ctx);
  el.append(h('p', { class: 'small muted' }, 'Every recipe is made in the air fryer (rice is a 90-second microwave pouch). Numbers are approximate. Tap “Ate this” to log it.'));
  for (const r of RECIPES) el.append(h('div', { class: 'card recipe-card', 'data-recipe': r.id },
    h('div', { class: 'row' }, toCanvas(icon(r.icon), 2), h('div', { class: 'grow' }, h('div', { style: { fontWeight: 600 } }, r.name),
      h('div', { class: 'kv' }, h('span', { class: 'tag amber' }, `~${r.protein} g protein`), h('span', { class: 'tag' }, `~${r.cal} cal`), h('span', { class: 'tag' }, `${r.time} min`)))),
    h('details', {}, h('summary', { class: 'small muted', style: { marginTop: '8px', cursor: 'pointer' } }, 'Ingredients and steps'),
      h('div', { class: 'ing' }, r.ing.join(' · ')), h('ol', {}, r.steps.map(s => h('li', {}, s)))),
    h('button', { class: 'btn sm block', style: { marginTop: '8px' }, 'data-log': r.id, onclick: () => { logEntry(ctx, { name: r.name, amount: '1 recipe', protein: r.protein, cal: r.cal, carbs: 0, fat: 0, source: 'recipe' }); } }, 'Ate this — log it')));
}

function frozenView(el, ctx) {
  const s = ctx.state, list = frozenList(s);
  const persist = () => { s.frozen = list; ctx.save(); };
  el.append(h('p', { class: 'small muted' }, 'Store-bought frozen meals with 20 g+ protein (numbers from reviews, Dec 2026). Labels change — edit an item or rescan its barcode.'));
  for (const it of list) el.append(h('div', { class: 'card', 'data-frozen': it.id },
    h('div', { class: 'row' }, toCanvas(icon('bowl'), 2), h('div', { class: 'grow' }, h('div', { style: { fontWeight: 600 } }, it.name),
      h('div', { class: 'kv' }, h('span', { class: 'tag amber' }, `${it.protein} g protein`), h('span', { class: 'tag' }, `~${it.cal} cal`)))),
    h('div', { class: 'grid3', style: { marginTop: '8px' } },
      h('button', { class: 'btn sm', 'data-log': it.id, onclick: () => logEntry(ctx, { name: it.name, amount: '1 meal', protein: it.protein, cal: it.cal, carbs: 0, fat: 0, source: 'frozen' }) }, 'Log'),
      h('button', { class: 'btn sm', 'data-edit': it.id, onclick: () => editFrozen(it) }, 'Edit'),
      h('button', { class: 'btn sm', 'data-rescan': it.id, onclick: () => rescan(it) }, 'Rescan'))));
  el.append(h('button', { class: 'btn block', id: 'frozen-add', onclick: () => { const it = { id: uid(), name: 'New frozen meal', protein: 20, cal: 400, barcode: '' }; list.push(it); persist(); editFrozen(it); } }, '+ Add a frozen meal'));
  function editFrozen(it) {
    const n = h('input', { type: 'text', id: 'fz-name', value: it.name }), p = h('input', { type: 'number', id: 'fz-protein', value: it.protein }), c = h('input', { type: 'number', id: 'fz-cal', value: it.cal });
    const m = modal([h('h2', {}, 'Edit frozen meal'), h('label', { class: 'field' }, h('span', {}, 'Name'), n),
      h('div', { class: 'grid2' }, h('label', { class: 'field' }, h('span', {}, 'Protein (g)'), p), h('label', { class: 'field' }, h('span', {}, 'Calories'), c)),
      h('div', { class: 'grid2' }, h('button', { class: 'btn danger', onclick: () => { list.splice(list.indexOf(it), 1); persist(); m.close(); ctx.render(); } }, 'Delete'),
        h('button', { class: 'btn primary', id: 'fz-save', onclick: () => { it.name = n.value.trim() || it.name; it.protein = +p.value; it.cal = +c.value; persist(); m.close(); ctx.render(); } }, 'Save'))]);
  }
  async function rescan(it) {
    const code = await scanBarcode(); if (!code) return;
    try {
      const r = await lookupBarcode(code);
      if (!r) return toast('Not found on Open Food Facts');
      Object.assign(it, { protein: r.protein, cal: r.cal, barcode: code }); persist(); toast('Updated from the label'); ctx.render();
    } catch { toast('Lookup failed — check your connection'); }
  }
}

function customView(el, ctx) {
  const s = ctx.state;
  const name = h('input', { type: 'text', id: 'cr-name', placeholder: 'Recipe name' });
  const lines = h('textarea', { id: 'cr-lines', rows: 5, placeholder: '1 lb chicken breast\n2 cups cooked rice\n1/2 cup shredded cheddar' });
  const servings = h('input', { type: 'number', id: 'cr-servings', value: 1, min: 1, inputmode: 'numeric' });
  const out = h('div', { id: 'cr-preview' });
  const extra = []; // items added from search (Open Food Facts / My foods / built-in with exact amounts)
  let last = null;
  const calc = async () => {
    const foods = await loadFoods();
    const all = foods.concat(s.myFoods.map(m => ({ id: m.id, name: m.name, p: m.protein, kcal: m.cal, c: m.carbs, f: m.fat, piece: 100, pieceName: 'serving' })));
    const r = recipeTotals(lines.value.split('\n').filter(x => x.trim()), all, 1);
    const items = r.items.concat(extra);
    const ok = items.filter(i => !i.error);
    const tot = ok.reduce((a, i) => ({ protein: a.protein + i.protein, cal: a.cal + i.cal, carbs: a.carbs + (i.carbs || 0), fat: a.fat + (i.fat || 0) }), { protein: 0, cal: 0, carbs: 0, fat: 0 });
    const n = Math.max(1, +servings.value || 1);
    last = { items, total: tot, per: { protein: Math.round(tot.protein / n * 10) / 10, cal: Math.round(tot.cal / n), carbs: Math.round(tot.carbs / n * 10) / 10, fat: Math.round(tot.fat / n * 10) / 10 } };
    out.innerHTML = '';
    out.append(h('ul', { class: 'list small' }, items.map(i => h('li', {}, h('span', { class: 'grow' + (i.error ? ' red' : '') }, i.line, i.food ? h('div', { class: 'muted' }, `→ ${i.food.name}${i.grams ? ` (${i.grams} g)` : ''}`) : null, i.error ? h('div', {}, i.error) : null),
      i.error ? null : h('span', { class: 'muted' }, `${Math.round(i.protein)} g · ${i.cal}`)))),
      h('div', { class: 'grid2', style: { marginTop: '8px' } },
        h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Protein / serving'), h('div', { class: 'n amber', id: 'cr-protein' }, String(Math.round(last.per.protein)))),
        h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Calories / serving'), h('div', { class: 'n', id: 'cr-cal' }, String(last.per.cal)))));
  };
  lines.oninput = calc; servings.oninput = calc;
  el.append(h('div', { class: 'card' }, h('h3', {}, 'Build a recipe'),
    h('p', { class: 'small muted' }, 'One ingredient per line with an amount. The app adds it up from the food list and your foods.'),
    h('label', { class: 'field' }, h('span', {}, 'Name'), name), h('label', { class: 'field' }, h('span', {}, 'Ingredients'), lines),
    h('button', { class: 'btn sm block ghost', id: 'cr-add-item', onclick: () => addFoodModal(ctx, { onPick: pick => {
      closeModal();
      amountModal(ctx, pick, { onAdd: e => { extra.push({ line: `${e.amount} ${e.name}`, food: { name: e.name }, ...e }); calc(); } });
    } }) }, '+ Add a packaged food or exact amount'),
    h('label', { class: 'field' }, h('span', {}, 'Servings'), servings), out,
    h('button', { class: 'btn primary block', id: 'cr-save', style: { marginTop: '10px' }, onclick: async () => {
      await calc();
      if (!name.value.trim() || !last.items.some(i => !i.error)) return toast('Add a name and at least one ingredient');
      s.myRecipes.push({ id: uid(), name: name.value.trim(), lines: last.items.map(i => i.line), servings: +servings.value || 1, protein: last.per.protein, cal: last.per.cal, carbs: last.per.carbs, fat: last.per.fat });
      ctx.save(); toast('Recipe saved'); ctx.render();
    } }, 'Save recipe')));
  const ul = h('ul', { class: 'list', id: 'my-recipes' });
  if (!s.myRecipes.length) ul.append(h('li', { class: 'small muted' }, 'No custom recipes yet.'));
  for (const r of s.myRecipes) ul.append(h('li', {},
    toCanvas(icon('recipes'), 2),
    h('div', { class: 'grow', style: { cursor: 'pointer' }, onclick: () => logEntry(ctx, { name: r.name, amount: '1 serving', protein: r.protein, cal: r.cal, carbs: r.carbs, fat: r.fat, source: 'myrecipe' }) },
      r.name, h('div', { class: 'small muted' }, `${Math.round(r.protein)} g protein · ${r.cal} cal per serving · tap to log`)),
    h('button', { class: 'btn sm ghost x', onclick: () => { s.myRecipes = s.myRecipes.filter(x => x.id !== r.id); ctx.save(); ctx.render(); } }, '✕')));
  el.append(h('div', { class: 'card' }, h('h3', {}, 'My recipes'), ul));
  calc();
}
