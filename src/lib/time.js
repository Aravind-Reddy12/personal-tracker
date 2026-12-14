// Date and time helpers. Days are local calendar dates as 'YYYY-MM-DD'; times are 'HH:MM'.

const pad = (n) => String(n).padStart(2, '0');

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function lastNDays(endKey, n) {
  return Array.from({ length: n }, (_, i) => addDays(endKey, i - n + 1));
}

export function nowTime(d = new Date()) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toMin(hhmm) {
  if (!hhmm) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function fromMin(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** Minutes from start to end, wrapping past midnight (21:00 to 00:10 is 190). */
export function spanMin(start, end) {
  let d = toMin(end) - toMin(start);
  if (d < 0) d += 1440;
  return d;
}

/** 135 -> "2h 15m", 45 -> "45m", 120 -> "2h" */
export function fmtDur(min) {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r}m`;
  return r ? `${h}h ${r}m` : `${h}h`;
}

/** "21:05" -> "9:05 pm" */
export function fmtClock(hhmm) {
  const t = toMin(hhmm);
  const h = Math.floor(t / 60);
  const m = t % 60;
  const ap = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 || 12;
  return `${h12}:${pad(m)} ${ap}`;
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(key) {
  return (parseKey(key).getDay() + 6) % 7;
}

export function weekdayShort(key) {
  return WEEKDAYS[weekdayIndex(key)];
}

export function fmtLongDate(key) {
  return parseKey(key).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}

export const fmtInt = (n) => Math.round(n).toLocaleString('en-IN');
