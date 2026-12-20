import { h, toast, modal } from './dom.js';
import { exportJSON, importJSON, defaultState, setPullupBar } from '../logic/store.js';
import { today, pretty } from '../logic/dates.js';

export function render(el, ctx) {
  const s = ctx.state;
  const ft = Math.floor(s.profile.heightIn / 12), inch = Math.round((s.profile.heightIn - ft * 12) * 10) / 10;
  el.append(
    h('h1', {}, 'Settings'),
    h('div', { class: 'card' },
      h('h3', {}, 'Academy'),
      field('Academy start date', h('input', { type: 'date', id: 'set-academy', value: s.settings.academyDate,
        onchange: e => { if (e.target.value) { s.settings.academyDate = e.target.value; ctx.save(); toast('Date saved'); } } })),
      h('p', { class: 'small muted' }, 'Defaults to June 3, 2027 (last day of school). Change it once the real academy date is known.'),
    ),
    h('div', { class: 'card' },
      h('h3', {}, 'Equipment'),
      h('label', { class: 'toggle' }, h('span', {}, 'I have a pull-up bar'),
        h('input', { type: 'checkbox', id: 'set-pullup', checked: s.settings.pullupBar, onchange: e => {
          setPullupBar(s, e.target.checked, today()); ctx.save();
          toast(e.target.checked ? 'Pull-up block added from the next strength day' : 'Pull-up block removed');
        } }), h('span', { class: 'sw' })),
      h('p', { class: 'small muted' }, 'Adds dead hangs, negative pull-ups and scapular pulls to every strength day, starting with the next one.'),
    ),
    h('div', { class: 'card' },
      h('h3', {}, 'Body'),
      h('div', { class: 'grid3' },
        field('Height ft', h('input', { type: 'number', id: 'set-ft', inputmode: 'numeric', value: ft, min: 4, max: 7 })),
        field('in', h('input', { type: 'number', id: 'set-in', inputmode: 'decimal', value: inch, min: 0, max: 11.9, step: 0.5 })),
        field('Age', h('input', { type: 'number', id: 'set-age', inputmode: 'numeric', value: s.profile.age, min: 10, max: 99 })),
      ),
      field('Weight (lb)', h('input', { type: 'number', id: 'set-weight', inputmode: 'decimal', value: s.profile.weightLb, step: 0.1 })),
      h('p', { class: 'small muted' }, 'Weight changes here update your protein target. Log a monthly Physical on the Progress tab to adjust calories.'),
      h('button', { class: 'btn block', id: 'set-body-save', onclick: () => {
        const f = +el.querySelector('#set-ft').value, i = +el.querySelector('#set-in').value, a = +el.querySelector('#set-age').value, w = +el.querySelector('#set-weight').value;
        if (!(f > 3 && a > 5 && w > 50)) return toast('Check the numbers');
        s.profile.heightIn = f * 12 + i; s.profile.age = a; s.profile.weightLb = w; ctx.save(); toast('Saved');
      } }, 'Save body stats'),
    ),
    h('div', { class: 'card' },
      h('h3', {}, 'Backup'),
      h('p', { class: 'small muted' }, 'Your data lives only on this phone. Export a backup file now and then.'),
      h('div', { class: 'grid2' },
        h('button', { class: 'btn', id: 'set-export', onclick: () => doExport(ctx) }, 'Export'),
        h('label', { class: 'btn' }, 'Import', h('input', { type: 'file', id: 'set-import', accept: 'application/json,.json', class: 'hidden',
          onchange: e => doImport(e.target.files[0], ctx) })),
      ),
    ),
    h('div', { class: 'card alert' },
      h('h3', {}, 'Danger zone'),
      h('button', { class: 'btn danger block', id: 'set-reset', onclick: () => confirmReset(ctx) }, 'Reset all data'),
    ),
    h('p', { class: 'small muted', style: { textAlign: 'center' } }, `Beat Cop · today is ${pretty(today())}`),
  );
}
function field(label, input) { return h('label', { class: 'field' }, h('span', {}, label), input); }

export function doExport(ctx) {
  const text = exportJSON(ctx.state);
  const blob = new Blob([text], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `beat-cop-backup-${today()}.json` });
  document.body.append(a); a.click(); a.remove();
  toast('Backup exported');
  return text;
}
async function doImport(file, ctx) {
  if (!file) return;
  try { ctx.replace(importJSON(await file.text())); toast('Backup restored'); }
  catch (e) { toast('Import failed: ' + e.message); }
}
function confirmReset(ctx) {
  const m = modal([
    h('h2', {}, 'Reset everything?'),
    h('p', {}, 'This erases every workout, streak, weigh-in and food log on this phone. Export a backup first if you might want it.'),
    h('div', { class: 'grid2', style: { marginTop: '14px' } },
      h('button', { class: 'btn', onclick: () => m.close() }, 'Cancel'),
      h('button', { class: 'btn danger', id: 'reset-confirm', onclick: () => { m.close(); ctx.replace(defaultState()); toast('All data reset'); } }, 'Erase'),
    ),
  ], { center: true });
}
