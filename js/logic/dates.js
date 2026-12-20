// Date helpers. All dates are local calendar days written 'YYYY-MM-DD'.
export const START = '2026-12-21'; // Week 1, Day 1 (Monday) — PRD 6.10

export function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function fmt(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); }
// Whole calendar days from a to b (b - a). Uses UTC to ignore daylight-saving shifts.
export function diffDays(a, b) {
  const [ya, ma, da] = a.split('-').map(Number), [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
}
export function weekday(s) { return parse(s).getDay(); } // 0 Sun .. 6 Sat
export function monthKey(s) { return s.slice(0, 7); }

let override = null;
export function setToday(s) { override = s; }
export function today() { return override || fmt(new Date()); }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function pretty(s, long = true) {
  const d = parse(s);
  return long ? `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}` : `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
}
export function dayName(s) { return DAYS[weekday(s)]; }
