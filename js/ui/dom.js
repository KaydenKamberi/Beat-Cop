// Small DOM helpers shared by screens.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
export function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = h('div', { class: 'toast', role: 'status' }, msg); document.body.append(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 2600);
}

const overlay = () => document.getElementById('overlay');
export function modal(content, { center = false, onClose } = {}) {
  const o = overlay();
  const box = h('div', { class: 'modal' + (center ? ' center' : '') }, content);
  const back = h('div', { class: 'modal-back' }, box);
  back.addEventListener('click', e => { if (e.target === back) close(); });
  o.innerHTML = ''; o.append(back); o.classList.add('show');
  function close() { o.classList.remove('show'); o.innerHTML = ''; onClose && onClose(); }
  return { close, box };
}
export function closeModal() { const o = overlay(); o.classList.remove('show'); o.innerHTML = ''; }

// Tap vs. long-press (PRD 6.10: tap marks done, tap-and-hold edits).
export function pressable(el, { tap, hold, ms = 500 }) {
  let t = null, held = false, sx = 0, sy = 0;
  const start = e => { held = false; const p = e.touches ? e.touches[0] : e; sx = p.clientX; sy = p.clientY;
    t = setTimeout(() => { held = true; t = null; hold && hold(); }, ms); };
  const move = e => { const p = e.touches ? e.touches[0] : e; if (t && (Math.abs(p.clientX - sx) > 10 || Math.abs(p.clientY - sy) > 10)) { clearTimeout(t); t = null; held = true; } };
  const end = e => { if (t) { clearTimeout(t); t = null; if (!held) { e.preventDefault(); tap && tap(); } } held = false; };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointerleave', () => { if (t) { clearTimeout(t); t = null; } });
  el.addEventListener('contextmenu', e => e.preventDefault());
  return el;
}
export function iconEl(toCanvas, icon, name, scale = 2) { return toCanvas(icon(name), scale); }
