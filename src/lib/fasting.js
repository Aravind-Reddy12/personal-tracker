// Intermittent fasting: the eating window, which days suit a fast, and which days were fasting days.
// Off unless turned on. energy.js asks this file whether a skipped breakfast counts as missing.
import { dayFood, daySleep } from './calc.js';
import { noPlanReason, restOn } from './energy.js';
import { addDays, fmtDur, fmtInt, fromMin, toMin } from './time.js';

export const HOURS = [[12, 'Gentle'], [14, 'Steady'], [16, 'Long']];
export const DEFAULT_PLAN = { hours: 14, end: 21 * 60 + 30 };
export const END_RANGE = [18 * 60, 23 * 60];
export const MIN_SLEEP = 360;
const BREAKFAST_ENDS = 11 * 60; // a window that opens before this still leaves room for breakfast
const NIGHT_ENDS = 4 * 60; // food logged before this belongs to the evening before
const TRACE_KCAL = 10; // black coffee or plain tea does not end a fast

/** Minute of the day the eating window opens. */
export const opensAt = ({ hours, end }) => (end + hours * 60) % 1440;

/**
 * Settings are kept as periods, so changing the hours or turning fasting off never
 * rewrites how earlier days were counted. `to` is the first day a period no longer covers.
 */
const periods = (state) => state.profile.fasting || [];
export const planOn = (state, date) => periods(state).filter((p) => p.from <= date && (!p.to || date < p.to)).pop() || null;

/** New `profile.fasting` after picking `plan` from `date` on, or null to turn it off. */
export function changePlan(state, date, plan) {
  const kept = periods(state).filter((p) => p.from < date).map((p) => (!p.to || p.to > date ? { ...p, to: date } : p));
  return plan ? [...kept, { from: date, hours: plan.hours, end: plan.end }] : kept;
}

/** Fasting is never offered to under-18s or at a low weight. */
export const fastingBlocked = (state, date) => ['young', 'light'].includes(noPlanReason(state, date));

/**
 * Does `date` suit a fast? { ok: true | false | null, why, ... }; null means too little is logged to say.
 * `ahead` is for judging a day before its night: only the food of the day before is known.
 */
export function verdict(state, date, ahead = false) {
  const plan = planOn(state, date);
  const before = addDays(date, -1);
  const eaten = Math.round(dayFood(state, before).k);
  const rest = restOn(state, before);
  const sleep = daySleep(state, date);
  const info = { eaten, rest, slept: sleep?.min ?? null };
  if (!ahead) {
    // Walks are easy enough to do on an empty stomach.
    const workout = state.activities.find((a) => a.date === date && a.kind !== 'Walking' && toMin(a.time) < opensAt(plan || DEFAULT_PLAN));
    if (workout) return { ...info, ok: false, why: 'workout', kind: workout.kind };
  }
  if (eaten > 0 && eaten < rest) return { ...info, ok: false, why: 'food' };
  if (!ahead && sleep && sleep.min < MIN_SLEEP) return { ...info, ok: false, why: 'sleep' };
  if (!eaten) return { ...info, ok: null, why: 'nofood' };
  if (!ahead && !sleep) return { ...info, ok: null, why: 'nosleep' };
  return { ...info, ok: true, why: null };
}

/** Is `date` a fasting day? Your own choice for the day wins over the suggestion. */
export function isFastDay(state, date, ahead = false) {
  if (!planOn(state, date) || fastingBlocked(state, date)) return false;
  return state.fastDays?.[date] ?? verdict(state, date, ahead).ok === true;
}

/** True when a skipped breakfast on `date` was a fast, not a missing meal. */
export const skipsBreakfast = (state, date) => {
  const plan = planOn(state, date);
  return !!plan && opensAt(plan) >= BREAKFAST_ENDS && isFastDay(state, date);
};

/**
 * What the Food card shows on `today` at minute `now`. `date` is the day being decided on.
 * phase: 'before' the window opens, 'open' while eating, 'ahead' for the evening's look at tomorrow.
 */
export function fastStatus(state, today, now) {
  const plan = planOn(state, today);
  if (!plan || fastingBlocked(state, today)) return null;
  const opens = opensAt(plan);
  const real = (d) => dayFood(state, d).items.filter((f) => f.k * (f.qty ?? 1) > TRACE_KCAL);
  const items = real(today);
  const eaten = items.some((f) => toMin(f.time) >= NIGHT_ENDS);
  const base = { plan, opens, eaten };

  const lateNight = now < NIGHT_ENDS && !daySleep(state, today);
  const evening = !lateNight && (now >= plan.end || (now >= END_RANGE[0] && items.some((f) => f.meal === 'Dinner')));
  if (lateNight || evening) {
    const date = lateNight ? today : addDays(today, 1);
    return { ...base, phase: 'ahead', date, day: lateNight ? 'today' : 'tomorrow', fasting: isFastDay(state, date, true), verdict: verdict(state, date, true) };
  }
  const fasting = isFastDay(state, today);
  if (eaten || now >= opens) return { ...base, phase: 'open', date: today, day: 'today', fasting };

  const night = items.map((f) => toMin(f.time));
  const evenings = real(addDays(today, -1)).map((f) => toMin(f.time) - 1440);
  const last = night.length ? Math.max(...night) : evenings.length ? Math.max(...evenings) : null;
  return {
    ...base, phase: 'before', date: today, day: 'today', fasting, verdict: verdict(state, today),
    toGo: opens - now,
    since: last === null ? null : now - last,
    lastAt: last === null ? null : fromMin(last),
    pct: last === null ? 0 : ((now - last) / (opens - last)) * 100,
  };
}

/** The suggestion in words, as { tone, title, text }. */
export function verdictText(v, day, opens) {
  const tomorrow = day === 'tomorrow';
  const ate = tomorrow ? 'today' : 'yesterday';
  if (v.why === 'workout') return { tone: 'warn', title: 'Eat now', text: `You did ${v.kind.toLowerCase()} this morning. Eat something with protein instead of waiting.` };
  if (v.why === 'food') return { tone: 'warn', title: `Have breakfast ${day}`, text: `You ate ${fmtInt(v.eaten)} kcal ${ate}. Your body burns about ${fmtInt(v.rest)} at rest, so it needs food more than a fast.${tomorrow ? ' This updates as you log.' : ''}` };
  if (v.why === 'sleep') return { tone: 'warn', title: `Have breakfast ${day}`, text: `You slept ${fmtDur(v.slept)}. A short night makes you hungrier, so eat as usual.` };
  if (v.why === 'nofood') return { tone: 'info', title: `Not sure about ${day}`, text: `Nothing is logged for ${ate}, so the app can't tell if you ate enough to fast.` };
  if (v.why === 'nosleep') return { tone: 'info', title: "Log last night's sleep first", text: 'Then the app can tell if today suits a fast.' };
  if (v.slept === null || tomorrow) return { tone: 'good', title: `${tomorrow ? 'Tomorrow' : 'Today'} can suit a fast`, text: `You ate ${fmtInt(v.eaten)} kcal ${ate}. Sleep 6 hours or more, then eat from ${fromMin(opens)}.` };
  return { tone: 'good', title: 'Good morning for a fast', text: `You slept ${fmtDur(v.slept)} and ate ${fmtInt(v.eaten)} kcal yesterday. Water, black coffee and plain tea are fine until ${fromMin(opens)}.` };
}
